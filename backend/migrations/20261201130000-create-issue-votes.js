"use strict"

// One row per vote. The unique pair (userId, issueId) is what stops a person voting twice on the same report.
// The issues.votes column stays as the running total so listing reports does not need a count query.

/** @type {import('sequelize-cli').Migration} */
module.exports = {
	async up(queryInterface, Sequelize) {
		await queryInterface.createTable("issue_votes", {
			id: {
				type: Sequelize.INTEGER,
				primaryKey: true,
				autoIncrement: true,
				allowNull: false,
			},
			userId: {
				type: Sequelize.INTEGER,
				allowNull: false,
				references: { model: "users", key: "id" },
				onUpdate: "CASCADE",
				onDelete: "CASCADE",
			},
			issueId: {
				type: Sequelize.INTEGER,
				allowNull: false,
				references: { model: "issues", key: "id" },
				onUpdate: "CASCADE",
				onDelete: "CASCADE",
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

		await queryInterface.addConstraint("issue_votes", {
			fields: ["userId", "issueId"],
			type: "unique",
			name: "issue_votes_user_issue_unique",
		})
		await queryInterface.addIndex("issue_votes", ["issueId"])
	},

	async down(queryInterface) {
		await queryInterface.dropTable("issue_votes")
	},
}
