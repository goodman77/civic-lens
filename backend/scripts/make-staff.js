// Change an account's role from the command line.
//
//   npm run make-staff -- someone@example.com             make them staff
//   npm run make-staff -- someone@example.com --admin     make them an admin
//   npm run make-staff -- someone@example.com --resident  make them a resident again
//
// This is the only way to make an admin: the API and the Users page can only move people between
// resident and staff, so nobody can promote themselves. The person must already have an account.
// They need to log in again (or refresh) to see the new tools.
require("dotenv").config({ quiet: true })

const { db } = require("../db")
const { User } = require("../src/models/user.model")
const { RESIDENT, STAFF, ADMIN } = require("../src/constants/userRoles")

async function main() {
	const args = process.argv.slice(2)
	const demote = args.includes("--resident")
	const promoteToAdmin = args.includes("--admin")
	const email = args.find((arg) => !arg.startsWith("--"))

	if (!email) {
		console.error("Usage: npm run make-staff -- <email> [--admin | --resident]")
		return 1
	}
	if (demote && promoteToAdmin) {
		console.error("Choose one of --admin or --resident, not both.")
		return 1
	}

	const user = await User.findOne({ where: { email } })
	if (!user) {
		console.error(`No account with the email ${email}. They need to register first.`)
		return 1
	}

	const role = demote ? RESIDENT : promoteToAdmin ? ADMIN : STAFF
	if (user.role === role) {
		console.log(`${user.first_name} ${user.last_name} (${email}) is already ${role}. Nothing changed.`)
		return 0
	}

	await user.update({ role })
	console.log(`${user.first_name} ${user.last_name} (${email}) is now ${role}.`)
	return 0
}

main()
	.then((code) => {
		process.exitCode = code
	})
	.catch((error) => {
		console.error("Could not update the role:", error.message)
		process.exitCode = 1
	})
	.finally(() => db.close())
