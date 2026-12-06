"use strict"

// One row per real status change on a report, so the report page can show its history.
// via is "staff" (a direct change) or "request" (staff approved a resident's request).
// Migrations are frozen snapshots, so nothing here is imported from src.

/** @type {import('sequelize-cli').Migration} */
module.exports = {
	async up(queryInterface, Sequelize) {
		await queryInterface.createTable("status_events", {
			id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
			issueId: {
				type: Sequelize.INTEGER,
				allowNull: false,
				references: { model: "issues", key: "id" },
				onUpdate: "CASCADE",
				onDelete: "CASCADE",
			},
			fromStatus: { type: Sequelize.STRING(20), allowNull: false },
			toStatus: { type: Sequelize.STRING(20), allowNull: false },
			changedById: {
				type: Sequelize.INTEGER,
				allowNull: true,
				references: { model: "users", key: "id" },
				onUpdate: "CASCADE",
				onDelete: "SET NULL",
			},
			via: { type: Sequelize.STRING(20), allowNull: false },
			createdAt: { type: Sequelize.DATE, allowNull: false },
			updatedAt: { type: Sequelize.DATE, allowNull: false },
		})
		await queryInterface.addIndex("status_events", ["issueId"])
	},

	async down(queryInterface) {
		await queryInterface.dropTable("status_events")
	},
}
