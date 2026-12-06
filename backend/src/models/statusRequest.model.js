const { db, DataTypes } = require("../../db")
const { User } = require("./user.model")
const { Issue } = require("./issue.model")

// A resident's request for a report's status to change. Staff decide it. See migrations/20261202100000-create-status-requests.js.
const REQUEST_STATES = ["pending", "approved", "declined", "withdrawn"]

const StatusRequest = db.define(
	"statusRequest",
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
		userId: {
			type: DataTypes.INTEGER,
			allowNull: false,
		},
		requestedStatus: {
			type: DataTypes.STRING(20),
			allowNull: false,
		},
		note: {
			type: DataTypes.STRING(500),
			allowNull: false,
		},
		state: {
			type: DataTypes.STRING(10),
			allowNull: false,
			defaultValue: "pending",
		},
		decisionNote: {
			type: DataTypes.STRING(500),
			allowNull: true,
		},
		decidedById: {
			type: DataTypes.INTEGER,
			allowNull: true,
		},
		decidedAt: {
			type: DataTypes.DATE,
			allowNull: true,
		},
	},
	{
		tableName: "status_requests",
		timestamps: true,
	},
)

Issue.hasMany(StatusRequest, { foreignKey: "issueId" })
StatusRequest.belongsTo(Issue, { foreignKey: "issueId" })
StatusRequest.belongsTo(User, { foreignKey: "userId", as: "requester" })

module.exports = { StatusRequest, REQUEST_STATES }
