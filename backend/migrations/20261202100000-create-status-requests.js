"use strict"

// One row per request a resident sends to staff asking for a report's status to change.
// Staff approve or decline it. Nothing changes on the report until staff approve.
// Migrations are frozen snapshots, so the rules are not imported from src here.

/** @type {import('sequelize-cli').Migration} */
module.exports = {
	async up(queryInterface, Sequelize) {
		await queryInterface.createTable("status_requests", {
			id: {
				type: Sequelize.INTEGER,
				primaryKey: true,
				autoIncrement: true,
				allowNull: false,
			},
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
			requestedStatus: {
				type: Sequelize.STRING(20),
				allowNull: false,
			},
			note: {
				type: Sequelize.STRING(500),
				allowNull: false,
			},
			// pending | approved | declined | withdrawn
			state: {
				type: Sequelize.STRING(10),
				allowNull: false,
				defaultValue: "pending",
			},
			decisionNote: {
				type: Sequelize.STRING(500),
				allowNull: true,
			},
			decidedById: {
				type: Sequelize.INTEGER,
				allowNull: true,
				references: { model: "users", key: "id" },
				onUpdate: "CASCADE",
				onDelete: "SET NULL",
			},
			decidedAt: {
				type: Sequelize.DATE,
				allowNull: true,
			},
			createdAt: {
				type: Sequelize.DATE,
				allowNull: false,
			},
			updatedAt: {
				type: Sequelize.DATE,
				allowNull: false,
			},
		})

		await queryInterface.addIndex("status_requests", ["issueId"])

		// The database itself allows at most one pending request per report, even if two requests race.
		await queryInterface.sequelize.query(
			`CREATE UNIQUE INDEX status_requests_one_pending ON status_requests ("issueId") WHERE state = 'pending';`,
		)
	},

	async down(queryInterface) {
		await queryInterface.dropTable("status_requests")
	},
}
