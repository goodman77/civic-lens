// Residents ask staff to change a report's status. Staff approve or decline. Nothing changes until staff approve.
const { describe, it, before, beforeEach, after } = require("node:test")
const assert = require("node:assert/strict")
const h = require("./helpers/harness")

const NOTE = "The pothole is still here after a month"

describe("asking for a status change", () => {
	let owner
	let ownerToken
	let stranger
	let strangerToken

	beforeEach(async () => {
		owner = await h.makeUser({ first_name: "Owen" })
		ownerToken = h.tokenFor(owner)
		stranger = await h.makeUser({ first_name: "Stan" })
		strangerToken = h.tokenFor(stranger)
	})

	it("lets the owner ask for an open report to be marked resolved, and nothing changes yet", async () => {
		const report = await h.makeIssue(owner, { status: "open" })
		const res = await h.api("POST", `/issues/${report.id}/status-requests`, {
			token: ownerToken,
			body: { requestedStatus: "resolved", note: NOTE },
		})
		assert.equal(res.status, 201)
		assert.equal(res.body.statusRequest.state, "pending")
		assert.equal(res.body.statusRequest.requestedStatus, "resolved")
		assert.equal(res.body.statusRequest.requesterName, "Owen T.")
		assert.equal(res.body.statusRequest.user, undefined, "never send the requester's account")

		await report.reload()
		assert.equal(report.status, "open")
	})

	it("refuses someone who did not submit the report", async () => {
		const report = await h.makeIssue(owner, { status: "open" })
		const res = await h.api("POST", `/issues/${report.id}/status-requests`, {
			token: strangerToken,
			body: { requestedStatus: "resolved", note: NOTE },
		})
		assert.equal(res.status, 403)
		assert.equal(res.body.message, "Only the person who submitted this report can ask for a status change")
		assert.equal(await h.StatusRequest.count(), 0)
	})

	it("allows only the moves in the rules: resolve an active report, reopen a finished one", async () => {
		const active = await h.makeIssue(owner, { status: "in_progress" })
		const finished = await h.makeIssue(owner, { status: "resolved", title: "Old one" })

		const wrongForActive = await h.api("POST", `/issues/${active.id}/status-requests`, {
			token: ownerToken,
			body: { requestedStatus: "open", note: NOTE },
		})
		assert.equal(wrongForActive.status, 400)
		assert.equal(wrongForActive.body.message, "This report can only be asked to move to Resolved")

		const reopenInProgress = await h.api("POST", `/issues/${finished.id}/status-requests`, {
			token: ownerToken,
			body: { requestedStatus: "in_progress", note: NOTE },
		})
		assert.equal(reopenInProgress.status, 201)

		const finishedThenResolved = await h.makeIssue(owner, { status: "closed", title: "Closed one" })
		const resolveClosed = await h.api("POST", `/issues/${finishedThenResolved.id}/status-requests`, {
			token: ownerToken,
			body: { requestedStatus: "resolved", note: NOTE },
		})
		assert.equal(resolveClosed.status, 400)
	})

	it("rejects a note that is too short or too long", async () => {
		const report = await h.makeIssue(owner, { status: "open" })
		const short = await h.api("POST", `/issues/${report.id}/status-requests`, {
			token: ownerToken,
			body: { requestedStatus: "resolved", note: "too short" },
		})
		assert.equal(short.status, 400)

		const long = await h.api("POST", `/issues/${report.id}/status-requests`, {
			token: ownerToken,
			body: { requestedStatus: "resolved", note: "x".repeat(501) },
		})
		assert.equal(long.status, 400)
	})

	it("allows only one pending request per report", async () => {
		const report = await h.makeIssue(owner, { status: "open" })
		const first = await h.api("POST", `/issues/${report.id}/status-requests`, {
			token: ownerToken,
			body: { requestedStatus: "resolved", note: NOTE },
		})
		assert.equal(first.status, 201)

		const second = await h.api("POST", `/issues/${report.id}/status-requests`, {
			token: ownerToken,
			body: { requestedStatus: "resolved", note: "Asking again, please" },
		})
		assert.equal(second.status, 409)
		assert.match(second.body.message, /already has a pending request/)
	})

	it("refuses a request with no token", async () => {
		const report = await h.makeIssue(owner, { status: "open" })
		const res = await h.api("POST", `/issues/${report.id}/status-requests`, {
			body: { requestedStatus: "resolved", note: NOTE },
		})
		assert.equal(res.status, 403)
		assert.equal(res.body.message, "Forbidden")
	})
})

describe("seeing and withdrawing requests", () => {
	let owner
	let ownerToken
	let stranger
	let strangerToken
	let report

	beforeEach(async () => {
		owner = await h.makeUser({ first_name: "Owen" })
		ownerToken = h.tokenFor(owner)
		stranger = await h.makeUser({ first_name: "Stan" })
		strangerToken = h.tokenFor(stranger)
		report = await h.makeIssue(owner, { status: "open" })
	})

	it("shows the owner their requests, and hides them from other residents", async () => {
		await h.api("POST", `/issues/${report.id}/status-requests`, {
			token: ownerToken,
			body: { requestedStatus: "resolved", note: NOTE },
		})
		const mine = await h.api("GET", `/issues/${report.id}/status-requests`, { token: ownerToken })
		assert.equal(mine.status, 200)
		assert.equal(mine.body.statusRequests.length, 1)

		const others = await h.api("GET", `/issues/${report.id}/status-requests`, { token: strangerToken })
		assert.equal(others.status, 403)
		assert.equal(others.body.message, "Only the report's owner or staff can see its status requests")
	})

	it("lets the owner withdraw a pending request, then allows a new one", async () => {
		const created = await h.api("POST", `/issues/${report.id}/status-requests`, {
			token: ownerToken,
			body: { requestedStatus: "resolved", note: NOTE },
		})
		const requestId = created.body.statusRequest.id

		const notYours = await h.api("DELETE", `/issues/${report.id}/status-requests/${requestId}`, { token: strangerToken })
		assert.equal(notYours.status, 403)

		const withdrawn = await h.api("DELETE", `/issues/${report.id}/status-requests/${requestId}`, { token: ownerToken })
		assert.equal(withdrawn.status, 200)
		assert.equal(withdrawn.body.statusRequest.state, "withdrawn")

		const again = await h.api("POST", `/issues/${report.id}/status-requests`, {
			token: ownerToken,
			body: { requestedStatus: "resolved", note: NOTE },
		})
		assert.equal(again.status, 201)
	})

	it("refuses to withdraw a request that staff already decided", async () => {
		const staff = await h.makeUser({ role: "staff", first_name: "Sam" })
		const created = await h.api("POST", `/issues/${report.id}/status-requests`, {
			token: ownerToken,
			body: { requestedStatus: "resolved", note: NOTE },
		})
		await h.api("PATCH", `/status-requests/${created.body.statusRequest.id}`, {
			token: h.tokenFor(staff),
			body: { decision: "decline", decisionNote: "We need a photo first" },
		})
		const res = await h.api("DELETE", `/issues/${report.id}/status-requests/${created.body.statusRequest.id}`, {
			token: ownerToken,
		})
		assert.equal(res.status, 400)
		assert.equal(res.body.message, "Only a pending request can be withdrawn")
	})
})

describe("staff deciding requests", () => {
	let owner
	let ownerToken
	let staff
	let staffToken
	let report
	let requestId

	beforeEach(async () => {
		owner = await h.makeUser({ first_name: "Owen" })
		ownerToken = h.tokenFor(owner)
		staff = await h.makeUser({ role: "staff", first_name: "Sam" })
		staffToken = h.tokenFor(staff)
		report = await h.makeIssue(owner, { status: "in_progress" })
		const created = await h.api("POST", `/issues/${report.id}/status-requests`, {
			token: ownerToken,
			body: { requestedStatus: "resolved", note: NOTE },
		})
		requestId = created.body.statusRequest.id
	})

	it("lists pending requests for staff, with the report title", async () => {
		const res = await h.api("GET", "/status-requests", { token: staffToken })
		assert.equal(res.status, 200)
		assert.equal(res.body.statusRequests.length, 1)
		assert.equal(res.body.statusRequests[0].issue.title, report.title)
		assert.equal(res.body.statusRequests[0].requesterName, "Owen T.")
	})

	it("refuses the queue and decisions to residents", async () => {
		const queue = await h.api("GET", "/status-requests", { token: ownerToken })
		assert.equal(queue.status, 403)
		assert.equal(queue.body.message, "Only staff can do this")

		const decide = await h.api("PATCH", `/status-requests/${requestId}`, {
			token: ownerToken,
			body: { decision: "approve" },
		})
		assert.equal(decide.status, 403)
		assert.equal(decide.body.message, "Only staff can do this")
		await report.reload()
		assert.equal(report.status, "in_progress")
	})

	it("approving changes the report's status and records who decided", async () => {
		const res = await h.api("PATCH", `/status-requests/${requestId}`, {
			token: staffToken,
			body: { decision: "approve" },
		})
		assert.equal(res.status, 200)
		assert.equal(res.body.statusRequest.state, "approved")

		await report.reload()
		assert.equal(report.status, "resolved")
		const stored = await h.StatusRequest.findByPk(requestId)
		assert.equal(stored.decidedById, staff.id)
		assert.ok(stored.decidedAt)
	})

	it("declining keeps the status and needs a reason", async () => {
		const noReason = await h.api("PATCH", `/status-requests/${requestId}`, {
			token: staffToken,
			body: { decision: "decline" },
		})
		assert.equal(noReason.status, 400)

		const res = await h.api("PATCH", `/status-requests/${requestId}`, {
			token: staffToken,
			body: { decision: "decline", decisionNote: "The crew is still booked for this" },
		})
		assert.equal(res.status, 200)
		assert.equal(res.body.statusRequest.state, "declined")
		assert.equal(res.body.statusRequest.decisionNote, "The crew is still booked for this")

		await report.reload()
		assert.equal(report.status, "in_progress")
	})

	it("refuses a second decision on the same request", async () => {
		await h.api("PATCH", `/status-requests/${requestId}`, {
			token: staffToken,
			body: { decision: "approve" },
		})
		const again = await h.api("PATCH", `/status-requests/${requestId}`, {
			token: staffToken,
			body: { decision: "decline", decisionNote: "Changed my mind after all" },
		})
		assert.equal(again.status, 409)
		assert.equal(again.body.message, "This request has already been decided")
		await report.reload()
		assert.equal(report.status, "resolved")
	})

	it("lets the owner ask again after a decision, and staff see only pending ones", async () => {
		await h.api("PATCH", `/status-requests/${requestId}`, {
			token: staffToken,
			body: { decision: "decline", decisionNote: "Needs a photo first" },
		})
		const queue = await h.api("GET", "/status-requests", { token: staffToken })
		assert.equal(queue.body.statusRequests.length, 0)

		const again = await h.api("POST", `/issues/${report.id}/status-requests`, {
			token: ownerToken,
			body: { requestedStatus: "resolved", note: "Here is the photo you asked for" },
		})
		assert.equal(again.status, 201)
	})

	it("rejects a decision that is not approve or decline", async () => {
		const res = await h.api("PATCH", `/status-requests/${requestId}`, {
			token: staffToken,
			body: { decision: "maybe" },
		})
		assert.equal(res.status, 400)
	})
})

describe("showing a waiting request in the My reports list", () => {
	it("marks only the submitter's report while a request is pending, and clears it after withdrawal", async () => {
		const owner = await h.makeUser({ first_name: "Owen" })
		const ownerToken = h.tokenFor(owner)
		const stranger = await h.makeUser({ first_name: "Stan" })
		const strangerToken = h.tokenFor(stranger)
		const report = await h.makeIssue(owner, { status: "open" })

		const before = await h.api("GET", "/issues?mine=true", { token: ownerToken })
		assert.equal(before.body.issues[0].hasPendingStatusRequest, false)

		const sent = await h.api("POST", `/issues/${report.id}/status-requests`, {
			token: ownerToken,
			body: { requestedStatus: "resolved", note: NOTE },
		})
		assert.equal(sent.status, 201)

		const during = await h.api("GET", "/issues?mine=true", { token: ownerToken })
		assert.equal(during.body.issues[0].hasPendingStatusRequest, true)

		// Another resident looking at the same report is never told a request exists
		const other = await h.api("GET", "/issues", { token: strangerToken })
		const seenByOther = other.body.issues.find((issue) => issue.id === report.id)
		assert.equal(seenByOther.hasPendingStatusRequest, false)

		await h.api("DELETE", `/issues/${report.id}/status-requests/${sent.body.statusRequest.id}`, {
			token: ownerToken,
		})
		const after = await h.api("GET", "/issues?mine=true", { token: ownerToken })
		assert.equal(after.body.issues[0].hasPendingStatusRequest, false)
	})
})

before(() => h.startServer())
beforeEach(() => h.resetDb())
after(() => h.closeAll())
