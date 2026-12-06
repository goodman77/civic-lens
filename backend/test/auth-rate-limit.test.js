// The /auth limiter allows 60 requests a minute per IP, then answers 429.
// It lives in memory, so this runs in its own process and doesn't affect other test files.
const { describe, it, before, after } = require("node:test")
const assert = require("node:assert/strict")
const h = require("./helpers/harness")

describe("/auth rate limit", () => {
	it("allows 60 requests a minute, then blocks the 61st", async () => {
		const statuses = []
		for (let n = 1; n <= 61; n += 1) {
			// GET /auth/me without a token is refused with 403, but it still counts toward the limit
			const res = await h.api("GET", "/auth/me")
			statuses.push(res.status)
		}
		assert.deepEqual(statuses.slice(0, 60), Array(60).fill(403))
		assert.equal(statuses[60], 429)
	})
})

before(() => h.startServer())
after(() => h.closeAll())
