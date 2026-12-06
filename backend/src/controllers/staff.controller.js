const { Op, fn, col } = require("sequelize")
const { Issue } = require("../models/issue.model")
const { User } = require("../models/user.model")
const { StatusRequest } = require("../models/statusRequest.model")
const { STATUSES } = require("../constants/issueOptions")
const { formatAuthorName } = require("../helpers/issueSerializer")

const WEEK_MS = 7 * 24 * 60 * 60 * 1000
const RECENT_LIMIT = 5

// GET /staff/summary (staff only, enforced by requireStaff on the route)
// Counts for the staff overview: reports by status, requests waiting for a decision,
// reports submitted in the last 7 days, and the newest reports.
async function getStaffSummary(req, res) {
	const since = new Date(Date.now() - WEEK_MS)

	const [statusRows, pendingRequests, newThisWeek, recent] = await Promise.all([
		Issue.findAll({
			attributes: ["status", [fn("COUNT", col("id")), "count"]],
			group: ["status"],
			raw: true,
		}),
		StatusRequest.count({ where: { state: "pending" } }),
		Issue.count({ where: { createdAt: { [Op.gte]: since } } }),
		Issue.findAll({
			order: [["createdAt", "DESC"], ["id", "DESC"]],
			limit: RECENT_LIMIT,
			attributes: ["id", "title", "status", "createdAt"],
			include: [{ model: User, attributes: ["first_name", "last_name"] }],
		}),
	])

	const counts = { all: 0 }
	for (const status of STATUSES) counts[status] = 0
	for (const row of statusRows) {
		counts[row.status] = Number(row.count)
		counts.all += Number(row.count)
	}

	res.status(200).json({
		message: "Staff summary fetched successfully",
		counts,
		pendingRequests,
		newThisWeek,
		recent: recent.map((issue) => ({
			id: issue.id,
			title: issue.title,
			status: issue.status,
			createdAt: issue.createdAt,
			authorName: formatAuthorName(issue.user),
		})),
	})
}

const USER_PAGE_SIZE = 20
const USER_MAX_PAGE_SIZE = 50

// Reads ?page and ?limit for GET /staff/users. Returns { page, limit } or { error }.
function readUserPage(query) {
	for (const name of ["page", "limit"]) {
		if (query[name] !== undefined && typeof query[name] !== "string") return { error: `Invalid ${name}` }
	}
	const page = query.page === undefined ? 1 : Number(query.page)
	if (!Number.isInteger(page) || page < 1) return { error: "page must be a whole number of 1 or more" }

	const limit = query.limit === undefined ? USER_PAGE_SIZE : Number(query.limit)
	if (!Number.isInteger(limit) || limit < 1 || limit > USER_MAX_PAGE_SIZE) {
		return { error: `limit must be a whole number from 1 to ${USER_MAX_PAGE_SIZE}` }
	}
	return { page, limit }
}

// GET /staff/users?page=1&limit=20 (staff only, enforced by requireStaff on the route)
// One page of accounts, sorted by name, with how many reports each one has submitted. Passwords are never sent.
// counts covers every account (not just this page), so the summary stays right while paging.
async function listUsers(req, res) {
	const parsed = readUserPage(req.query)
	if (parsed.error) {
		return res.status(400).json({ message: parsed.error })
	}
	const { page, limit } = parsed

	const [total, roleRows, users] = await Promise.all([
		User.count(),
		User.findAll({
			attributes: ["role", [fn("COUNT", col("id")), "count"]],
			group: ["role"],
			raw: true,
		}),
		User.findAll({
			attributes: ["id", "first_name", "last_name", "email", "role", "createdAt"],
			order: [["last_name", "ASC"], ["first_name", "ASC"], ["id", "ASC"]],
			limit,
			offset: (page - 1) * limit,
		}),
	])

	const counts = { all: total, resident: 0, staff: 0, admin: 0 }
	for (const row of roleRows) {
		counts[row.role] = Number(row.count)
	}

	// Report counts only for the accounts on this page
	const reportRows = users.length === 0
		? []
		: await Issue.findAll({
			attributes: ["userId", [fn("COUNT", col("id")), "count"]],
			where: { userId: users.map((user) => user.id) },
			group: ["userId"],
			raw: true,
		})
	const reportCounts = new Map(reportRows.map((row) => [row.userId, Number(row.count)]))

	res.status(200).json({
		message: "Users fetched successfully",
		users: users.map((user) => ({
			id: user.id,
			first_name: user.first_name,
			last_name: user.last_name,
			email: user.email,
			role: user.role,
			createdAt: user.createdAt,
			reportCount: reportCounts.get(user.id) ?? 0,
		})),
		pagination: { page, limit, total, hasMore: page * limit < total },
		counts,
	})
}

module.exports = { getStaffSummary, listUsers }
