// Changing your own name. Email, role and password cannot be changed through this route.
const { describe, it, before, beforeEach, after } = require("node:test")
const assert = require("node:assert/strict")
const h = require("./helpers/harness")

describe("changing your name", () => {
	let user
	let token

	beforeEach(async () => {
		user = await h.makeUser({ first_name: "Dana", last_name: "Tester", email: "dana@example.test" })
		token = h.tokenFor(user)
	})

	it("saves the new name, tidies the spaces, and shows it in GET /auth/me", async () => {
		const res = await h.api("PATCH", "/auth/me", {
			token,
			body: { first_name: "  Mary   Jane ", last_name: " Watson " },
		})
		assert.equal(res.status, 200)
		assert.equal(res.body.user.first_name, "Mary Jane")
		assert.equal(res.body.user.last_name, "Watson")
		assert.equal("password" in res.body.user, false)

		const me = await h.api("GET", "/auth/me", { token })
		assert.equal(me.body.user.first_name, "Mary Jane")
		assert.equal(me.body.user.last_name, "Watson")
	})

	it("changes the name only: email, role and password stay as they were", async () => {
		const before = await h.User.findByPk(user.id)
		const res = await h.api("PATCH", "/auth/me", {
			token,
			body: {
				first_name: "Nia",
				last_name: "Reed",
				email: "hacker@example.test",
				role: "staff",
				password: "Hacked!Pass1",
			},
		})
		assert.equal(res.status, 200)

		const after = await h.User.findByPk(user.id)
		assert.equal(after.first_name, "Nia")
		assert.equal(after.email, "dana@example.test")
		assert.equal(after.role, "resident")
		assert.equal(after.password, before.password)
	})

	it("needs a signed-in user", async () => {
		const res = await h.api("PATCH", "/auth/me", { body: { first_name: "Nia", last_name: "Reed" } })
		assert.equal(res.status, 403)
		assert.equal((await h.User.findByPk(user.id)).first_name, "Dana")
	})

	it("refuses a blank, missing, or invalid name and keeps the old one", async () => {
		const cases = [
			[{ first_name: "", last_name: "Reed" }, "First name and last name are required"],
			[{ first_name: "Nia" }, "First name and last name are required"],
			[{ first_name: "   ", last_name: "Reed" }, "First name and last name are required"],
			[{ first_name: "Nia2", last_name: "Reed" }, "First or last name must only contain letters and spaces"],
			[{ first_name: "Nia", last_name: "<b>Reed</b>" }, "First or last name must only contain letters and spaces"],
			[{ first_name: "A".repeat(101), last_name: "Reed" }, "First and last name must be 100 characters or fewer"],
		]
		for (const [body, message] of cases) {
			const res = await h.api("PATCH", "/auth/me", { token, body })
			assert.equal(res.status, 400, JSON.stringify(body).slice(0, 60))
			assert.equal(res.body.message, message)
		}
		const stored = await h.User.findByPk(user.id)
		assert.equal(stored.first_name, "Dana")
		assert.equal(stored.last_name, "Tester")
	})

	it("shows the new name on reports the user already submitted", async () => {
		await h.makeIssue(user)
		await h.api("PATCH", "/auth/me", { token, body: { first_name: "Nia", last_name: "Reed" } })

		const other = await h.makeUser({ email: "other@example.test" })
		const list = await h.api("GET", "/issues", { token: h.tokenFor(other) })
		assert.equal(list.body.issues[0].authorName, "Nia R.")
	})
})

before(() => h.startServer())
beforeEach(() => h.resetDb())
after(() => h.closeAll())
