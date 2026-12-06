const router = require("express").Router()
const { listPendingStatusRequests, decideStatusRequest } = require("../controllers/statusRequest.controller")
const { validateId } = require("../middleware/issueValidator")
const { requireStaff } = require("../middleware/requireStaff")

// Mounted at /status-requests after validateSession. Everything here is for staff.
router.get("/", requireStaff, listPendingStatusRequests)

router.patch("/:id", validateId, requireStaff, decideStatusRequest)

module.exports = router
