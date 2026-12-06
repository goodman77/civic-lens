const { NAME_MAX, isNonEmptyName, isValidName, isValidEmail, isValidPassword } = require("../helpers/authValidation")
const { GRANTABLE_ROLES } = require("../constants/userRoles")

const EMAIL_MAX = 254 // the users table stores an email in 254 characters
const ROLE_MESSAGE = "Role must be resident or staff"

// POST /admin/users. The same rules as signing up, plus an optional role (resident or staff, never admin).
function validateCreateAccount(req, res, next) {
	const { first_name, last_name, email, password, role } = req.body ?? {}

	if (!isNonEmptyName(first_name) || !isNonEmptyName(last_name) || !email || !password) {
		return res.status(400).json({ message: "All fields are required" })
	}
	if (!isValidName(first_name) || !isValidName(last_name)) {
		return res.status(400).json({ message: "First or last name must only contain letters and spaces" })
	}
	if (first_name.trim().length > NAME_MAX || last_name.trim().length > NAME_MAX) {
		return res.status(400).json({ message: `First and last name must be ${NAME_MAX} characters or fewer` })
	}
	if (!isValidEmail(email) || email.trim().length > EMAIL_MAX) {
		return res.status(400).json({ message: "Invalid email" })
	}
	if (!isValidPassword(password)) {
		return res.status(400).json({
			message: "Password must be at least 8 characters and include uppercase, lowercase, number, and special character",
		})
	}
	if (role !== undefined && !GRANTABLE_ROLES.includes(role)) {
		return res.status(400).json({ message: ROLE_MESSAGE })
	}
	next()
}

// PATCH /admin/users/:id/role
function validateRoleChange(req, res, next) {
	const { role } = req.body ?? {}
	if (!GRANTABLE_ROLES.includes(role)) {
		return res.status(400).json({ message: ROLE_MESSAGE })
	}
	next()
}

module.exports = { validateCreateAccount, validateRoleChange }
