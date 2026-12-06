const { db, DataTypes } = require("../../db")
const { User } = require("./user.model")
const { Issue } = require("./issue.model")

// A real change of a report's status, shown as the report's history. See migrations/20261205100000-create-status-events.js
const StatusEvent = db.define(
	"statusEvent",
	{
		id: {
			type: DataTypes.INTEGER,
			primaryKey: true,
			autoIncrement: true,
		},
		issueId: {
			type: DataTypes.INTEGER,
			allowNull: false,
		},
		fromStatus: {
			type: DataTypes.STRING(20),
			allowNull: false,
		},
		toStatus: {
			type: DataTypes.STRING(20),
			allowNull: false,
		},
		changedById: {
			type: DataTypes.INTEGER,
			allowNull: true,
		},
		// "staff" for a direct change, "request" when staff approved a resident's request
		via: {
			type: DataTypes.STRING(20),
			allowNull: false,
		},
	},
	{
		tableName: "status_events",
		timestamps: true,
	},
)

Issue.hasMany(StatusEvent, { foreignKey: "issueId" })
StatusEvent.belongsTo(Issue, { foreignKey: "issueId" })
StatusEvent.belongsTo(User, { foreignKey: "changedById", as: "changedBy" })

module.exports = { StatusEvent }
