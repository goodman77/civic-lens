const { db, DataTypes } = require("../../db")
const { ROLES, RESIDENT } = require("../constants/userRoles")

const User = db.define(
	"user",
	{
		id: {
			type: DataTypes.INTEGER,
			primaryKey: true,
			autoIncrement: true,
		},
		first_name: {
			type: DataTypes.STRING(100),
			allowNull: false,
		},
		last_name: {
			type: DataTypes.STRING(100),
			allowNull: false,
		},
		email: {
			type: DataTypes.STRING(254),
			allowNull: false,
			unique: true,
			validate: {
				isEmail: true,
			},
		},
		password: {
			type: DataTypes.STRING,
			allowNull: false,
		},
		role: {
			type: DataTypes.ENUM(...ROLES),
			allowNull: false,
			defaultValue: RESIDENT,
		},
	},
	{
		timestamps: true,
	}
)

module.exports = { User }
