const { NAME_MAX, isNonEmptyName, isValidName, isValidEmail, isValidPassword } = require("../helpers/authValidation")

function validateRegister(req, res, next) {
		let { first_name, last_name, email, password } = req.body;

        if (!isNonEmptyName(first_name) || !isNonEmptyName(last_name) || !email || !password) {
            return res.status(400).json({ message: "All fields are required" })
        }
        if (!isValidName(first_name) || !isValidName(last_name)) {
            return res.status(400).json({ message: "First or last name must only contain letters and spaces" })
        }
        if (!isValidEmail(email)) {
            return res.status(400).json({ message: "Invalid email" })
        }
        if (!isValidPassword(password)) {
            return res.status(400).json({
                message: "Password must be at least 8 characters and include uppercase, lowercase, number, and special character",
            })
        }

	next()
}

function validateLogin(req, res, next) {
	let { email, password } = req.body;
	if (!email || !password) {
		return res.status(400).json({ message: "All fields are required" })
	}
    if (!isValidEmail(email)) {
        return res.status(400).json({ message: "Invalid email" })
    }
	next()
}

function validateResetPassword(req, res, next) {
	let { currentPassword, newPassword } = req.body;
	if (!currentPassword || !newPassword) {
		return res.status(400).json({ message: "All fields are required" })
	}
    if (!isValidPassword(newPassword)) {
        return res.status(400).json({ message: "Invalid new password" })
    }

	next()
}       

// PATCH /auth/me changes the name and nothing else. Any other field in the body is ignored.
function validateUpdateProfile(req, res, next) {
	const { first_name, last_name } = req.body ?? {}
	if (!isNonEmptyName(first_name) || !isNonEmptyName(last_name)) {
		return res.status(400).json({ message: "First name and last name are required" })
	}
	if (!isValidName(first_name) || !isValidName(last_name)) {
		return res.status(400).json({ message: "First or last name must only contain letters and spaces" })
	}
	if (first_name.trim().length > NAME_MAX || last_name.trim().length > NAME_MAX) {
		return res.status(400).json({ message: `First and last name must be ${NAME_MAX} characters or fewer` })
	}
	next()
}

module.exports = { validateRegister, validateLogin, validateResetPassword, validateUpdateProfile }