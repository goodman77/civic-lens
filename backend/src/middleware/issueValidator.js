const { STATUSES } = require("../constants/issueOptions")
const { Category } = require("../models/category.model")
const { isNonEmptyText, isValidTitle, isValidDescription, isValidCategory, isValidId, parseListQuery } = require("../helpers/issueValidation")
const { parsePhoto } = require("../helpers/photoValidation")

async function categoryExists(slug) {
	const found = await Category.findByPk(slug)
	return Boolean(found)
}

// Checks the fields a resident controls. "status" is optional here: new reports always start as "open",
// and only staff change a status (PATCH /issues/:id/status). If a client does send one, it must still be a real status.
async function validateIssue(req, res, next) {
    if (!req.body || typeof req.body !== "object") {
		return res.status(400).json({
			message: "JSON body is required with title, description, and category",
		})
	}
	const { title, description, category, status, photo } = req.body

	if (!isNonEmptyText(title)) {
		return res.status(400).json({ message: "Title is required" })
	}
    if (!isValidTitle(title)) {
		return res.status(400).json({ message: "Title must be less than 100 characters" })
	}
    if (!isNonEmptyText(description)) {
		return res.status(400).json({ message: "Description is required" })
	}
    if (!isValidDescription(description)) {
		return res.status(400).json({ message: "Description must be less than 1000 characters" })
	}
    if (!isValidCategory(category) || !(await categoryExists(category))) {
		return res.status(400).json({ message: "Invalid category" })
	}
    if (status !== undefined && (typeof status !== "string" || !STATUSES.includes(status))) {
		return res.status(400).json({ message: "Invalid status" })
	}
	// photo is optional. null on an edit means "remove the photo", so only a real value is checked.
	if (photo !== undefined && photo !== null) {
		const parsed = parsePhoto(photo)
		if (parsed.error) {
			return res.status(400).json({ message: parsed.error })
		}
	}
    next()
}

// For PATCH /issues/:id/status: the new status is required and must be one of the real statuses
function validateStatusChange(req, res, next) {
	const status = req.body && req.body.status
	if (typeof status !== "string" || !STATUSES.includes(status)) {
		return res.status(400).json({ message: "Status must be one of: " + STATUSES.join(", ") })
	}
	next()
}

// For POST /issues/:id/comments: a staff note of 1 to 500 characters once trimmed
const COMMENT_MAX = 500
function validateComment(req, res, next) {
	const body = req.body && typeof req.body.body === "string" ? req.body.body.trim() : ""
	if (body.length === 0 || body.length > COMMENT_MAX) {
		return res.status(400).json({ message: `Comment must be 1 to ${COMMENT_MAX} characters` })
	}
	next()
}

function validateId(req, res, next) {
	const { id } = req.params
    if (!id) {
		return res.status(400).json({ message: "ID is required" })
	}
	if (!isValidId(id)) {
		return res.status(400).json({ message: "Invalid ID" })
	}
	next()
}

// Checks the optional ?page, limit, status, q, sort and mine parameters of GET /issues.
// On success the cleaned values are available to the controller as req.listOptions.
async function validateListQuery(req, res, next) {
	const { options, error } = parseListQuery(req.query)
	if (error) {
		return res.status(400).json({ message: error })
	}
	if (options.category && !(await categoryExists(options.category))) {
		return res.status(400).json({ message: "Invalid category" })
	}
	req.listOptions = options
	next()
}

module.exports = { validateIssue, validateId, validateListQuery, validateStatusChange, validateComment }