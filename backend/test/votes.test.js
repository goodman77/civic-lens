// Voting: one vote per person, never on your own report, and the stored total always matches the vote rows.
const { describe, it, before, beforeEach, after } = require("node:test")
const assert = require("node:assert/strict")
const h = require("./helpers/harness")

describe("voting on someone else's report", () => {
	let owner
	let voter
	let voterToken
	let report

	beforeEach(async () => {
		owner = await h.makeUser({ first_name: "Owen" })
		voter = await h.makeUser({ first_name: "Vera" })
		voterToken = h.tokenFor(voter)
		report = await h.makeIssue(owner)
	})

	it("adds one vote and marks the report as voted for that person", async () => {
		const res = await h.api("POST", `/issues/${report.id}/vote`, { token: voterToken })
		assert.equal(res.status, 200)
		assert.equal(res.body.message, "Vote added")
		assert.equal(res.body.issue.votes, 1)
		assert.equal(res.body.issue.votedByMe, true)
		assert.equal(await h.IssueVote.count({ where: { issueId: report.id } }), 1)
	})

	it("is idempotent: voting twice still counts once", async () => {
		await h.api("POST", `/issues/${report.id}/vote`, { token: voterToken })
		const again = await h.api("POST", `/issues/${report.id}/vote`, { token: voterToken })
		assert.equal(again.status, 200)
		assert.equal(again.body.issue.votes, 1)
		assert.equal(await h.IssueVote.count({ where: { issueId: report.id } }), 1)
	})

	it("removes the vote, and removing it again changes nothing", async () => {
		await h.api("POST", `/issues/${report.id}/vote`, { token: voterToken })
		const removed = await h.api("DELETE", `/issues/${report.id}/vote`, { token: voterToken })
		assert.equal(removed.status, 200)
		assert.equal(removed.body.issue.votes, 0)
		assert.equal(removed.body.issue.votedByMe, false)

		const again = await h.api("DELETE", `/issues/${report.id}/vote`, { token: voterToken })
		assert.equal(again.status, 200)
		assert.equal(again.body.issue.votes, 0)
	})

	it("refuses a vote on your own report, with no change to the count", async () => {
		const res = await h.api("POST", `/issues/${report.id}/vote`, { token: h.tokenFor(owner) })
		assert.equal(res.status, 403)
		assert.equal(res.body.message, "You can't vote on your own report")
		await report.reload()
		assert.equal(report.votes, 0)
	})

	it("returns 404 for a missing report and 400 for a bad id", async () => {
		const missing = await h.api("POST", "/issues/999999/vote", { token: voterToken })
		assert.equal(missing.status, 404)
		const badId = await h.api("POST", "/issues/abc/vote", { token: voterToken })
		assert.equal(badId.status, 400)
	})

	it("does not change the report's 'last updated' time", async () => {
		const before = (await h.Issue.findByPk(report.id)).updatedAt.getTime()
		await new Promise((resolve) => setTimeout(resolve, 20))
		await h.api("POST", `/issues/${report.id}/vote`, { token: voterToken })
		await h.api("DELETE", `/issues/${report.id}/vote`, { token: voterToken })
		const after = (await h.Issue.findByPk(report.id)).updatedAt.getTime()
		assert.equal(after, before)
	})

	it("shows votedByMe only to the person who voted", async () => {
		await h.api("POST", `/issues/${report.id}/vote`, { token: voterToken })
		const asOther = await h.api("GET", `/issues/${report.id}`, { token: h.tokenFor(owner) })
		assert.equal(asOther.body.issue.votes, 1)
		assert.equal(asOther.body.issue.votedByMe, false)
	})
})

describe("vote totals stay in step with the vote rows", () => {
	it("after several people vote and some take it back, the stored total equals the number of rows", async () => {
		const owner = await h.makeUser()
		const report = await h.makeIssue(owner)
		const voters = await Promise.all([1, 2, 3, 4].map((n) => h.makeUser({ first_name: `Voter${n}` })))

		await Promise.all(voters.map((voter) => h.api("POST", `/issues/${report.id}/vote`, { token: h.tokenFor(voter) })))
		await h.api("DELETE", `/issues/${report.id}/vote`, { token: h.tokenFor(voters[0]) })
		await h.api("DELETE", `/issues/${report.id}/vote`, { token: h.tokenFor(voters[1]) })

		await report.reload()
		const rows = await h.IssueVote.count({ where: { issueId: report.id } })
		assert.equal(rows, 2)
		assert.equal(report.votes, rows)
	})

	it("a single person's repeated votes never push the total above one", async () => {
		const owner = await h.makeUser()
		const report = await h.makeIssue(owner)
		const voter = await h.makeUser()
		const token = h.tokenFor(voter)

		await Promise.all(Array.from({ length: 5 }, () => h.api("POST", `/issues/${report.id}/vote`, { token })))
		await report.reload()
		assert.equal(report.votes, 1)
	})
})

describe("what a vote response reveals", () => {
	it("shows the submitter as first name and last initial, never the email or the password", async () => {
		const owner = await h.makeUser({ first_name: "Dana", last_name: "Tester", email: "private@example.test" })
		const report = await h.makeIssue(owner)
		const voter = await h.makeUser()
		const res = await h.api("GET", `/issues/${report.id}`, { token: h.tokenFor(voter) })

		assert.equal(res.body.issue.authorName, "Dana T.")
		const text = JSON.stringify(res.body)
		assert.equal(text.includes("private@example.test"), false)
		assert.equal(text.includes("password"), false)
		assert.equal("user" in res.body.issue, false)
	})
})

before(() => h.startServer())
beforeEach(() => h.resetDb())
after(() => h.closeAll())
