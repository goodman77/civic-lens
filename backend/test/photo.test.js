// Report photos: optional, one per report, JPEG / PNG / WebP up to 2 MB, read through the API with the session token.
const { describe, it, before, beforeEach, after } = require("node:test")
const assert = require("node:assert/strict")
const h = require("./helpers/harness")

const JPEG_BYTES = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01])
const PNG_BYTES = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d])
const WEBP_BYTES = Buffer.concat([Buffer.from("RIFF"), Buffer.from([0x24, 0x00, 0x00, 0x00]), Buffer.from("WEBPVP8 ")])

const dataUrl = (mimeType, bytes) => `data:${mimeType};base64,${bytes.toString("base64")}`
const jpegUrl = dataUrl("image/jpeg", JPEG_BYTES)
const TYPE_MESSAGE = "Photo must be a JPEG, PNG, or WebP image"
const SIZE_MESSAGE = "Photo must be 2 MB or smaller"

describe("adding a photo to a report", () => {
	let owner
	let token

	beforeEach(async () => {
		owner = await h.makeUser({ email: "owner@example.test" })
		token = h.tokenFor(owner)
	})

	const newReport = (extra = {}) =>
		h.api("POST", "/issues", {
			token,
			body: { title: "Broken bench", description: "Slats missing", category: "pothole", ...extra },
		})

	it("stores a JPEG, PNG or WebP photo and serves the same bytes back with the right type", async () => {
		for (const [mimeType, bytes] of [["image/jpeg", JPEG_BYTES], ["image/png", PNG_BYTES], ["image/webp", WEBP_BYTES]]) {
			const created = await newReport({ photo: dataUrl(mimeType, bytes) })
			assert.equal(created.status, 201)
			assert.equal(created.body.issue.hasPhoto, true)
			// The photo bytes never appear inside the report JSON
			assert.equal("photo" in created.body.issue, false)
			assert.equal("data" in created.body.issue, false)

			const photo = await h.apiRaw("GET", `/issues/${created.body.issue.id}/photo`, { token })
			assert.equal(photo.status, 200)
			assert.equal(photo.headers.get("content-type"), mimeType)
			assert.deepEqual(photo.buffer, bytes)
		}
	})

	it("a report without a photo says so, and has no photo to fetch", async () => {
		const created = await newReport()
		assert.equal(created.status, 201)
		assert.equal(created.body.issue.hasPhoto, false)

		const photo = await h.apiRaw("GET", `/issues/${created.body.issue.id}/photo`, { token })
		assert.equal(photo.status, 404)
	})

	it("refuses a file that is not a JPEG, PNG or WebP, including one whose bytes do not match its label", async () => {
		const gif = `data:image/gif;base64,${Buffer.from("GIF89a....").toString("base64")}`
		const mismatched = dataUrl("image/png", JPEG_BYTES)
		const notAnImageUrl = "https://example.test/photo.jpg"
		for (const photo of [gif, mismatched, notAnImageUrl, "data:image/jpeg;base64,", 12345]) {
			const res = await newReport({ photo })
			assert.equal(res.status, 400, String(photo).slice(0, 40))
			assert.equal(res.body.message, TYPE_MESSAGE)
		}
		assert.equal(await h.Issue.count(), 0, "a rejected photo must not leave a report behind")
	})

	it("refuses a photo over 2 MB", async () => {
		const tooBig = Buffer.concat([JPEG_BYTES, Buffer.alloc(2 * 1024 * 1024)])
		const res = await newReport({ photo: dataUrl("image/jpeg", tooBig) })
		assert.equal(res.status, 400)
		assert.equal(res.body.message, SIZE_MESSAGE)
	})

	it("needs a signed-in user to read a photo", async () => {
		const created = await newReport({ photo: jpegUrl })
		const res = await h.apiRaw("GET", `/issues/${created.body.issue.id}/photo`)
		assert.equal(res.status, 403)
	})

	it("any signed-in user can see the photo of a report they can see", async () => {
		const created = await newReport({ photo: jpegUrl })
		const neighbour = await h.makeUser({ email: "neighbour@example.test" })
		const res = await h.apiRaw("GET", `/issues/${created.body.issue.id}/photo`, { token: h.tokenFor(neighbour) })
		assert.equal(res.status, 200)
		assert.deepEqual(res.buffer, JPEG_BYTES)
	})

	it("the report list and the report details both say whether there is a photo", async () => {
		const withPhoto = await newReport({ photo: jpegUrl })
		const without = await newReport({ title: "No picture" })
		const list = await h.api("GET", "/issues", { token })
		const byId = Object.fromEntries(list.body.issues.map((issue) => [issue.id, issue]))
		assert.equal(byId[withPhoto.body.issue.id].hasPhoto, true)
		assert.equal(byId[without.body.issue.id].hasPhoto, false)

		const details = await h.api("GET", `/issues/${withPhoto.body.issue.id}`, { token })
		assert.equal(details.body.issue.hasPhoto, true)
	})
})

describe("changing or removing a photo", () => {
	let owner
	let token
	let issueId

	beforeEach(async () => {
		owner = await h.makeUser({ email: "owner@example.test" })
		token = h.tokenFor(owner)
		const created = await h.api("POST", "/issues", {
			token,
			body: { title: "Broken bench", description: "Slats missing", category: "pothole", photo: jpegUrl },
		})
		issueId = created.body.issue.id
	})

	const edit = (body) =>
		h.api("PUT", `/issues/${issueId}`, {
			token,
			body: { title: "Broken bench", description: "Slats missing", category: "pothole", ...body },
		})

	it("leaving the photo out of an edit keeps the current photo", async () => {
		const res = await edit({ description: "Slats and a leg missing" })
		assert.equal(res.status, 200)
		assert.equal(res.body.issue.hasPhoto, true)
		const photo = await h.apiRaw("GET", `/issues/${issueId}/photo`, { token })
		assert.deepEqual(photo.buffer, JPEG_BYTES)
	})

	it("sending a new photo replaces the old one", async () => {
		const res = await edit({ photo: dataUrl("image/png", PNG_BYTES) })
		assert.equal(res.status, 200)
		assert.equal(res.body.issue.hasPhoto, true)
		const photo = await h.apiRaw("GET", `/issues/${issueId}/photo`, { token })
		assert.equal(photo.headers.get("content-type"), "image/png")
		assert.deepEqual(photo.buffer, PNG_BYTES)
		assert.equal(await h.IssuePhoto.count({ where: { issueId } }), 1)
	})

	it("sending null removes the photo", async () => {
		const res = await edit({ photo: null })
		assert.equal(res.status, 200)
		assert.equal(res.body.issue.hasPhoto, false)
		const photo = await h.apiRaw("GET", `/issues/${issueId}/photo`, { token })
		assert.equal(photo.status, 404)
	})

	it("a bad replacement photo is refused and the current photo is kept", async () => {
		const res = await edit({ photo: dataUrl("image/gif", JPEG_BYTES) })
		assert.equal(res.status, 400)
		assert.equal(res.body.message, TYPE_MESSAGE)
		const photo = await h.apiRaw("GET", `/issues/${issueId}/photo`, { token })
		assert.deepEqual(photo.buffer, JPEG_BYTES)
	})
})

before(() => h.startServer())
beforeEach(() => h.resetDb())
after(() => h.closeAll())
