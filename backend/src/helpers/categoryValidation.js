const LABEL_MAX = 40

// "Dog waste" -> "dog_waste". Used as the value stored on a report, so it never changes after creation.
function slugFromLabel(label) {
	return label
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "_")
		.replace(/^_+|_+$/g, "")
		.slice(0, LABEL_MAX)
}

// A category name staff typed. Letters, numbers, and single spaces. "Other" is already one of these.
function parseCategoryLabel(value) {
	if (typeof value !== "string") return { error: "Enter a category name" }
	const label = value.trim().replace(/\s+/g, " ")
	if (label.length < 2 || label.length > LABEL_MAX) {
		return { error: `Enter a category name of 2 to ${LABEL_MAX} characters` }
	}
	if (!/^[A-Za-z0-9]+(?:[ ][A-Za-z0-9]+)*$/.test(label)) {
		return { error: "Use letters, numbers, and spaces only" }
	}
	const slug = slugFromLabel(label)
	if (!slug) return { error: "Use letters, numbers, and spaces only" }
	return { label, slug }
}

// The slug a report or a filter may use. It must already exist in the categories table.
function isCategorySlug(value) {
	return typeof value === "string" && /^[a-z0-9_]{1,40}$/.test(value)
}

module.exports = { parseCategoryLabel, isCategorySlug, slugFromLabel }
