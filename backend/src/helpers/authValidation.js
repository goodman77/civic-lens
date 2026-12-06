function isNonEmptyName(name) {
	return typeof name === "string" && name.trim().length > 0
}
function isValidName(name) {
	return typeof name === "string" && /^[a-zA-Z\s]+$/.test(name.trim())
}
function isValidEmail(email) {
	return typeof email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
}
function isValidPassword(password) {
	if (typeof password !== "string" || password.length < 8) return false
	return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/.test(password)
}
// The users table stores each name in 100 characters
const NAME_MAX = 100

module.exports = {
	NAME_MAX,
	isNonEmptyName,
	isValidName,
	isValidEmail,
	isValidPassword,
}