// Only the origins in CORS_ORIGIN may call the API from a browser.
// Set before the app loads, so the test does not depend on what is in the developer's .env file.
process.env.CORS_ORIGIN = "http://localhost:5173,https://civiclens.example.test"

const { describe, it, before, beforeEach, after } = require("node:test")
const assert = require("node:assert/strict")
const h = require("./helpers/harness")

describe("which websites may call the API", () => {
	it("allows a listed origin and echoes it back", async () => {
		const res = await h.apiRaw("GET", "/categories", {
			headers: { origin: "http://localhost:5173" },
		})
		assert.equal(res.status, 200)
		assert.equal(res.headers.get("access-control-allow-origin"), "http://localhost:5173")
	})

	it("allows every origin in the list, not only the first", async () => {
		const res = await h.apiRaw("GET", "/categories", {
			headers: { origin: "https://civiclens.example.test" },
		})
		assert.equal(res.headers.get("access-control-allow-origin"), "https://civiclens.example.test")
	})

	it("sends no allow header to an origin that is not listed, but still answers", async () => {
		const res = await h.apiRaw("GET", "/categories", {
			headers: { origin: "https://evil.example.test" },
		})
		// The server still responds. Without the header the browser refuses to hand the answer to the page.
		assert.equal(res.status, 200)
		assert.equal(res.headers.get("access-control-allow-origin"), null)
	})

	it("answers the browser's preflight for a listed origin, and not for an unlisted one", async () => {
		const allowed = await h.apiRaw("OPTIONS", "/issues", {
			headers: {
				origin: "http://localhost:5173",
				"access-control-request-method": "PATCH",
				"access-control-request-headers": "authorization,content-type",
			},
		})
		assert.equal(allowed.status, 204)
		assert.equal(allowed.headers.get("access-control-allow-origin"), "http://localhost:5173")
		assert.match(allowed.headers.get("access-control-allow-methods") || "", /PATCH/)

		const blocked = await h.apiRaw("OPTIONS", "/issues", {
			headers: {
				origin: "https://evil.example.test",
				"access-control-request-method": "PATCH",
			},
		})
		assert.equal(blocked.headers.get("access-control-allow-origin"), null)
	})

	it("requests with no Origin header (curl, same-site pages) still work", async () => {
		const res = await h.apiRaw("GET", "/categories")
		assert.equal(res.status, 200)
		assert.equal(res.headers.get("access-control-allow-origin"), null)
	})
})

before(() => h.startServer())
beforeEach(() => h.resetDb())
after(() => h.closeAll())
