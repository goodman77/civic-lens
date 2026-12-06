"use strict"

// Migrations are frozen snapshots, so the starting categories are written out here
// instead of imported from src (which may change later).
const BUILTIN = [
	["abandoned_property", "Abandoned property"],
	["graffiti", "Graffiti"],
	["other", "Other"],
	["pothole", "Pothole"],
	["streetlight", "Streetlight"],
	["unsafe_intersection", "Unsafe intersection"],
]

/** @type {import('sequelize-cli').Migration} */
module.exports = {
	async up(queryInterface, Sequelize) {
		await queryInterface.createTable("categories", {
			slug: { type: Sequelize.STRING(40), primaryKey: true },
			label: { type: Sequelize.STRING(40), allowNull: false, unique: true },
			createdAt: { type: Sequelize.DATE, allowNull: false },
			updatedAt: { type: Sequelize.DATE, allowNull: false },
		})

		const now = new Date()
		await queryInterface.bulkInsert(
			"categories",
			BUILTIN.map(([slug, label]) => ({ slug, label, createdAt: now, updatedAt: now })),
		)

		// The column was a fixed enum. A plain string lets staff add categories without another migration.
		await queryInterface.sequelize.query(
			`ALTER TABLE "issues" ALTER COLUMN "category" TYPE VARCHAR(40) USING "category"::text;`,
		)
		await queryInterface.sequelize.query(`DROP TYPE IF EXISTS "enum_issues_category";`)
		await queryInterface.addConstraint("issues", {
			fields: ["category"],
			type: "foreign key",
			name: "issues_category_fkey",
			references: { table: "categories", field: "slug" },
			onUpdate: "CASCADE",
			onDelete: "RESTRICT",
		})
	},

	async down(queryInterface) {
		const known = ["pothole", "streetlight", "graffiti", "unsafe_intersection", "abandoned_property", "other"]
		const list = known.map((value) => `'${value}'`).join(", ")

		await queryInterface.removeConstraint("issues", "issues_category_fkey")
		// A category added by staff has no place in the old enum, so those reports go back to "other"
		await queryInterface.sequelize.query(
			`UPDATE "issues" SET "category" = 'other' WHERE "category" NOT IN (${list});`,
		)
		await queryInterface.sequelize.query(`CREATE TYPE "enum_issues_category" AS ENUM (${list});`)
		await queryInterface.sequelize.query(
			`ALTER TABLE "issues" ALTER COLUMN "category" TYPE "enum_issues_category" USING "category"::"enum_issues_category";`,
		)
		await queryInterface.dropTable("categories")
	},
}
