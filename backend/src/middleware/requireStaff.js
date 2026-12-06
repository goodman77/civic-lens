const { ADMIN, isStaffRole } = require("../constants/userRoles")

// Use after validateSession. Lets staff and admins through and refuses everyone else.
// The role comes from the database (validateSession loads the user), never from anything the client sends.
function requireStaff(req, res, next) {
	if (!isStaffRole(req.user.role)) {
		return res.status(403).json({ message: "Only staff can do this" })
	}
	next()
}

// Use after validateSession. Only admins: creating accounts and changing roles.
function requireAdmin(req, res, next) {
	if (req.user.role !== ADMIN) {
		return res.status(403).json({ message: "Only an admin can do this" })
	}
	next()
}

module.exports = { requireStaff, requireAdmin }
