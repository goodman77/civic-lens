// The admin role: does everything staff can, plus creates accounts and moves people between resident and staff.
const { describe, it, before, beforeEach, after } = require("node:test")
const assert = require("node:assert/strict")
const bcrypt = require("bcrypt")
const h = require("./helpers/harness")

const NEW_ACCOUNT = {
	first_name: "Nia",
	last_name: "Newcomer",
	email: "nia@example.test",
	password: "Temp0rary!Pass",
	role: "staff",
}

describe("admin role", () => {
	let admin
	let staff
	let resident

	beforeEach(async () => {
		admin = await h.makeUser({ role: "admin", first_name: "Margaret", last_name: "Hamilton", email: "admin@example.test" })
		staff = await h.makeUser({ role: "staff", first_name: "Sam", last_name: "Staffer", email: "staff@example.test" })
		resident = await h.makeUser({ first_name: "Ada", last_name: "Lovelace", email: "ada@example.test" })
	})

	describe("everything staff can do", () => {
		it("opens the staff overview and the Users list", async () => {
			const token = h.tokenFor(admin)
			assert.equal((await h.api("GET", "/staff/summary", { token })).status, 200)
			const users = await h.api("GET", "/staff/users", { token })
			assert.equal(users.status, 200)
			assert.deepEqual(users.body.counts, { all: 3, resident: 1, staff: 1, admin: 1 })
		})

		it("changes a report's status and adds a note", async () => {
			const token = h.tokenFor(admin)
			const issue = await h.makeIssue(resident)
			const status = await h.api("PATCH", `/issues/${issue.id}/status`, { token, body: { status: "in_progress" } })
			assert.equal(status.status, 200)
			assert.equal(status.body.issue.status, "in_progress")
			const note = await h.api("POST", `/issues/${issue.id}/comments`, { token, body: { body: "Crew booked for Tuesday" } })
			assert.equal(note.status, 201)
		})

		it("adds a category and decides a status request", async () => {
			const token = h.tokenFor(admin)
			const category = await h.api("POST", "/categories", { token, body: { label: "Dog Waste" } })
			assert.equal(category.status, 201)

			const issue = await h.makeIssue(resident)
			await h.api("POST", `/issues/${issue.id}/status-requests`, {
				token: h.tokenFor(resident),
				body: { requestedStatus: "resolved", note: "The pothole was filled last week" },
			})
			const request = await h.StatusRequest.findOne({ where: { issueId: issue.id } })
			const decision = await h.api("PATCH", `/status-requests/${request.id}`, { token, body: { decision: "approve" } })
			assert.equal(decision.status, 200)
		})
	})

	describe("creating accounts", () => {
		it("lets an admin create a staff account that can sign in with the temporary password", async () => {
			const res = await h.api("POST", "/admin/users", { token: h.tokenFor(admin), body: NEW_ACCOUNT })
			assert.equal(res.status, 201)
			assert.equal(res.body.user.email, "nia@example.test")
			assert.equal(res.body.user.role, "staff")
			assert.equal(res.body.user.reportCount, 0)
			assert.equal("password" in res.body.user, false)

			const saved = await h.User.findOne({ where: { email: "nia@example.test" } })
			assert.notEqual(saved.password, NEW_ACCOUNT.password, "the password is stored hashed")
			assert.equal(await bcrypt.compare(NEW_ACCOUNT.password, saved.password), true)

			const login = await h.api("POST", "/auth/login", { body: { email: NEW_ACCOUNT.email, password: NEW_ACCOUNT.password } })
			assert.equal(login.status, 200)
			// the new staff member really has staff tools
			assert.equal((await h.api("GET", "/staff/summary", { token: login.body.token })).status, 200)
		})

		it("makes a resident when no role is given", async () => {
			const { role, ...withoutRole } = NEW_ACCOUNT
			const res = await h.api("POST", "/admin/users", { token: h.tokenFor(admin), body: withoutRole })
			assert.equal(res.status, 201)
			assert.equal(res.body.user.role, "resident")
		})

		it("never creates an admin, whatever the request says", async () => {
			const res = await h.api("POST", "/admin/users", { token: h.tokenFor(admin), body: { ...NEW_ACCOUNT, role: "admin" } })
			assert.equal(res.status, 400)
			assert.equal(res.body.message, "Role must be resident or staff")
			assert.equal(await h.User.count({ where: { email: NEW_ACCOUNT.email } }), 0)
		})

		it("refuses an email that already has an account", async () => {
			const res = await h.api("POST", "/admin/users", {
				token: h.tokenFor(admin),
				body: { ...NEW_ACCOUNT, email: "ada@example.test" },
			})
			assert.equal(res.status, 409)
			assert.equal(res.body.message, "An account with that email already exists")
		})

		it("applies the same rules as signing up", async () => {
			const token = h.tokenFor(admin)
			const bad = [
				{ ...NEW_ACCOUNT, first_name: "" },
				{ ...NEW_ACCOUNT, last_name: "R2D2" },
				{ ...NEW_ACCOUNT, first_name: "A".repeat(101) },
				{ ...NEW_ACCOUNT, email: "not-an-email" },
				{ ...NEW_ACCOUNT, password: "weak" },
				{ ...NEW_ACCOUNT, password: undefined },
			]
			for (const body of bad) {
				const res = await h.api("POST", "/admin/users", { token, body })
				assert.equal(res.status, 400, JSON.stringify(body))
			}
			assert.equal(await h.User.count(), 3, "nothing was created")
		})

		it("is for admins only", async () => {
			for (const person of [staff, resident]) {
				const res = await h.api("POST", "/admin/users", { token: h.tokenFor(person), body: NEW_ACCOUNT })
				assert.equal(res.status, 403)
				assert.equal(res.body.message, "Only an admin can do this")
			}
			assert.equal((await h.api("POST", "/admin/users", { body: NEW_ACCOUNT })).status, 403)
			assert.equal(await h.User.count({ where: { email: NEW_ACCOUNT.email } }), 0)
		})

		it("sign-up can never make an admin or staff, even if the request asks for it", async () => {
			const res = await h.api("POST", "/auth/register", {
				body: { first_name: "Sneaky", last_name: "Person", email: "sneaky@example.test", password: "Passw0rd!23", role: "admin" },
			})
			assert.equal(res.status, 201)
			assert.equal(res.body.user.role, "resident")
		})
	})

	describe("changing roles", () => {
		it("promotes a resident to staff, who then has the staff tools straight away", async () => {
			const before = await h.api("GET", "/staff/summary", { token: h.tokenFor(resident) })
			assert.equal(before.status, 403)

			const res = await h.api("PATCH", `/admin/users/${resident.id}/role`, {
				token: h.tokenFor(admin),
				body: { role: "staff" },
			})
			assert.equal(res.status, 200)
			assert.equal(res.body.user.role, "staff")

			const after = await h.api("GET", "/staff/summary", { token: h.tokenFor(resident) })
			assert.equal(after.status, 200)
		})

		it("demotes staff to a resident, who loses the staff tools straight away", async () => {
			const res = await h.api("PATCH", `/admin/users/${staff.id}/role`, {
				token: h.tokenFor(admin),
				body: { role: "resident" },
			})
			assert.equal(res.status, 200)
			assert.equal((await h.api("GET", "/staff/summary", { token: h.tokenFor(staff) })).status, 403)
		})

		it("includes how many reports the person has submitted", async () => {
			await h.makeIssue(resident)
			await h.makeIssue(resident)
			const res = await h.api("PATCH", `/admin/users/${resident.id}/role`, {
				token: h.tokenFor(admin),
				body: { role: "staff" },
			})
			assert.equal(res.body.user.reportCount, 2)
		})

		it("cannot change your own role, or another admin's", async () => {
			const otherAdmin = await h.makeUser({ role: "admin", email: "admin2@example.test" })
			const token = h.tokenFor(admin)

			const own = await h.api("PATCH", `/admin/users/${admin.id}/role`, { token, body: { role: "resident" } })
			assert.equal(own.status, 403)
			assert.equal(own.body.message, "You can't change your own role")

			const other = await h.api("PATCH", `/admin/users/${otherAdmin.id}/role`, { token, body: { role: "resident" } })
			assert.equal(other.status, 403)
			assert.equal(other.body.message, "An admin's role can't be changed here")

			await admin.reload()
			await otherAdmin.reload()
			assert.equal(admin.role, "admin")
			assert.equal(otherAdmin.role, "admin")
		})

		it("never makes anyone an admin", async () => {
			const res = await h.api("PATCH", `/admin/users/${resident.id}/role`, {
				token: h.tokenFor(admin),
				body: { role: "admin" },
			})
			assert.equal(res.status, 400)
			await resident.reload()
			assert.equal(resident.role, "resident")
		})

		it("rejects an unknown person, a bad id, and a missing role", async () => {
			const token = h.tokenFor(admin)
			assert.equal((await h.api("PATCH", "/admin/users/99999/role", { token, body: { role: "staff" } })).status, 404)
			assert.equal((await h.api("PATCH", "/admin/users/abc/role", { token, body: { role: "staff" } })).status, 400)
			assert.equal((await h.api("PATCH", `/admin/users/${resident.id}/role`, { token, body: {} })).status, 400)
		})

		it("is for admins only", async () => {
			for (const person of [staff, resident]) {
				const res = await h.api("PATCH", `/admin/users/${resident.id}/role`, {
					token: h.tokenFor(person),
					body: { role: "staff" },
				})
				assert.equal(res.status, 403)
				assert.equal(res.body.message, "Only an admin can do this")
			}
			await resident.reload()
			assert.equal(resident.role, "resident")
		})
	})
})

before(() => h.startServer())
beforeEach(() => h.resetDb())
after(() => h.closeAll())
