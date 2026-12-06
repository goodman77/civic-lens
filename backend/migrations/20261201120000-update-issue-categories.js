"use strict"

// Migrations are frozen snapshots, so the category lists are written out here
// instead of imported from src/constants (which may change later).
const OLD_CATEGORIES = ["roads", "safety", "environment", "other"]
const NEW_CATEGORIES = ["pothole", "streetlight", "graffiti", "unsafe_intersection", "abandoned_property", "other"]

const toSqlList = (values) => values.map((value) => `'${value}'`).join(", ")

// Replaces the "enum_issues_category" type. Postgres can't remove enum values,
// so the column is converted to text, the type is rebuilt, and rows are mapped back.
async function replaceCategoryEnum(queryInterface, values) {
	const sequelize = queryInterface.sequelize

	await sequelize.query(`ALTER TABLE "issues" ALTER COLUMN "category" TYPE VARCHAR(100) USING "category"::text;`)
	await sequelize.query(`DROP TYPE IF EXISTS "enum_issues_category";`)
	await sequelize.query(`CREATE TYPE "enum_issues_category" AS ENUM (${toSqlList(values)});`)
	// Any existing value not in the new list falls back to 'other'
	await sequelize.query(
		`ALTER TABLE "issues" ALTER COLUMN "category" TYPE "enum_issues_category" USING (` +
			`CASE WHEN "category" IN (${toSqlList(values)}) THEN "category" ELSE 'other' END` +
			`)::"enum_issues_category";`
	)
}

/** @type {import('sequelize-cli').Migration} */
module.exports = {
	async up(queryInterface) {
		await replaceCategoryEnum(queryInterface, NEW_CATEGORIES)
	},

	async down(queryInterface) {
		await replaceCategoryEnum(queryInterface, OLD_CATEGORIES)
	},
}
