const { Op, fn, col, where } = require("sequelize")
const { Category } = require("../models/category.model")
const { parseCategoryLabel } = require("../helpers/categoryValidation")

function toCategoryJson(category) {
	return { slug: category.slug, label: category.label }
}

// Anyone can read the list. The report form, the filters, and the homepage all use it.
async function getCategories(req, res) {
	const categories = await Category.findAll({ order: [["label", "ASC"]] })
	res.status(200).json({
		message: "Categories fetched successfully",
		categories: categories.map(toCategoryJson),
	})
}

// Staff only (requireStaff on the route). Adds a name to the list. It cannot be renamed or removed afterwards,
// because reports keep the slug forever. "Other" is already in the list.
async function createCategory(req, res) {
	const { label, slug, error } = parseCategoryLabel(req.body && req.body.label)
	if (error) return res.status(400).json({ message: error })

	const existing = await Category.findOne({
		where: {
			[Op.or]: [{ slug }, where(fn("lower", col("label")), label.toLowerCase())],
		},
	})
	if (existing) {
		return res.status(409).json({ message: "That category already exists" })
	}

	const category = await Category.create({ slug, label })
	res.status(201).json({
		message: "Category added",
		category: toCategoryJson(category),
	})
}

module.exports = { getCategories, createCategory }
