"use strict"

// Adds "admin" to the role list. Admins can do everything staff can, and also create accounts and
// change people between resident and staff. Nobody becomes an admin through the API.
// Migrations are frozen snapshots, so nothing here is imported from src.

/** @type {import('sequelize-cli').Migration} */
module.exports = {
	async up(queryInterface) {
		await queryInterface.sequelize.query(`ALTER TYPE "enum_users_role" ADD VALUE IF NOT EXISTS 'admin';`)
	},

	// Postgres can't remove one value from an enum, so the type is replaced. Admins become staff, so nobody loses access.
	async down(queryInterface) {
		const { sequelize } = queryInterface
		await sequelize.query(`UPDATE "users" SET "role" = 'staff' WHERE "role" = 'admin';`)
		await sequelize.query(`ALTER TABLE "users" ALTER COLUMN "role" DROP DEFAULT;`)
		await sequelize.query(`ALTER TYPE "enum_users_role" RENAME TO "enum_users_role_old";`)
		await sequelize.query(`CREATE TYPE "enum_users_role" AS ENUM ('resident', 'staff');`)
		await sequelize.query(
			`ALTER TABLE "users" ALTER COLUMN "role" TYPE "enum_users_role" USING "role"::text::"enum_users_role";`,
		)
		await sequelize.query(`ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'resident';`)
		await sequelize.query(`DROP TYPE "enum_users_role_old";`)
	},
}
