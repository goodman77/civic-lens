"use strict"

// Migrations are frozen snapshots, so the role names are written out here
// instead of imported from src/constants (which may change later).
const ROLES = ["resident", "staff"]

/** @type {import('sequelize-cli').Migration} */
module.exports = {
	async up(queryInterface, Sequelize) {
		// Everyone who already has an account becomes a resident. Staff are promoted with `npm run make-staff`.
		await queryInterface.addColumn("users", "role", {
			type: Sequelize.ENUM(...ROLES),
			allowNull: false,
			defaultValue: "resident",
		})
	},

	async down(queryInterface) {
		await queryInterface.removeColumn("users", "role")
		await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_users_role";')
	},
}
