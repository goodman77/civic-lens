// Shared setup for the backend tests: a running app, clean tables, and small helpers to make users and reports.
require("./env")

const { once } = require("node:events")
const bcrypt = require("bcrypt")
const jwt = require("jsonwebtoken")
const { db } = require("../../db")
const app = require("../../src/app")
const { User } = require("../../src/models/user.model")
const { Issue } = require("../../src/models/issue.model")
const { IssueVote } = require("../../src/models/vote.model")
const { Category, BUILTIN_CATEGORIES } = require("../../src/models/category.model")
const { StatusRequest } = require("../../src/models/statusRequest.model")
const { StatusEvent } = require("../../src/models/statusEvent.model")
const { IssueComment } = require("../../src/models/issueComment.model")
const { IssuePhoto } = require("../../src/models/issuePhoto.model")

// Keep test output readable: no SQL printed for every query
db.options.logging = false

const PASSWORD = "Passw0rd!23"
const SALT = Number(process.env.SALT)

let server = null
let baseUrl = null

async function startServer() {
	if (server) return
	server = app.listen(0, "127.0.0.1")
	await once(server, "listening")
	baseUrl = `http://127.0.0.1:${server.address().port}`
}

async function stopServer() {
	if (!server) return
	server.close()
	await once(server, "close")
	server = null
}

async function closeAll() {
	await stopServer()
	await db.close()
}

// Empties every table the app writes to. Called before each test so tests don't depend on each other.
async function resetDb() {
	await db.query("TRUNCATE TABLE issue_photos, issue_comments, status_events, issue_votes, status_requests, issues, users, categories RESTART IDENTITY CASCADE")
	await Category.bulkCreate(BUILTIN_CATEGORIES)
}

let userCount = 0

// Creates a user straight in the database (no /auth calls, so the login rate limit isn't used up by setup)
async function makeUser({ role = "resident", first_name = "Dana", last_name = "Tester", email } = {}) {
	userCount += 1
	return User.create({
		first_name,
		last_name,
		email: email ?? `user${userCount}@example.test`,
		password: bcrypt.hashSync(PASSWORD, SALT),
		role,
	})
}

// Signs a token the same way /auth/login does
function tokenFor(user) {
	return jwt.sign({ id: user.id }, process.env.JWT_KEY, { expiresIn: "1h" })
}

async function makeIssue(owner, overrides = {}) {
	return Issue.create({
		userId: owner.id,
		title: "Pothole on Main Street",
		description: "Large hole near the crossing",
		category: "pothole",
		status: "open",
		...overrides,
	})
}

// Calls the running app. Returns { status, body }. body is parsed JSON, or null for an empty response.
async function api(method, path, { token, body } = {}) {
	const headers = {}
	if (token) headers.authorization = `Bearer ${token}`
	if (body !== undefined) headers["content-type"] = "application/json"

	const response = await fetch(baseUrl + path, {
		method,
		headers,
		body: body === undefined ? undefined : JSON.stringify(body),
	})
	const text = await response.text()
	let parsed = null
	try {
		parsed = text ? JSON.parse(text) : null
	} catch {
		parsed = text
	}
	return { status: response.status, body: parsed }
}

// Like api, but returns the raw bytes and response headers (for the photo endpoint, which is not JSON, and for CORS checks)
async function apiRaw(method, path, { token, headers: extraHeaders = {} } = {}) {
	const headers = { ...extraHeaders }
	if (token) headers.authorization = `Bearer ${token}`
	const response = await fetch(baseUrl + path, { method, headers })
	const buffer = Buffer.from(await response.arrayBuffer())
	return { status: response.status, headers: response.headers, buffer }
}

module.exports = {
	PASSWORD,
	db,
	User,
	Issue,
	IssueVote,
	Category,
	StatusRequest,
	StatusEvent,
	IssueComment,
	IssuePhoto,
	startServer,
	closeAll,
	resetDb,
	makeUser,
	makeIssue,
	tokenFor,
	api,
	apiRaw,
}
