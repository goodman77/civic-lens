const { Op, fn, col } = require("sequelize")
const { db } = require("../../db")
const { Issue } = require("../models/issue.model")
const { User } = require("../models/user.model")
const { IssueVote } = require("../models/vote.model")
const { Category } = require("../models/category.model")
const { IssuePhoto } = require("../models/issuePhoto.model")
const { StatusEvent } = require("../models/statusEvent.model")
const { toIssueJson, findVotedIssueIds, findPendingRequestIssueIds } = require("../helpers/issueSerializer")
const { parsePhoto } = require("../helpers/photoValidation")

// Loads the submitter with each issue. Only first_name and last_name are selected.
const WITH_AUTHOR = { model: User, attributes: ["first_name", "last_name"] }
const WITH_CATEGORY = { model: Category, as: "categoryInfo", attributes: ["label"] }
// Only the row's existence is needed (for hasPhoto). The bytes are never selected here.
const WITH_PHOTO = { model: IssuePhoto, attributes: ["issueId"] }

// "50%_off" must search for those exact characters, so LIKE's special characters are escaped
const escapeLike = (text) => text.replace(/[\\%_]/g, (char) => `\\${char}`)

const SORT_ORDERS = {
	newest: [["createdAt", "DESC"], ["id", "DESC"]],
	votes: [["votes", "DESC"], ["createdAt", "DESC"], ["id", "DESC"]],
}

// GET /issues
// With no parameters this returns every issue, newest first, exactly as before.
// Optional parameters (checked by validateListQuery): page, limit, status, category, q, sort, mine.
// The response also carries:
//   pagination: { page, limit, total, hasMore }   total = issues matching ALL the filters
//   counts:     { all, open, in_progress, resolved, closed }   matching the search / "mine" / category scope,
//               so the status chips still show every status inside the chosen category
async function getAllIssues(req, res) {
	const { page, limit, status, category, search, sort, mine } = req.listOptions

	// The scope is everything except the status filter (it decides the counts)
	const scope = {}
	if (mine) scope.userId = req.user.id
	if (category) scope.category = category
	if (search) {
		const pattern = `%${escapeLike(search)}%`
		scope[Op.or] = [{ title: { [Op.iLike]: pattern } }, { description: { [Op.iLike]: pattern } }]
	}
	const where = status ? { ...scope, status } : scope

	const [issues, total, statusRows] = await Promise.all([
		Issue.findAll({
			where,
			order: SORT_ORDERS[sort],
			include: [WITH_AUTHOR, WITH_CATEGORY, WITH_PHOTO],
			...(limit ? { limit, offset: (page - 1) * limit } : {}),
		}),
		Issue.count({ where }),
		Issue.findAll({
			where: scope,
			attributes: ["status", [fn("COUNT", col("id")), "count"]],
			group: ["status"],
			raw: true,
		}),
	])

	const counts = { all: 0, open: 0, in_progress: 0, resolved: 0, closed: 0 }
	for (const row of statusRows) {
		counts[row.status] = Number(row.count)
		counts.all += Number(row.count)
	}

	const votedIds = await findVotedIssueIds(
		req.user.id,
		issues.map((issue) => issue.id),
	)
	// Only the submitter learns whether a request is waiting. Other residents always get false.
	const ownIds = issues.filter((issue) => issue.userId === req.user.id).map((issue) => issue.id)
	const pendingIds = await findPendingRequestIssueIds(ownIds)
	res.status(200).json({
		message: "Issues fetched successfully",
		issues: issues.map((issue) => ({
			...toIssueJson(issue, { votedByMe: votedIds.has(issue.id) }),
			hasPendingStatusRequest: pendingIds.has(issue.id),
		})),
		pagination: {
			page: limit ? page : 1,
			limit,
			total,
			hasMore: limit ? page * limit < total : false,
		},
		counts,
	})
}

async function getIssueById(req, res) {
	const { id } = req.params
	const issue = await Issue.findByPk(id, { include: [WITH_AUTHOR, WITH_CATEGORY, WITH_PHOTO] })
	if (!issue) {
		return res.status(404).json({
			message: "Issue not found",
		})
	}
	const votedIds = await findVotedIssueIds(req.user.id, [issue.id])
	res.status(200).json({
		message: "Issue fetched successfully",
		issue: toIssueJson(issue, { votedByMe: votedIds.has(issue.id) }),
	});
}

// GET /issues/:id/photo. Anyone signed in who can see the report can see its photo.
async function getIssuePhoto(req, res) {
	const photo = await IssuePhoto.findByPk(req.params.id)
	if (!photo) {
		return res.status(404).json({ message: "This report has no photo" })
	}
	res.set("Content-Type", photo.mimeType)
	// "no-cache" lets the browser keep a copy but check it each time, so a replaced photo shows up straight away
	res.set("Cache-Control", "private, no-cache")
	res.set("X-Content-Type-Options", "nosniff")
	res.status(200).send(photo.data)
}

async function createIssue(req, res) {
	const { title, description, category, photo } = req.body
	const userId = req.user.id   // ← from JWT middleware
	const parsedPhoto = photo ? parsePhoto(photo) : null

	// A new report always starts as "open" (shown as "Submitted"). Any status sent by the client is ignored:
	// only staff move a report forward, through changeStatus.
	// The report and its photo are saved together, or not at all.
	const issue = await db.transaction(async (transaction) => {
		const created = await Issue.create(
			{ title, description, category, status: "open", userId },
			{ transaction },
		)
		if (parsedPhoto) {
			await IssuePhoto.create({ issueId: created.id, ...parsedPhoto }, { transaction })
		}
		return created
	})

	const categoryRow = await Category.findByPk(category)
	res.status(201).json({
		message: "Issue created successfully",
		issue: toIssueJson(issue, {
			author: req.user,
			votedByMe: false,
			categoryLabel: categoryRow?.label,
			hasPhoto: Boolean(parsedPhoto),
		}),
	})
}

// The owner edits the content and may replace or remove the photo.
// photo: a data URL replaces the photo, null removes it, and leaving it out keeps the current one.
async function updateIssue(req, res) {
	const { id } = req.params
	const { title, description, category, status, photo } = req.body
	const issue = await Issue.findOne({
		where: {
			userId: req.user.id,
			id: id,
		},
		include: [WITH_PHOTO],
	})
	if (!issue) {
		return res.status(404).json({
			message: "Issue not found",
		})
	}
	// The owner edits the content. The status is not theirs to change (sending the current one back is fine).
	if (status !== undefined && status !== issue.status) {
		return res.status(403).json({
			message: "Only staff can change a report's status",
		})
	}

	const parsedPhoto = typeof photo === "string" ? parsePhoto(photo) : null
	let hasPhoto = Boolean(issue.issuePhoto)
	await db.transaction(async (transaction) => {
		await issue.update({ title, description, category }, { transaction })
		if (photo === null) {
			await IssuePhoto.destroy({ where: { issueId: issue.id }, transaction })
			hasPhoto = false
		} else if (parsedPhoto) {
			await IssuePhoto.upsert({ issueId: issue.id, ...parsedPhoto }, { transaction })
			hasPhoto = true
		}
	})

	const categoryRow = await Category.findByPk(category)
	return res.status(200).json({
		message: "Issue updated successfully",
		issue: toIssueJson(issue, {
			author: req.user,
			votedByMe: false,
			categoryLabel: categoryRow?.label,
			hasPhoto,
		}),
	});
}

// PATCH /issues/:id/status (staff only, enforced by requireStaff on the route)
// Works on any report, not just the staff member's own. Nothing else about the report can be changed here.
// A real change is written to the report's history. Setting the status it already has is not history.
async function changeStatus(req, res) {
	const { id } = req.params
	const issue = await Issue.findByPk(id, { include: [WITH_AUTHOR, WITH_CATEGORY, WITH_PHOTO] })
	if (!issue) {
		return res.status(404).json({
			message: "Issue not found",
		})
	}
	const nextStatus = req.body.status
	if (nextStatus !== issue.status) {
		await db.transaction(async (transaction) => {
			const previous = issue.status
			await issue.update({ status: nextStatus }, { transaction })
			await StatusEvent.create(
				{ issueId: issue.id, fromStatus: previous, toStatus: nextStatus, changedById: req.user.id, via: "staff" },
				{ transaction },
			)
		})
	}
	const votedIds = await findVotedIssueIds(req.user.id, [issue.id])
	res.status(200).json({
		message: "Status updated successfully",
		issue: toIssueJson(issue, { votedByMe: votedIds.has(issue.id) }),
	})
}

async function deleteIssue(req, res) {
	const { id } = req.params
	const issue = await Issue.findOne({
		where: {
			userId: req.user.id,
			id: id,
		},
	})
	if (!issue) {
		return res.status(404).json({
			message: "Issue not found",
		})
	}
	await issue.destroy()
	res.status(200).json({
		message: "Issue deleted successfully",
	})
}

// Adds or removes the signed-in user's vote. Both directions can be repeated safely:
// voting twice counts once, and removing a vote that does not exist changes nothing.
async function changeVote(req, res, wantsVote) {
	const { id } = req.params
	const issue = await Issue.findByPk(id)
	if (!issue) {
		return res.status(404).json({
			message: "Issue not found",
		})
	}
	if (issue.userId === req.user.id) {
		return res.status(403).json({
			message: "You can't vote on your own report",
		})
	}

	const vote = { userId: req.user.id, issueId: issue.id }

	// The vote row and the running total on the issue change together or not at all.
	// silent: true keeps updatedAt as it was, because a vote is not an edit of the report.
	await db.transaction(async (transaction) => {
		if (wantsVote) {
			const [, created] = await IssueVote.findOrCreate({ where: vote, transaction })
			if (created) await Issue.increment("votes", { by: 1, where: { id: issue.id }, silent: true, transaction })
		} else {
			const removed = await IssueVote.destroy({ where: vote, transaction })
			if (removed > 0) await Issue.decrement("votes", { by: 1, where: { id: issue.id }, silent: true, transaction })
		}
	})

	const updated = await Issue.findByPk(issue.id, { include: [WITH_AUTHOR, WITH_CATEGORY, WITH_PHOTO] })
	res.status(200).json({
		message: wantsVote ? "Vote added" : "Vote removed",
		issue: toIssueJson(updated, { votedByMe: wantsVote }),
	})
}

const voteIssue = (req, res) => changeVote(req, res, true)
const unvoteIssue = (req, res) => changeVote(req, res, false)

module.exports = {
	getAllIssues,
	getIssueById,
	getIssuePhoto,
	createIssue,
	updateIssue,
	deleteIssue,
	voteIssue,
	unvoteIssue,
	changeStatus,
}
