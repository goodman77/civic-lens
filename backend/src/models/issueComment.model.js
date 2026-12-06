const { db, DataTypes } = require("../../db")
const { User } = require("./user.model")
const { Issue } = require("./issue.model")

// A public note from staff on a report. See migrations/20261205110000-create-issue-comments.js
const IssueComment = db.define(
	"issueComment",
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
		body: {
			type: DataTypes.STRING(500),
			allowNull: false,
		},
	},
	{
		tableName: "issue_comments",
		timestamps: true,
	},
)

Issue.hasMany(IssueComment, { foreignKey: "issueId" })
IssueComment.belongsTo(Issue, { foreignKey: "issueId" })
IssueComment.belongsTo(User, { foreignKey: "userId", as: "author" })

module.exports = { IssueComment }
