const { db, DataTypes } = require("../../db")
const { User } = require("./user.model")
const { Issue } = require("./issue.model")

// One row means "this user voted for this issue". The table has a unique (userId, issueId) pair (see the migration).
const IssueVote = db.define(
	"issueVote",
	{
		id: {
			type: DataTypes.INTEGER,
			primaryKey: true,
			autoIncrement: true,
		},
		userId: {
			type: DataTypes.INTEGER,
			allowNull: false,
			references: { model: "users", key: "id" },
			onUpdate: "CASCADE",
			onDelete: "CASCADE",
		},
		issueId: {
			type: DataTypes.INTEGER,
			allowNull: false,
			references: { model: "issues", key: "id" },
			onUpdate: "CASCADE",
			onDelete: "CASCADE",
		},
	},
	{
		tableName: "issue_votes",
		timestamps: true,
	},
)

Issue.hasMany(IssueVote, { foreignKey: "issueId" })
IssueVote.belongsTo(Issue, { foreignKey: "issueId" })
User.hasMany(IssueVote, { foreignKey: "userId" })
IssueVote.belongsTo(User, { foreignKey: "userId" })

module.exports = { IssueVote }
