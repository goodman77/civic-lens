const { Issue } = require("../models/issue.model")
const { User } = require("../models/user.model")
const { StatusEvent } = require("../models/statusEvent.model")
const { IssueComment } = require("../models/issueComment.model")
const { formatAuthorName } = require("../helpers/issueSerializer")

const WITH_CHANGER = { model: User, as: "changedBy", attributes: ["first_name", "last_name"] }
const WITH_COMMENTER = { model: User, as: "author", attributes: ["first_name", "last_name"] }
const OLDEST_FIRST = [["createdAt", "ASC"], ["id", "ASC"]]

function toStatusEventJson(event) {
	const { changedBy, ...fields } = event.get({ plain: true })
	return {
		id: fields.id,
		fromStatus: fields.fromStatus,
		toStatus: fields.toStatus,
		// "staff" = changed directly by staff, "request" = approved from a resident's request
		via: fields.via,
		// A deleted staff account leaves changedBy empty. The history still says what changed.
		changedByName: changedBy ? formatAuthorName(changedBy) : "A former staff member",
		createdAt: fields.createdAt,
	}
}

function toCommentJson(comment) {
	const { author, ...fields } = comment.get({ plain: true })
	return {
		id: fields.id,
		body: fields.body,
		authorName: formatAuthorName(author),
		createdAt: fields.createdAt,
	}
}

// GET /issues/:id/activity: the status history and the staff comments, oldest first.
// Anyone signed in can read it, the same as they can read the report itself.
async function getActivity(req, res) {
	const { id } = req.params
	const issue = await Issue.findByPk(id)
	if (!issue) {
		return res.status(404).json({ message: "Issue not found" })
	}

	const [events, comments] = await Promise.all([
		StatusEvent.findAll({ where: { issueId: issue.id }, include: [WITH_CHANGER], order: OLDEST_FIRST }),
		IssueComment.findAll({ where: { issueId: issue.id }, include: [WITH_COMMENTER], order: OLDEST_FIRST }),
	])

	res.status(200).json({
		message: "Activity fetched successfully",
		statusHistory: events.map(toStatusEventJson),
		comments: comments.map(toCommentJson),
	})
}

// POST /issues/:id/comments (staff only, enforced by requireStaff on the route)
async function createComment(req, res) {
	const { id } = req.params
	const issue = await Issue.findByPk(id)
	if (!issue) {
		return res.status(404).json({ message: "Issue not found" })
	}

	// validateComment has already checked the length; only the trimmed text is saved
	const body = req.body.body.trim()
	const created = await IssueComment.create({ issueId: issue.id, userId: req.user.id, body })
	res.status(201).json({
		message: "Comment added",
		comment: toCommentJson(
			await IssueComment.findByPk(created.id, { include: [WITH_COMMENTER] }),
		),
	})
}

module.exports = { getActivity, createComment }
