// Accounts: registering, logging in, roles in the profile, and changing a password.
const { describe, it, before, beforeEach, after } = require("node:test")
const assert = require("node:assert/strict")
const h = require("./helpers/harness")

const NEW_USER = {
	first_name: "Nia",
	last_name: "Reed",
	email: "nia.reed@example.test",
	password: "Passw0rd!23",
}

describe("registering", () => {
	it("creates a resident, even when the request asks for staff", async () => {
		const res = await h.api("POST", "/auth/register", { body: { ...NEW_USER, role: "staff" } })
		assert.equal(res.status, 201)
		assert.equal(res.body.user.role, "resident")
		const stored = await h.User.findOne({ where: { email: NEW_USER.email } })
		assert.equal(stored.role, "resident")
	})

	it("rejects a weak password", async () => {
		const res = await h.api("POST", "/auth/register", { body: { ...NEW_USER, password: "weak" } })
		assert.equal(res.status, 400)
	})

	it("refuses a second account with the same email", async () => {
		await h.api("POST", "/auth/register", { body: NEW_USER })
		const again = await h.api("POST", "/auth/register", { body: NEW_USER })
		assert.equal(again.status, 403)
		assert.equal(again.body.message, "User already exists")
	})
})

describe("logging in", () => {
	beforeEach(async () => {
		await h.makeUser({ email: "lee@example.test" })
	})

	it("returns a token for the right password", async () => {
		const res = await h.api("POST", "/auth/login", { body: { email: "lee@example.test", password: h.PASSWORD } })
		assert.equal(res.status, 200)
		assert.equal(typeof res.body.token, "string")
	})

	it("gives the same message for a wrong password and for an unknown email (no hint which emails exist)", async () => {
		const wrongPassword = await h.api("POST", "/auth/login", {
			body: { email: "lee@example.test", password: "Wrong!Pass1" },
		})
		const unknownEmail = await h.api("POST", "/auth/login", {
			body: { email: "nobody@example.test", password: "Wrong!Pass1" },
		})
		assert.equal(wrongPassword.status, 403)
		assert.equal(unknownEmail.status, 403)
		assert.equal(wrongPassword.body.message, "Invalid username or password")
		assert.equal(unknownEmail.body.message, "Invalid username or password")
	})
})

describe("the signed-in profile", () => {
	it("GET /auth/me shows the role and never the password", async () => {
		const staff = await h.makeUser({ role: "staff", email: "sam@example.test" })
		const res = await h.api("GET", "/auth/me", { token: h.tokenFor(staff) })
		assert.equal(res.status, 200)
		assert.equal(res.body.user.role, "staff")
		assert.equal(res.body.user.email, "sam@example.test")
		assert.equal("password" in res.body.user, false)
	})
})

describe("changing a password", () => {
	let user
	let token

	beforeEach(async () => {
		user = await h.makeUser()
		token = h.tokenFor(user)
	})

	it("refuses when the current password is wrong", async () => {
		const res = await h.api("PUT", "/auth/resetpassword", {
			token,
			body: { currentPassword: "Wrong!Pass1", newPassword: "NewPassw0rd!" },
		})
		assert.equal(res.status, 403)
		assert.equal(res.body.message, "Incorrect current password")
	})

	it("changes the password, and the old one stops working", async () => {
		const res = await h.api("PUT", "/auth/resetpassword", {
			token,
			body: { currentPassword: h.PASSWORD, newPassword: "NewPassw0rd!" },
		})
		assert.equal(res.status, 200)

		const oldLogin = await h.api("POST", "/auth/login", { body: { email: user.email, password: h.PASSWORD } })
		const newLogin = await h.api("POST", "/auth/login", { body: { email: user.email, password: "NewPassw0rd!" } })
		assert.equal(oldLogin.status, 403)
		assert.equal(newLogin.status, 200)
	})
})

describe("what the report API reveals about people", () => {
	it("never includes the submitter's email, password, or full user record", async () => {
		const owner = await h.makeUser({ first_name: "Dana", last_name: "Tester", email: "dana.private@example.test" })
		await h.makeIssue(owner)
		const res = await h.api("GET", "/issues", { token: h.tokenFor(owner) })
		const text = JSON.stringify(res.body)
		assert.equal(text.includes("dana.private@example.test"), false)
		assert.equal(text.includes("password"), false)
		assert.equal(res.body.issues[0].authorName, "Dana T.")
		assert.equal("user" in res.body.issues[0], false)
	})
})

before(() => h.startServer())
beforeEach(() => h.resetDb())
after(() => h.closeAll())
