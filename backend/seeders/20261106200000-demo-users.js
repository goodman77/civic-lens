"use strict"

const bcrypt = require("bcrypt")

// The four demo accounts, one of each kind of person. All use the password Password123!
const DEMO_USERS = [
	{ first_name: "Admin", last_name: "User", email: "admin@civiclens.test", role: "admin" },
	{ first_name: "Staff", last_name: "User", email: "staff@civiclens.test", role: "staff" },
	{ first_name: "Resident", last_name: "One", email: "resident1@civiclens.test", role: "resident" },
	{ first_name: "Resident", last_name: "Two", email: "resident2@civiclens.test", role: "resident" },
]

/** @type {import('sequelize-cli').Migration} */
module.exports = {
	async up(queryInterface) {
		const saltRounds = Number(process.env.SALT) || 10
		const password = await bcrypt.hash("Password123!", saltRounds)
		const now = new Date()

		await queryInterface.bulkInsert(
			"users",
			DEMO_USERS.map((user) => ({ ...user, password, createdAt: now, updatedAt: now })),
		)
	},

	async down(queryInterface) {
		await queryInterface.bulkDelete("users", { email: DEMO_USERS.map((user) => user.email) })
	},
}
