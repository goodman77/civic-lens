// Staff can add categories. Residents cannot. "Other" is already in the starting list.
const { describe, it, before, beforeEach, after } = require("node:test")
const assert = require("node:assert/strict")
const h = require("./helpers/harness")

describe("the category list", () => {
	it("is public and already includes Other", async () => {
		const res = await h.api("GET", "/categories")
		assert.equal(res.status, 200)
		const labels = res.body.categories.map((category) => category.label)
		assert.ok(labels.includes("Other"))
		assert.ok(labels.includes("Pothole"))
		assert.equal(res.body.categories.length, 6)
	})
})

describe("adding a category", () => {
	let staffToken
	let residentToken

	beforeEach(async () => {
		staffToken = h.tokenFor(await h.makeUser({ role: "staff", first_name: "Sam" }))
		residentToken = h.tokenFor(await h.makeUser({ first_name: "Rita" }))
	})

	it("lets staff add one, and a report can use it", async () => {
		const added = await h.api("POST", "/categories", { token: staffToken, body: { label: "Dog waste" } })
		assert.equal(added.status, 201)
		assert.equal(added.body.category.slug, "dog_waste")
		assert.equal(added.body.category.label, "Dog waste")

		const owner = await h.makeUser()
		const report = await h.api("POST", "/issues", {
			token: h.tokenFor(owner),
			body: { title: "Bag on the corner", description: "Left by the bin", category: "dog_waste" },
		})
		assert.equal(report.status, 201)
		assert.equal(report.body.issue.category, "dog_waste")
	})

	it("refuses a resident, and refuses a request with no token", async () => {
		const resident = await h.api("POST", "/categories", { token: residentToken, body: { label: "Noise" } })
		assert.equal(resident.status, 403)
		assert.equal(resident.body.message, "Only staff can do this")

		const none = await h.api("POST", "/categories", { body: { label: "Noise" } })
		assert.equal(none.status, 403)
		assert.equal(none.body.message, "Forbidden")

		const still = await h.Category.findByPk("noise")
		assert.equal(still, null)
	})

	it("refuses a duplicate, including Other typed in a different case", async () => {
		await h.api("POST", "/categories", { token: staffToken, body: { label: "Sidewalk" } })
		const again = await h.api("POST", "/categories", { token: staffToken, body: { label: "sidewalk" } })
		assert.equal(again.status, 409)
		assert.equal(again.body.message, "That category already exists")

		const other = await h.api("POST", "/categories", { token: staffToken, body: { label: "other" } })
		assert.equal(other.status, 409)
	})

	it("refuses an empty name and a name that is only symbols", async () => {
		const empty = await h.api("POST", "/categories", { token: staffToken, body: { label: " " } })
		assert.equal(empty.status, 400)
		const symbols = await h.api("POST", "/categories", { token: staffToken, body: { label: "!!!" } })
		assert.equal(symbols.status, 400)
	})

	it("takes the ability away as soon as the staff member is demoted", async () => {
		const staff = await h.User.findOne({ where: { role: "staff" } })
		await staff.update({ role: "resident" })
		const res = await h.api("POST", "/categories", { token: staffToken, body: { label: "Flooding" } })
		assert.equal(res.status, 403)
	})
})

before(() => h.startServer())
beforeEach(() => h.resetDb())
after(() => h.closeAll())
