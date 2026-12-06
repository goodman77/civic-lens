const fs = require("fs")
const path = require("path")
const express = require("express")
const cors = require("cors")
const app = express()

const rateLimiter = require("./middleware/rateLimiter")
const errorHandler = require("./middleware/errorHandler")
const issueRoutes = require("./routes/issue.routes")
const authRoutes = require("./routes/auth.routes")
const categoryRoutes = require("./routes/category.routes")
const statusRequestRoutes = require("./routes/statusRequest.routes")
const staffRoutes = require("./routes/staff.routes")
const adminRoutes = require("./routes/admin.routes")
const validateSession = require("./middleware/validateSession")

// Browsers may only call the API from the origins listed in CORS_ORIGIN (comma separated).
// Requests with no Origin header (curl, the Docker page on the same port) are not browser cross-origin calls, so they are not affected.
const DEFAULT_CORS_ORIGINS = "http://localhost:5173,http://127.0.0.1:5173"
const allowedOrigins = (process.env.CORS_ORIGIN || DEFAULT_CORS_ORIGINS)
	.split(",")
	.map((origin) => origin.trim())
	.filter(Boolean)

const corsOptions = {
	// A callback that returns false sends no Access-Control-Allow-Origin header, so the browser blocks the response
	origin: (origin, callback) => callback(null, allowedOrigins.includes(origin) ? origin : false),
	methods: ["GET", "POST", "PUT", "PATCH", "DELETE"], // only what you use (PATCH: staff status changes)
	allowedHeaders: ["Content-Type", "Authorization"], // only headers you need
	credentials: true, // only if you use cookies / auth headers from the browser
	optionsSuccessStatus: 204,
	maxAge: 8640
}

// cors runs first so preflight (OPTIONS) requests don't count toward rate limits.
// The JSON limit is raised so a report photo (up to 2 MB, sent as base64) fits in one request.
app.use(express.json({ limit: "4mb" }))
app.use(cors(corsOptions))

// rate limiting only on auth routes (login/register), not on every request
app.use("/auth", rateLimiter, authRoutes)
app.use("/issues", validateSession, issueRoutes)
app.use("/categories", categoryRoutes)
app.use("/status-requests", validateSession, statusRequestRoutes)
app.use("/staff", validateSession, staffRoutes)
app.use("/admin", validateSession, adminRoutes)

// Docker sets STATIC_DIR to the built React app. Local development leaves it unset and uses Vite.
const staticDir = process.env.STATIC_DIR
const serveFrontend = Boolean(staticDir && fs.existsSync(staticDir))
if (serveFrontend) {
	app.use(express.static(staticDir))
}

const API_PREFIXES = ["/auth", "/issues", "/categories", "/status-requests", "/staff", "/admin"]

// Pages such as /reports are handled by React. Unknown API paths still get JSON.
app.use((req, res, next) => {
	const isApi = API_PREFIXES.some((prefix) => req.path === prefix || req.path.startsWith(`${prefix}/`))
	const isPage = serveFrontend && (req.method === "GET" || req.method === "HEAD") && !isApi && !path.extname(req.path)
	if (!isPage) {
		return res.status(404).json({ message: "Route not found" })
	}
	res.sendFile(path.join(staticDir, "index.html"), (err) => {
		if (err) next(err)
	})
})

app.use(errorHandler)

module.exports = app
