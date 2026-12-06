const { db, DataTypes } = require("../../db");
const { User } = require("./user.model");
const { Category } = require("./category.model");
const { STATUSES } = require("../constants/issueOptions")

const Issue = db.define(
  "issue",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
	userId: {
		type: DataTypes.INTEGER,
		allowNull: false,
		references: {
		  model: "users", // table name
		  key: "id",
		},
		onUpdate: "CASCADE",
		onDelete: "CASCADE", // or SET NULL if you prefer
	  },
    title: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
	category: {
		// A slug from the categories table. Staff can add rows there; this column is no longer a fixed list.
		type: DataTypes.STRING(40),
		allowNull: false,
	  },
	  status: {
		type: DataTypes.ENUM(...STATUSES),
		allowNull: false,
		defaultValue: "open",
	  },
	votes: {
		type: DataTypes.INTEGER,
		allowNull: false,
		defaultValue: 0,
	},
    updatedAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
  },
  {
    timestamps: true,
  },
);

User.hasMany(Issue, { foreignKey: "userId" });
Issue.belongsTo(User, { foreignKey: "userId" });
Issue.belongsTo(Category, { foreignKey: "category", targetKey: "slug", as: "categoryInfo" });

module.exports = { Issue };
