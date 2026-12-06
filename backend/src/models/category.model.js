const { db, DataTypes } = require("../../db")

// The six categories the app shipped with. Staff can add more; these are reseeded by the tests.
const BUILTIN_CATEGORIES = [
	{ slug: "abandoned_property", label: "Abandoned property" },
	{ slug: "graffiti", label: "Graffiti" },
	{ slug: "other", label: "Other" },
	{ slug: "pothole", label: "Pothole" },
	{ slug: "streetlight", label: "Streetlight" },
	{ slug: "unsafe_intersection", label: "Unsafe intersection" },
]

const Category = db.define(
	"category",
	{
		slug: {
			type: DataTypes.STRING(40),
			primaryKey: true,
		},
		label: {
			type: DataTypes.STRING(40),
			allowNull: false,
			unique: true,
		},
	},
	{
		tableName: "categories",
		timestamps: true,
	},
)

module.exports = { Category, BUILTIN_CATEGORIES }
