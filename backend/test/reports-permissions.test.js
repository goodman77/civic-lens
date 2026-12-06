// Who may change what on a report: residents own their content, only staff move the status.
const { describe, it, before, beforeEach, after } = require("node:test")
const assert = require("node:assert/strict")
const h = require("./helpers/harness")

const NEW_REPORT = { title: "Broken streetlight", description: "Out for a week", category: "streetlight" }

describe("creating a report", () => {
	let resident
	let token

	beforeEach(async () => {
		resident = await h.makeUser()
		token = h.tokenFor(resident)
	})

	it("always starts as open, even when the client asks for resolved", async () => {
		const res = await h.api("POST", "/issues", { token, body: { ...NEW_REPORT, status: "resolved" } })
		assert.equal(res.status, 201)
		assert.equal(res.body.issue.status, "open")
		const stored = await h.Issue.findByPk(res.body.issue.id)
		assert.equal(stored.status, "open")
	})

	it("rejects a status that is not one of the real statuses", async () => {
		const res = await h.api("POST", "/issues", { token, body: { ...NEW_REPORT, status: "hacked" } })
		assert.equal(res.status, 400)
		assert.equal(res.body.message, "Invalid status")
	})
})

describe("editing a report", () => {
	let owner
	let ownerToken
	let report

	beforeEach(async () => {
		owner = await h.makeUser({ first_name: "Owen" })
		ownerToken = h.tokenFor(owner)
		report = await h.makeIssue(owner, { status: "open" })
	})

	it("lets the owner change title, description and category", async () => {
		const res = await h.api("PUT", `/issues/${report.id}`, {
			token: ownerToken,
			body: { title: "New title", description: "New details", category: "graffiti" },
		})
		assert.equal(res.status, 200)
		assert.equal(res.body.issue.title, "New title")
		assert.equal(res.body.issue.category, "graffiti")
	})

	it("refuses a resident changing the status, and leaves the stored status alone", async () => {
		const res = await h.api("PUT", `/issues/${report.id}`, {
			token: ownerToken,
			body: { title: report.title, description: report.description, category: report.category, status: "resolved" },
		})
		assert.equal(res.status, 403)
		assert.equal(res.body.message, "Only staff can change a report's status")
		await report.reload()
		assert.equal(report.status, "open")
	})

	it("accepts the current status sent back unchanged (old forms keep working)", async () => {
		const res = await h.api("PUT", `/issues/${report.id}`, {
			token: ownerToken,
			body: { title: "Same", description: report.description, category: report.category, status: "open" },
		})
		assert.equal(res.status, 200)
	})

	it("hides another person's report from edit and delete (404, not 403)", async () => {
		const stranger = await h.makeUser({ first_name: "Stan" })
		const strangerToken = h.tokenFor(stranger)

		const put = await h.api("PUT", `/issues/${report.id}`, {
			token: strangerToken,
			body: { title: "Hijacked", description: "x", category: "other" },
		})
		assert.equal(put.status, 404)

		const del = await h.api("DELETE", `/issues/${report.id}`, { token: strangerToken })
		assert.equal(del.status, 404)

		await report.reload()
		assert.equal(report.title, "Pothole on Main Street")
	})

	it("lets the owner delete their own report", async () => {
		const res = await h.api("DELETE", `/issues/${report.id}`, { token: ownerToken })
		assert.equal(res.status, 200)
		assert.equal(await h.Issue.findByPk(report.id), null)
	})
})

describe("changing a report's status (staff only)", () => {
	let resident
	let staff
	let report

	beforeEach(async () => {
		resident = await h.makeUser({ first_name: "Rita" })
		staff = await h.makeUser({ role: "staff", first_name: "Sam" })
		report = await h.makeIssue(resident, { status: "open" })
	})

	it("refuses a resident, and the status does not change", async () => {
		const res = await h.api("PATCH", `/issues/${report.id}/status`, {
			token: h.tokenFor(resident),
			body: { status: "resolved" },
		})
		assert.equal(res.status, 403)
		assert.equal(res.body.message, "Only staff can do this")
		await report.reload()
		assert.equal(report.status, "open")
	})

	it("lets staff move someone else's report through every status", async () => {
		const token = h.tokenFor(staff)
		for (const status of ["in_progress", "resolved", "closed", "open"]) {
			const res = await h.api("PATCH", `/issues/${report.id}/status`, { token, body: { status } })
			assert.equal(res.status, 200, `moving to ${status}`)
			assert.equal(res.body.issue.status, status)
		}
	})

	it("lets staff change only the status, not the content of someone else's report", async () => {
		const token = h.tokenFor(staff)
		await h.api("PATCH", `/issues/${report.id}/status`, { token, body: { status: "resolved", title: "Edited by staff" } })
		await report.reload()
		assert.equal(report.title, "Pothole on Main Street")
		assert.equal(report.status, "resolved")
	})

	it("staff still cannot edit or delete someone else's report", async () => {
		const token = h.tokenFor(staff)
		const put = await h.api("PUT", `/issues/${report.id}`, {
			token,
			body: { title: "x", description: "x", category: "other" },
		})
		assert.equal(put.status, 404)
		const del = await h.api("DELETE", `/issues/${report.id}`, { token })
		assert.equal(del.status, 404)
	})

	it("rejects invalid or missing statuses with 400", async () => {
		const token = h.tokenFor(staff)
		for (const body of [{ status: "hacked" }, { status: "OPEN" }, { status: 5 }, {}]) {
			const res = await h.api("PATCH", `/issues/${report.id}/status`, { token, body })
			assert.equal(res.status, 400, JSON.stringify(body))
		}
	})

	it("returns 404 for a missing report and 400 for a bad id", async () => {
		const token = h.tokenFor(staff)
		const missing = await h.api("PATCH", "/issues/999999/status", { token, body: { status: "open" } })
		assert.equal(missing.status, 404)
		const badId = await h.api("PATCH", "/issues/abc/status", { token, body: { status: "open" } })
		assert.equal(badId.status, 400)
	})

	it("refuses requests with no token or a made-up token", async () => {
		const none = await h.api("PATCH", `/issues/${report.id}/status`, { body: { status: "resolved" } })
		assert.equal(none.status, 403)
		const fake = await h.api("PATCH", `/issues/${report.id}/status`, { token: "not-a-token", body: { status: "resolved" } })
		assert.equal(fake.status, 403)
	})

	it("takes staff powers away at once when someone is demoted (role is read on every request)", async () => {
		const token = h.tokenFor(staff)
		await staff.update({ role: "resident" })
		const res = await h.api("PATCH", `/issues/${report.id}/status`, { token, body: { status: "resolved" } })
		assert.equal(res.status, 403)
	})

	it("refuses a token for an account that has been deleted", async () => {
		const token = h.tokenFor(staff)
		await staff.destroy()
		const res = await h.api("PATCH", `/issues/${report.id}/status`, { token, body: { status: "resolved" } })
		assert.equal(res.status, 403)
		assert.equal(res.body.message, "Forbidden")
	})
})

describe("reports seen by staff in the API", () => {
	it("staff see the same reports residents see (no extra or hidden rows)", async () => {
		const resident = await h.makeUser()
		const staff = await h.makeUser({ role: "staff" })
		await h.makeIssue(resident)
		const asStaff = await h.api("GET", "/issues", { token: h.tokenFor(staff) })
		const asResident = await h.api("GET", "/issues", { token: h.tokenFor(resident) })
		assert.equal(asStaff.body.issues.length, 1)
		assert.equal(asResident.body.issues.length, 1)
	})
})

before(() => h.startServer())
beforeEach(() => h.resetDb())
after(() => h.closeAll())
