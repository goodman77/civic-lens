// The staff overview: counts by status, requests waiting for a decision, reports this week, and the newest reports.
const { describe, it, before, beforeEach, after } = require("node:test")
const assert = require("node:assert/strict")
const h = require("./helpers/harness")

describe("staff summary", () => {
	let owner
	let staff

	beforeEach(async () => {
		owner = await h.makeUser({ email: "owner@example.test", first_name: "Ada", last_name: "Lovelace" })
		staff = await h.makeUser({ role: "staff", first_name: "Sam", last_name: "Staffer", email: "staff@example.test" })
	})

	it("only staff can open it", async () => {
		assert.equal((await h.api("GET", "/staff/summary")).status, 403)
		const residentRes = await h.api("GET", "/staff/summary", { token: h.tokenFor(owner) })
		assert.equal(residentRes.status, 403)
		assert.equal(residentRes.body.message, "Only staff can do this")
	})

	it("counts reports by status, with every status present even when it is zero", async () => {
		await h.makeIssue(owner, { status: "open" })
		await h.makeIssue(owner, { status: "open" })
		await h.makeIssue(owner, { status: "in_progress" })
		await h.makeIssue(owner, { status: "resolved" })

		const res = await h.api("GET", "/staff/summary", { token: h.tokenFor(staff) })
		assert.equal(res.status, 200)
		assert.deepEqual(res.body.counts, { all: 4, open: 2, in_progress: 1, resolved: 1, closed: 0 })
	})

	it("counts requests that are waiting for a decision, and nothing else", async () => {
		const first = await h.makeIssue(owner, { status: "open" })
		const second = await h.makeIssue(owner, { status: "open" })
		await h.api("POST", `/issues/${first.id}/status-requests`, {
			token: h.tokenFor(owner),
			body: { requestedStatus: "resolved", note: "The pothole was filled last week" },
		})
		await h.api("POST", `/issues/${second.id}/status-requests`, {
			token: h.tokenFor(owner),
			body: { requestedStatus: "resolved", note: "The pothole was filled last week" },
		})
		const decided = (await h.StatusRequest.findOne({ where: { issueId: second.id } }))
		await h.api("PATCH", `/status-requests/${decided.id}`, { token: h.tokenFor(staff), body: { decision: "decline", decisionNote: "Not enough detail yet" } })

		const res = await h.api("GET", "/staff/summary", { token: h.tokenFor(staff) })
		assert.equal(res.body.pendingRequests, 1)
	})

	it("counts reports submitted in the last 7 days, not older ones", async () => {
		await h.makeIssue(owner, { title: "Recent one" })
		const old = await h.makeIssue(owner, { title: "Old one" })
		await h.db.query("UPDATE issues SET \"createdAt\" = now() - interval '10 days' WHERE id = :id", { replacements: { id: old.id } })

		const res = await h.api("GET", "/staff/summary", { token: h.tokenFor(staff) })
		assert.equal(res.body.newThisWeek, 1)
		assert.equal(res.body.counts.all, 2)
	})

	it("lists the five newest reports, newest first, with the submitter as first name and last initial", async () => {
		for (let i = 1; i <= 6; i += 1) {
			await h.makeIssue(owner, { title: `Report ${i}` })
		}
		const res = await h.api("GET", "/staff/summary", { token: h.tokenFor(staff) })
		assert.deepEqual(res.body.recent.map((r) => r.title), ["Report 6", "Report 5", "Report 4", "Report 3", "Report 2"])
		assert.equal(res.body.recent[0].authorName, "Ada L.")
		assert.equal("email" in res.body.recent[0], false)
	})
})

before(() => h.startServer())
beforeEach(() => h.resetDb())
after(() => h.closeAll())
