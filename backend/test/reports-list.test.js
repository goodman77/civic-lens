// GET /issues: paging, filters, search, sorting, counts, and rejecting bad input.
const { describe, it, before, beforeEach, after } = require("node:test")
const assert = require("node:assert/strict")
const h = require("./helpers/harness")

const ids = (res) => res.body.issues.map((issue) => issue.id)

describe("GET /issues without options (the original behaviour)", () => {
	it("returns every report, newest first, with no paging limit", async () => {
		const owner = await h.makeUser()
		const first = await h.makeIssue(owner, { title: "First" })
		const second = await h.makeIssue(owner, { title: "Second" })
		const res = await h.api("GET", "/issues", { token: h.tokenFor(owner) })

		assert.equal(res.status, 200)
		assert.deepEqual(ids(res), [second.id, first.id])
		assert.deepEqual(res.body.pagination, { page: 1, limit: null, total: 2, hasMore: false })
		assert.deepEqual(res.body.counts, { all: 2, open: 2, in_progress: 0, resolved: 0, closed: 0 })
	})

	it("returns an empty list, not an error, when there are no reports", async () => {
		const user = await h.makeUser()
		const res = await h.api("GET", "/issues", { token: h.tokenFor(user) })
		assert.equal(res.status, 200)
		assert.deepEqual(res.body.issues, [])
		assert.equal(res.body.pagination.total, 0)
	})
})

describe("paging", () => {
	let user
	let token

	beforeEach(async () => {
		user = await h.makeUser()
		token = h.tokenFor(user)
		for (let n = 1; n <= 25; n += 1) {
			await h.makeIssue(user, { title: `Report ${n}` })
		}
	})

	it("gives the first page, and says whether another page exists", async () => {
		const res = await h.api("GET", "/issues?limit=10", { token })
		assert.equal(res.body.issues.length, 10)
		assert.deepEqual(res.body.pagination, { page: 1, limit: 10, total: 25, hasMore: true })
	})

	it("walks every page with no duplicates and no gaps", async () => {
		const seen = []
		for (const page of [1, 2, 3]) {
			const res = await h.api("GET", `/issues?limit=10&page=${page}`, { token })
			seen.push(...ids(res))
			assert.equal(res.body.pagination.hasMore, page < 3)
		}
		assert.equal(seen.length, 25)
		assert.equal(new Set(seen).size, 25)
	})

	it("returns an empty page past the end, with hasMore false", async () => {
		const res = await h.api("GET", "/issues?limit=10&page=4", { token })
		assert.deepEqual(res.body.issues, [])
		assert.equal(res.body.pagination.hasMore, false)
		assert.equal(res.body.pagination.total, 25)
	})
})

describe("filters", () => {
	let owner
	let other
	let token

	beforeEach(async () => {
		owner = await h.makeUser({ first_name: "Owen" })
		other = await h.makeUser({ first_name: "Olga" })
		token = h.tokenFor(owner)
		await h.makeIssue(owner, { title: "Streetlight out", status: "open" })
		await h.makeIssue(owner, { title: "Graffiti wall", status: "resolved" })
		await h.makeIssue(other, { title: "Streetlight flicker", status: "in_progress" })
		await h.makeIssue(other, { title: "Cracked curb", description: "Near the bus stop", status: "closed" })
	})

	it("mine=true returns only the signed-in user's reports, and counts match that scope", async () => {
		const res = await h.api("GET", "/issues?mine=true", { token })
		assert.equal(res.body.issues.length, 2)
		assert.ok(res.body.issues.every((issue) => issue.userId === owner.id))
		assert.deepEqual(res.body.counts, { all: 2, open: 1, in_progress: 0, resolved: 1, closed: 0 })
	})

	it("status narrows the list, but the counts still describe every status in scope", async () => {
		const res = await h.api("GET", "/issues?status=resolved", { token })
		assert.equal(res.body.issues.length, 1)
		assert.equal(res.body.issues[0].status, "resolved")
		assert.equal(res.body.pagination.total, 1)
		assert.deepEqual(res.body.counts, { all: 4, open: 1, in_progress: 1, resolved: 1, closed: 1 })
	})

	it("searches title and description, ignoring case", async () => {
		const byTitle = await h.api("GET", "/issues?q=STREETLIGHT", { token })
		assert.equal(byTitle.body.issues.length, 2)

		const byDescription = await h.api("GET", "/issues?q=bus%20stop", { token })
		assert.equal(byDescription.body.issues.length, 1)
		assert.equal(byDescription.body.issues[0].title, "Cracked curb")
	})

	it("trims spaces around a search", async () => {
		const res = await h.api("GET", "/issues?q=%20%20graffiti%20%20", { token })
		assert.equal(res.body.issues.length, 1)
	})

	it("treats % and _ in a search as plain characters, not wildcards", async () => {
		await h.makeIssue(owner, { title: "Sale 50%_off signs" })
		await h.makeIssue(owner, { title: "Sale 50 off signs" })

		const percent = await h.api("GET", "/issues?q=%25", { token })
		assert.equal(percent.body.issues.length, 1)
		assert.equal(percent.body.issues[0].title, "Sale 50%_off signs")

		const underscore = await h.api("GET", "/issues?q=_", { token })
		assert.equal(underscore.body.issues.length, 1)
	})

	it("filters by category, and the status counts stay inside that category", async () => {
		await h.makeIssue(owner, { title: "Wall tag", category: "graffiti", status: "open" })
		await h.makeIssue(other, { title: "Another tag", category: "graffiti", status: "resolved" })

		const res = await h.api("GET", "/issues?category=graffiti", { token })
		assert.equal(res.status, 200)
		assert.equal(res.body.issues.length, 2)
		assert.ok(res.body.issues.every((issue) => issue.category === "graffiti"))
		assert.equal(res.body.counts.all, 2)
		assert.equal(res.body.counts.open, 1)
		assert.equal(res.body.counts.resolved, 1)

		const narrowed = await h.api("GET", "/issues?category=graffiti&status=open", { token })
		assert.equal(narrowed.body.issues.length, 1)
		assert.equal(narrowed.body.issues[0].title, "Wall tag")
		assert.equal(narrowed.body.counts.all, 2)
	})

	it("sorts by votes, most first, with newest as the tie-break", async () => {
		const reports = await h.Issue.findAll({ order: [["id", "ASC"]] })
		await reports[0].update({ votes: 1 })
		await reports[2].update({ votes: 5 })
		const res = await h.api("GET", "/issues?sort=votes", { token })
		assert.equal(res.body.issues[0].id, reports[2].id)
		assert.equal(res.body.issues[1].id, reports[0].id)
	})
})

describe("rejecting bad list options with a clear 400", () => {
	let token

	beforeEach(async () => {
		token = h.tokenFor(await h.makeUser())
	})

	const cases = [
		["page=0", "page must be a whole number of 1 or more"],
		["page=abc", "page must be a whole number of 1 or more"],
		["limit=0", "limit must be a whole number from 1 to 50"],
		["limit=51", "limit must be a whole number from 1 to 50"],
		["status=nope", "Invalid status"],
		["category=roads", "Invalid category"],
		["sort=hacked", "Invalid sort"],
		["mine=yes", "mine must be true or false"],
		["status=open&status=closed", "Invalid status"],
		[`q=${"a".repeat(101)}`, "Search must be 100 characters or fewer"],
	]

	for (const [query, message] of cases) {
		it(`GET /issues?${query.slice(0, 40)} -> 400`, async () => {
			const res = await h.api("GET", `/issues?${query}`, { token })
			assert.equal(res.status, 400)
			assert.equal(res.body.message, message)
		})
	}

	it("treats search text as data, not SQL", async () => {
		const res = await h.api("GET", `/issues?q=${encodeURIComponent("';DROP TABLE issues;--")}`, { token })
		assert.equal(res.status, 200)
		assert.deepEqual(res.body.issues, [])
		const stillThere = await h.db.query("SELECT to_regclass('public.issues') AS name")
		assert.equal(stillThere[0][0].name, "issues")
	})

	it("requires a signed-in user", async () => {
		const res = await h.api("GET", "/issues?limit=1")
		assert.equal(res.status, 403)
	})
})

before(() => h.startServer())
beforeEach(() => h.resetDb())
after(() => h.closeAll())
