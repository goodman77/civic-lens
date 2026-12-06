const router = require("express").Router()
const { getCategories, createCategory } = require("../controllers/category.controller")
const validateSession = require("../middleware/validateSession")
const { requireStaff } = require("../middleware/requireStaff")

// Public: the homepage shows these before anyone has signed in
router.get("/", getCategories)

// Only staff can add a category. Residents pick from the list; they cannot extend it.
router.post("/", validateSession, requireStaff, createCategory)

module.exports = router
