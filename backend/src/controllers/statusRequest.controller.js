const { db } = require("../../db")
const { Issue } = require("../models/issue.model")
const { User } = require("../models/user.model")
const { StatusRequest } = require("../models/statusRequest.model")
const { StatusEvent } = require("../models/statusEvent.model")
const { isStaffRole } = require("../constants/userRoles")
const { formatAuthorName } = require("../helpers/issueSerializer")
const { parseStatusRequest, parseDecision } = require("../helpers/statusRequestRules")

const WITH_REQUESTER = { model: User, as: "requester", attributes: ["first_name", "last_name"] }
const WITH_ISSUE = { model: Issue, attributes: ["id", "title", "status"] }

const PENDING_MESSAGE = "This report already has a pending request. Wait for staff to decide, or withdraw it first."

// Shape sent to the browser. The requester is shown as "Dana T." like everywhere else, never by email.
function toStatusRequestJson(request, { withIssue = false } = {}) {
	const { requester, issue, ...fields } = request.get({ plain: true })
	const json = { ...fields, requesterName: formatAuthorName(requester) }
	if (withIssue) json.issue = issue ? { id: issue.id, title: issue.title, status: issue.status } : null
	return json
}

// POST /issues/:id/status-requests (owner only)
async function createStatusRequest(req, res) {
	const { id } = req.params
	const issue = await Issue.findByPk(id)
	if (!issue) {
		return res.status(404).json({ message: "Issue not found" })
	}
	if (issue.userId !== req.user.id) {
		return res.status(403).json({ message: "Only the person who submitted this report can ask for a status change" })
	}

	const parsed = parseStatusRequest(req.body, issue.status)
	if (parsed.error) {
		return res.status(400).json({ message: parsed.error })
	}

	const existing = await StatusRequest.findOne({ where: { issueId: issue.id, state: "pending" } })
	if (existing) {
		return res.status(409).json({ message: PENDING_MESSAGE })
	}

	try {
		const created = await StatusRequest.create({
			issueId: issue.id,
			userId: req.user.id,
			requestedStatus: parsed.requestedStatus,
			note: parsed.note,
			state: "pending",
		})
		const full = await StatusRequest.findByPk(created.id, { include: [WITH_REQUESTER] })
		res.status(201).json({
			message: "Request sent to staff",
			statusRequest: toStatusRequestJson(full),
		})
	} catch (err) {
		// The database allows one pending request per report, so a request that races another one lands here
		if (err.name === "SequelizeUniqueConstraintError") {
			return res.status(409).json({ message: PENDING_MESSAGE })
		}
		throw err
	}
}

// GET /issues/:id/status-requests (the owner, or staff)
async function listIssueStatusRequests(req, res) {
	const { id } = req.params
	const issue = await Issue.findByPk(id)
	if (!issue) {
		return res.status(404).json({ message: "Issue not found" })
	}
	if (issue.userId !== req.user.id && !isStaffRole(req.user.role)) {
		return res.status(403).json({ message: "Only the report's owner or staff can see its status requests" })
	}

	const requests = await StatusRequest.findAll({
		where: { issueId: issue.id },
		include: [WITH_REQUESTER],
		order: [["createdAt", "DESC"], ["id", "DESC"]],
	})
	res.status(200).json({
		message: "Status requests fetched successfully",
		statusRequests: requests.map((request) => toStatusRequestJson(request)),
	})
}

// DELETE /issues/:id/status-requests/:requestId (the person who asked, while it is still pending)
async function withdrawStatusRequest(req, res) {
	const { id, requestId } = req.params
	if (!/^\d+$/.test(requestId)) {
		return res.status(400).json({ message: "Invalid ID" })
	}
	const request = await StatusRequest.findOne({ where: { id: requestId, issueId: id } })
	if (!request) {
		return res.status(404).json({ message: "Status request not found" })
	}
	if (request.userId !== req.user.id) {
		return res.status(403).json({ message: "Only the person who asked can withdraw this request" })
	}

	// Only changes it if it is still pending, so a request staff just decided cannot be withdrawn
	const [changed] = await StatusRequest.update(
		{ state: "withdrawn" },
		{ where: { id: request.id, state: "pending" } },
	)
	if (changed === 0) {
		return res.status(400).json({ message: "Only a pending request can be withdrawn" })
	}
	const updated = await StatusRequest.findByPk(request.id, { include: [WITH_REQUESTER] })
	res.status(200).json({
		message: "Request withdrawn",
		statusRequest: toStatusRequestJson(updated),
	})
}

// GET /status-requests (staff only): everything waiting for a decision, oldest first
async function listPendingStatusRequests(req, res) {
	const requests = await StatusRequest.findAll({
		where: { state: "pending" },
		include: [WITH_REQUESTER, WITH_ISSUE],
		order: [["createdAt", "ASC"], ["id", "ASC"]],
		limit: 100,
	})
	res.status(200).json({
		message: "Pending status requests fetched successfully",
		statusRequests: requests.map((request) => toStatusRequestJson(request, { withIssue: true })),
	})
}

// PATCH /status-requests/:id (staff only). Approve changes the report's status. Decline leaves it alone.
async function decideStatusRequest(req, res) {
	const { id } = req.params
	const parsed = parseDecision(req.body)
	if (parsed.error) {
		return res.status(400).json({ message: parsed.error })
	}

	const request = await StatusRequest.findByPk(id)
	if (!request) {
		return res.status(404).json({ message: "Status request not found" })
	}

	const approved = parsed.decision === "approve"
	// The state change and the report's new status happen together, or not at all.
	// The "where state = pending" check means two staff members cannot both decide the same request.
	const decided = await db.transaction(async (transaction) => {
		const [changed] = await StatusRequest.update(
			{
				state: approved ? "approved" : "declined",
				decisionNote: parsed.decisionNote,
				decidedById: req.user.id,
				decidedAt: new Date(),
			},
			{ where: { id: request.id, state: "pending" }, transaction },
		)
		if (changed === 0) return false
		if (approved) {
			const issue = await Issue.findByPk(request.issueId, { transaction })
			if (issue.status !== request.requestedStatus) {
				await StatusEvent.create(
					{
						issueId: issue.id,
						fromStatus: issue.status,
						toStatus: request.requestedStatus,
						changedById: req.user.id,
						via: "request",
					},
					{ transaction },
				)
			}
			await Issue.update(
				{ status: request.requestedStatus },
				{ where: { id: request.issueId }, transaction },
			)
		}
		return true
	})

	if (!decided) {
		return res.status(409).json({ message: "This request has already been decided" })
	}

	const updated = await StatusRequest.findByPk(request.id, { include: [WITH_REQUESTER, WITH_ISSUE] })
	res.status(200).json({
		message: approved ? "Request approved and the status was changed" : "Request declined",
		statusRequest: toStatusRequestJson(updated, { withIssue: true }),
	})
}

module.exports = {
	createStatusRequest,
	listIssueStatusRequests,
	withdrawStatusRequest,
	listPendingStatusRequests,
	decideStatusRequest,
}
