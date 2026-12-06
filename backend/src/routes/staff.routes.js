const router = require("express").Router()
const { getStaffSummary, listUsers } = require("../controllers/staff.controller")
const { requireStaff } = require("../middleware/requireStaff")

// Staff only: counts and recent reports for the staff overview
router.get("/summary", requireStaff, getStaffSummary);
// Staff only: every account, with its role and report count (read-only)
router.get("/users", requireStaff, listUsers);

module.exports = router
