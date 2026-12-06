"use strict"

// Public notes that staff add to a report. Every signed-in user who can see the report can read them.
// Migrations are frozen snapshots, so nothing here is imported from src.

/** @type {import('sequelize-cli').Migration} */
module.exports = {
	async up(queryInterface, Sequelize) {
		await queryInterface.createTable("issue_comments", {
			id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
			issueId: {
				type: Sequelize.INTEGER,
				allowNull: false,
				references: { model: "issues", key: "id" },
				onUpdate: "CASCADE",
				onDelete: "CASCADE",
			},
			userId: {
				type: Sequelize.INTEGER,
				allowNull: false,
				references: { model: "users", key: "id" },
				onUpdate: "CASCADE",
				onDelete: "CASCADE",
			},
			body: { type: Sequelize.STRING(500), allowNull: false },
			createdAt: { type: Sequelize.DATE, allowNull: false },
			updatedAt: { type: Sequelize.DATE, allowNull: false },
		})
		await queryInterface.addIndex("issue_comments", ["issueId"])
	},

	async down(queryInterface) {
		await queryInterface.dropTable("issue_comments")
	},
}
