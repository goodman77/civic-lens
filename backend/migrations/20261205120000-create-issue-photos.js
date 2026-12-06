"use strict"

// At most one photo per report. The image bytes are stored in Postgres (bytea), so the photo
// travels with the database and needs no separate file storage. The list queries never load these bytes.
// Migrations are frozen snapshots, so nothing here is imported from src.

/** @type {import('sequelize-cli').Migration} */
module.exports = {
	async up(queryInterface, Sequelize) {
		await queryInterface.createTable("issue_photos", {
			issueId: {
				type: Sequelize.INTEGER,
				primaryKey: true,
				allowNull: false,
				references: { model: "issues", key: "id" },
				onUpdate: "CASCADE",
				onDelete: "CASCADE",
			},
			mimeType: { type: Sequelize.STRING(30), allowNull: false },
			data: { type: Sequelize.BLOB, allowNull: false },
			createdAt: { type: Sequelize.DATE, allowNull: false },
			updatedAt: { type: Sequelize.DATE, allowNull: false },
		})
	},

	async down(queryInterface) {
		await queryInterface.dropTable("issue_photos")
	},
}
