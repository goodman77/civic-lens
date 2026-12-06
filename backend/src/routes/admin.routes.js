const router = require("express").Router()
const { createAccount, changeRole } = require("../controllers/admin.controller")
const { requireAdmin } = require("../middleware/requireStaff")
const { validateCreateAccount, validateRoleChange } = require("../middleware/adminValidator")
const { validateId } = require("../middleware/issueValidator")

// Admin only: create an account (resident or staff) with a temporary password
router.post("/users", requireAdmin, validateCreateAccount, createAccount)
// Admin only: move an account between resident and staff
router.patch("/users/:id/role", validateId, requireAdmin, validateRoleChange, changeRole)

module.exports = router
