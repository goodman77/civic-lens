// Report history: every real status change is written down (who changed it, and whether it came from staff or an approved request).
// Staff notes: only staff can add them, and everyone who can see the report can read them.
const { describe, it, before, beforeEach, after } = require("node:test")
const assert = require("node:assert/strict")
const h = require("./helpers/harness")

const REASON = "Please look into this one soon"

describe("status history", () => {
	let owner
	let staff
	let report

	beforeEach(async () => {
		owner = await h.makeUser({ email: "owner@example.test" })
		staff = await h.makeUser({ role: "staff", first_name: "Sam", last_name: "Staffer", email: "staff@example.test" })
		report = await h.makeIssue(owner)
	})

	const activity = (token = h.tokenFor(owner)) => h.api("GET", `/issues/${report.id}/activity`, { token })

	it("a staff status change is recorded with who made it", async () => {
		const res = await h.api("PATCH", `/issues/${report.id}/status`, {
			token: h.tokenFor(staff),
			body: { status: "in_progress" },
		})
		assert.equal(res.status, 200)

		const history = (await activity()).body.statusHistory
		assert.equal(history.length, 1)
		assert.equal(history[0].fromStatus, "open")
		assert.equal(history[0].toStatus, "in_progress")
		assert.equal(history[0].via, "staff")
		assert.equal(history[0].changedByName, "Sam S.")
	})

	it("setting the status it already has is not recorded", async () => {
		await h.api("PATCH", `/issues/${report.id}/status`, { token: h.tokenFor(staff), body: { status: "open" } })
		assert.equal((await activity()).body.statusHistory.length, 0)
	})

	it("an approved resident request is recorded as coming from a request, with the staff member who approved it", async () => {
		const asked = await h.api("POST", `/issues/${report.id}/status-requests`, {
			token: h.tokenFor(owner),
			body: { requestedStatus: "resolved", note: REASON },
		})
		assert.equal(asked.status, 201)
		await h.api("PATCH", `/status-requests/${asked.body.statusRequest.id}`, {
			token: h.tokenFor(staff),
			body: { decision: "approve" },
		})

		const history = (await activity()).body.statusHistory
		assert.equal(history.length, 1)
		assert.equal(history[0].fromStatus, "open")
		assert.equal(history[0].toStatus, "resolved")
		assert.equal(history[0].via, "request")
		assert.equal(history[0].changedByName, "Sam S.")
	})

	it("a declined request leaves no history entry", async () => {
		const asked = await h.api("POST", `/issues/${report.id}/status-requests`, {
			token: h.tokenFor(owner),
			body: { requestedStatus: "resolved", note: REASON },
		})
		await h.api("PATCH", `/status-requests/${asked.body.statusRequest.id}`, {
			token: h.tokenFor(staff),
			body: { decision: "decline", decisionNote: "Still waiting on the council" },
		})
		assert.equal((await activity()).body.statusHistory.length, 0)
	})

	it("lists the changes oldest first, so the story reads top to bottom", async () => {
		const staffToken = h.tokenFor(staff)
		await h.api("PATCH", `/issues/${report.id}/status`, { token: staffToken, body: { status: "in_progress" } })
		await h.api("PATCH", `/issues/${report.id}/status`, { token: staffToken, body: { status: "resolved" } })
		await h.api("PATCH", `/issues/${report.id}/status`, { token: staffToken, body: { status: "closed" } })

		const history = (await activity()).body.statusHistory
		assert.deepEqual(history.map((event) => `${event.fromStatus}->${event.toStatus}`), [
			"open->in_progress",
			"in_progress->resolved",
			"resolved->closed",
		])
	})

	it("keeps the history when the staff member who made a change is deleted", async () => {
		await h.api("PATCH", `/issues/${report.id}/status`, { token: h.tokenFor(staff), body: { status: "in_progress" } })
		await h.User.destroy({ where: { id: staff.id } })

		const history = (await activity()).body.statusHistory
		assert.equal(history.length, 1)
		assert.equal(history[0].toStatus, "in_progress")
		assert.equal(history[0].changedByName, "A former staff member")
	})

	it("another resident can read the history of a report they can see", async () => {
		await h.api("PATCH", `/issues/${report.id}/status`, { token: h.tokenFor(staff), body: { status: "in_progress" } })
		const neighbour = await h.makeUser({ email: "neighbour@example.test" })
		const res = await activity(h.tokenFor(neighbour))
		assert.equal(res.status, 200)
		assert.equal(res.body.statusHistory.length, 1)
	})

	it("needs a signed-in user, and returns 404 for a missing report and 400 for a bad id", async () => {
		assert.equal((await h.api("GET", `/issues/${report.id}/activity`)).status, 403)
		assert.equal((await activity()).status, 200)
		assert.equal((await h.api("GET", "/issues/999999/activity", { token: h.tokenFor(owner) })).status, 404)
		assert.equal((await h.api("GET", "/issues/abc/activity", { token: h.tokenFor(owner) })).status, 400)
	})
})

describe("staff notes on a report", () => {
	let owner
	let staff
	let report

	beforeEach(async () => {
		owner = await h.makeUser({ email: "owner@example.test" })
		staff = await h.makeUser({ role: "staff", first_name: "Sam", last_name: "Staffer", email: "staff@example.test" })
		report = await h.makeIssue(owner)
	})

	const addComment = (token, body) => h.api("POST", `/issues/${report.id}/comments`, { token, body: { body } })

	it("staff can add a note, which is saved trimmed and shows the staff member's name", async () => {
		const res = await addComment(h.tokenFor(staff), "   Crew booked for Tuesday   ")
		assert.equal(res.status, 201)
		assert.equal(res.body.comment.body, "Crew booked for Tuesday")
		assert.equal(res.body.comment.authorName, "Sam S.")

		const comments = (await h.api("GET", `/issues/${report.id}/activity`, { token: h.tokenFor(owner) })).body.comments
		assert.equal(comments.length, 1)
		assert.equal(comments[0].body, "Crew booked for Tuesday")
		assert.equal(comments[0].authorName, "Sam S.")
		assert.equal("email" in comments[0], false)
	})

	it("notes are listed oldest first", async () => {
		await addComment(h.tokenFor(staff), "First visit planned")
		await addComment(h.tokenFor(staff), "Second visit done")
		const comments = (await h.api("GET", `/issues/${report.id}/activity`, { token: h.tokenFor(owner) })).body.comments
		assert.deepEqual(comments.map((c) => c.body), ["First visit planned", "Second visit done"])
	})

	it("residents, including the person who reported it, cannot add notes", async () => {
		const res = await addComment(h.tokenFor(owner), "I think this is fixed")
		assert.equal(res.status, 403)
		assert.equal(res.body.message, "Only staff can do this")
		assert.equal(await h.IssueComment.count(), 0)
	})

	it("refuses an empty, blank, or too long note and accepts one of exactly 500 characters", async () => {
		const token = h.tokenFor(staff)
		for (const body of [undefined, "", "   ", "x".repeat(501)]) {
			const res = await addComment(token, body)
			assert.equal(res.status, 400, String(body).slice(0, 10))
			assert.equal(res.body.message, "Comment must be 1 to 500 characters")
		}
		assert.equal((await addComment(token, "x".repeat(500))).status, 201)
		assert.equal(await h.IssueComment.count(), 1)
	})

	it("returns 404 for a missing report", async () => {
		const res = await h.api("POST", "/issues/999999/comments", { token: h.tokenFor(staff), body: { body: REASON } })
		assert.equal(res.status, 404)
	})
})

before(() => h.startServer())
beforeEach(() => h.resetDb())
after(() => h.closeAll())
