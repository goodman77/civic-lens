require("dotenv").config()

const { db } = require("./db")
require("./src/models/user.model")
require("./src/models/issue.model") // registers Issue + User/Issue associations
require("./src/models/vote.model") // registers IssueVote + its associations
require("./src/models/category.model") // registers Category (staff can add rows)
require("./src/models/statusRequest.model") // registers StatusRequest (residents ask staff to change status)
require("./src/models/statusEvent.model") // registers StatusEvent (status history)
require("./src/models/issueComment.model") // registers IssueComment (staff notes)
require("./src/models/issuePhoto.model") // registers IssuePhoto (optional report photo)
const app = require("./src/app")

const PORT = process.env.PORT
const HOST = process.env.HOST

app.listen(PORT, HOST, async () => {
	try {
		await db.authenticate()
		await db.sync({})
		console.log(`[server] running on ${HOST}:${PORT}`)
		console.log(`[database] running`)
	} catch (err) {
		console.error(err)
	}
})
