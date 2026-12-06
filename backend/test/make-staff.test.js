// The make-staff command is the only way to change a role, so it gets its own tests.
// It runs as a real child process, the same way an operator runs it.
const { describe, it, before, beforeEach, after } = require("node:test")
const assert = require("node:assert/strict")
const { execFile } = require("node:child_process")
const path = require("node:path")
const { promisify } = require("node:util")
const h = require("./helpers/harness")
const { TEST_DB_URL } = require("./helpers/env")

const run = promisify(execFile)
const SCRIPT = path.resolve(__dirname, "../scripts/make-staff.js")

async function makeStaff(...args) {
	try {
		const { stdout } = await run(process.execPath, [SCRIPT, ...args], {
			env: { ...process.env, DB_URL: TEST_DB_URL },
		})
		return { code: 0, output: stdout }
	} catch (error) {
		return { code: error.code, output: `${error.stdout}${error.stderr}` }
	}
}

describe("npm run make-staff", () => {
	let person

	beforeEach(async () => {
		person = await h.makeUser({ first_name: "Pat", email: "pat.operator@example.test" })
	})

	it("promotes an existing account to staff", async () => {
		const res = await makeStaff("pat.operator@example.test")
		assert.equal(res.code, 0)
		assert.match(res.output, /is now staff/)
		await person.reload()
		assert.equal(person.role, "staff")
	})

	it("says so, and changes nothing, when the account is already staff", async () => {
		await person.update({ role: "staff" })
		const res = await makeStaff("pat.operator@example.test")
		assert.equal(res.code, 0)
		assert.match(res.output, /already staff/)
	})

	it("demotes back to resident with --resident", async () => {
		await person.update({ role: "staff" })
		const res = await makeStaff("pat.operator@example.test", "--resident")
		assert.equal(res.code, 0)
		await person.reload()
		assert.equal(person.role, "resident")
	})

	it("makes an admin with --admin", async () => {
		const res = await makeStaff("pat.operator@example.test", "--admin")
		assert.equal(res.code, 0)
		assert.match(res.output, /is now admin/)
		await person.reload()
		assert.equal(person.role, "admin")
	})

	it("refuses --admin together with --resident", async () => {
		const res = await makeStaff("pat.operator@example.test", "--admin", "--resident")
		assert.equal(res.code, 1)
		await person.reload()
		assert.equal(person.role, "resident")
	})

	it("fails clearly for an email with no account, and changes nothing", async () => {
		const res = await makeStaff("nobody@example.test")
		assert.equal(res.code, 1)
		assert.match(res.output, /No account with the email nobody@example.test/)
	})

	it("prints usage when no email is given", async () => {
		const res = await makeStaff()
		assert.equal(res.code, 1)
		assert.match(res.output, /Usage: npm run make-staff/)
	})
})

before(() => h.startServer())
beforeEach(() => h.resetDb())
after(() => h.closeAll())
