const { STATUSES } = require("../constants/issueOptions")
const { isCategorySlug } = require("./categoryValidation")

function isNonEmptyText(value) {
	return typeof value === "string" && value.trim().length > 0
}

function isValidTitle(title) {
	return isNonEmptyText(title) && title.trim().length <= 100
}

function isValidDescription(description) {
	return isNonEmptyText(description) && description.trim().length <= 1000
}

function isValidCategory(category) {
	return isCategorySlug(category)
}

function isValidStatus(status) {
	let statusValue = !status ? "open" : status.toLowerCase()
	return STATUSES.includes(statusValue)
}

const SORTS = ["newest", "votes"]
const MAX_PAGE_SIZE = 50
const MAX_SEARCH_LENGTH = 100

// Reads the optional list parameters of GET /issues and checks them.
// Returns { options } when valid, or { error } with a message for a 400 response.
//   page   1, 2, 3 ...            (default 1)
//   limit  1 - 50                 (default: no limit, return everything, as the API always did)
//   status   open | in_progress | resolved | closed
//   category a slug that exists in the categories table (for example pothole, or one staff added)
//   q        search text, matched against title and description
//   sort   newest (default) | votes
//   mine   "true" = only the signed-in user's issues
function parseListQuery(query) {
	const read = (name) => {
		const value = query[name]
		return value === undefined || value === "" ? undefined : value
	}
	for (const name of ["page", "limit", "status", "category", "q", "sort", "mine"]) {
		if (read(name) !== undefined && typeof read(name) !== "string") {
			return { error: `Invalid ${name}` }
		}
	}

	const page = read("page") === undefined ? 1 : Number(read("page"))
	if (!Number.isInteger(page) || page < 1) return { error: "page must be a whole number of 1 or more" }

	let limit = null
	if (read("limit") !== undefined) {
		limit = Number(read("limit"))
		if (!Number.isInteger(limit) || limit < 1 || limit > MAX_PAGE_SIZE) {
			return { error: `limit must be a whole number from 1 to ${MAX_PAGE_SIZE}` }
		}
	}

	const status = read("status") ?? null
	if (status !== null && !STATUSES.includes(status)) return { error: "Invalid status" }

	const category = read("category") ?? null
	if (category !== null && !isCategorySlug(category)) return { error: "Invalid category" }

	const search = (read("q") ?? "").trim()
	if (search.length > MAX_SEARCH_LENGTH) return { error: `Search must be ${MAX_SEARCH_LENGTH} characters or fewer` }

	const sort = read("sort") ?? "newest"
	if (!SORTS.includes(sort)) return { error: "Invalid sort" }

	const mine = read("mine")
	if (mine !== undefined && mine !== "true" && mine !== "false") return { error: "mine must be true or false" }

	return { options: { page, limit, status, category, search: search || null, sort, mine: mine === "true" } }
}

function isValidId(id) {
	return /^\d+$/.test(String(id))
}

module.exports = {
	isNonEmptyText,
	isValidTitle,
	isValidDescription,
	isValidCategory,
	isValidStatus,
	isValidId,
	parseListQuery,
}
