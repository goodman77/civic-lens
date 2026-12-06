const { db, DataTypes } = require("../../db")
const { Issue } = require("./issue.model")

// The photo of a report (at most one). The bytes are in the data column. See migrations/20261205120000-create-issue-photos.js
const IssuePhoto = db.define(
	"issuePhoto",
	{
		issueId: {
			type: DataTypes.INTEGER,
			primaryKey: true,
			allowNull: false,
		},
		mimeType: {
			type: DataTypes.STRING(30),
			allowNull: false,
		},
		data: {
			type: DataTypes.BLOB,
			allowNull: false,
		},
	},
	{
		tableName: "issue_photos",
		timestamps: true,
	},
)

Issue.hasOne(IssuePhoto, { foreignKey: "issueId" })
IssuePhoto.belongsTo(Issue, { foreignKey: "issueId" })

module.exports = { IssuePhoto }
