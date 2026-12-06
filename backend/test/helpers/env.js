// Points the app at the TEST database. Every test file must load this before anything that imports db.js.
//
// The tests delete rows between cases, so they must never run against the development database.
// This file refuses to continue unless the database name ends in "_test".
const path = require("node:path")
require("dotenv").config({ path: path.resolve(__dirname, "../../.env"), quiet: true })

function testDatabaseUrl() {
	if (process.env.TEST_DB_URL) return process.env.TEST_DB_URL
	const url = new URL(process.env.DB_URL)
	url.pathname = `${url.pathname.replace(/\/$/, "")}_test`
	return url.toString()
}

const TEST_DB_URL = testDatabaseUrl()
const databaseName = new URL(TEST_DB_URL).pathname.replace(/^\//, "")

if (!databaseName.endsWith("_test")) {
	throw new Error(`Refusing to run tests against "${databaseName}". The test database name must end in _test.`)
}
if (TEST_DB_URL === process.env.DB_URL) {
	throw new Error("The test database is the same as DB_URL. Set TEST_DB_URL to a separate _test database.")
}

process.env.DB_URL = TEST_DB_URL

module.exports = { TEST_DB_URL }
