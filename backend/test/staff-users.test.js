// The staff Users page: every account with its role and report count. Staff only, and never a password.
const { describe, it, before, beforeEach, after } = require("node:test")
const assert = require("node:assert/strict")
const h = require("./helpers/harness")

describe("staff users list", () => {
	let owner
	let staff

	beforeEach(async () => {
		owner = await h.makeUser({ email: "owner@example.test", first_name: "Ada", last_name: "Lovelace" })
		staff = await h.makeUser({ role: "staff", first_name: "Sam", last_name: "Staffer", email: "staff@example.test" })
	})

	it("only staff can open it", async () => {
		assert.equal((await h.api("GET", "/staff/users")).status, 403)
		const residentRes = await h.api("GET", "/staff/users", { token: h.tokenFor(owner) })
		assert.equal(residentRes.status, 403)
		assert.equal(residentRes.body.message, "Only staff can do this")
	})

	it("lists every account by name, with its role and how many reports it has submitted", async () => {
		await h.makeIssue(owner, { title: "One" })
		await h.makeIssue(owner, { title: "Two" })

		const res = await h.api("GET", "/staff/users", { token: h.tokenFor(staff) })
		assert.equal(res.status, 200)
		assert.deepEqual(
			res.body.users.map((u) => ({ email: u.email, role: u.role, reportCount: u.reportCount })),
			[
				{ email: "owner@example.test", role: "resident", reportCount: 2 },
				{ email: "staff@example.test", role: "staff", reportCount: 0 },
			],
		)
	})

	it("never sends passwords", async () => {
		const res = await h.api("GET", "/staff/users", { token: h.tokenFor(staff) })
		for (const user of res.body.users) {
			assert.equal("password" in user, false)
		}
	})

	it("returns one page at a time, with the total and whether more pages follow", async () => {
		for (let i = 1; i <= 3; i += 1) {
			await h.makeUser({ first_name: "Extra", last_name: `Person${i}`, email: `extra${i}@example.test` })
		}
		const first = await h.api("GET", "/staff/users?limit=2", { token: h.tokenFor(staff) })
		assert.equal(first.status, 200)
		assert.equal(first.body.users.length, 2)
		assert.deepEqual(first.body.pagination, { page: 1, limit: 2, total: 5, hasMore: true })

		const second = await h.api("GET", "/staff/users?limit=2&page=2", { token: h.tokenFor(staff) })
		assert.equal(second.body.users.length, 2)
		assert.equal(second.body.pagination.hasMore, true)

		const last = await h.api("GET", "/staff/users?limit=2&page=3", { token: h.tokenFor(staff) })
		assert.equal(last.body.users.length, 1)
		assert.equal(last.body.pagination.hasMore, false)

		const ids = [...first.body.users, ...second.body.users, ...last.body.users].map((u) => u.id)
		assert.equal(new Set(ids).size, 5, "no account appears on two pages")
	})

	it("gives counts for every account, not only the page shown", async () => {
		await h.makeUser({ first_name: "Extra", last_name: "Person", email: "extra@example.test" })
		const res = await h.api("GET", "/staff/users?limit=1", { token: h.tokenFor(staff) })
		assert.deepEqual(res.body.counts, { all: 3, resident: 2, staff: 1, admin: 0 })
	})

	it("rejects a page or limit that is not a whole number in range", async () => {
		const token = h.tokenFor(staff)
		for (const query of ["page=0", "page=abc", "limit=0", "limit=51", "limit=2.5"]) {
			const res = await h.api("GET", `/staff/users?${query}`, { token })
			assert.equal(res.status, 400, query)
		}
	})
})

before(() => h.startServer())
beforeEach(() => h.resetDb())
after(() => h.closeAll())
