const bcrypt = require("bcrypt")
const { User } = require("../models/user.model")
const { Issue } = require("../models/issue.model")
const { RESIDENT, ADMIN } = require("../constants/userRoles")

// The same shape as a row on the staff Users page (GET /staff/users). The password is never sent.
const toAccountJson = (user, reportCount) => ({
	id: user.id,
	first_name: user.first_name,
	last_name: user.last_name,
	email: user.email,
	role: user.role,
	createdAt: user.createdAt,
	reportCount,
})

const EMAIL_TAKEN = "An account with that email already exists"

// POST /admin/users (admin only, enforced by requireAdmin on the route)
// Creates an account with a temporary password the admin chose. The person can change it in Settings.
// The role is resident (the default) or staff. An admin can never be created here.
async function createAccount(req, res) {
	const first_name = req.body.first_name.trim()
	const last_name = req.body.last_name.trim()
	const email = req.body.email.trim()
	const role = req.body.role ?? RESIDENT

	if (await User.findOne({ where: { email } })) {
		return res.status(409).json({ message: EMAIL_TAKEN })
	}

	try {
		const salt = Number(process.env.SALT) || 10
		const created = await User.create({
			first_name,
			last_name,
			email,
			password: await bcrypt.hash(req.body.password, salt),
			role,
		})
		res.status(201).json({ message: "Account created", user: toAccountJson(created, 0) })
	} catch (err) {
		// The database allows one account per email, so two admins creating the same one at once land here
		if (err.name === "SequelizeUniqueConstraintError") {
			return res.status(409).json({ message: EMAIL_TAKEN })
		}
		throw err
	}
}

// PATCH /admin/users/:id/role (admin only, enforced by requireAdmin on the route)
// Moves an account between resident and staff. It takes effect on the person's next request,
// because every request reads the role from the database.
async function changeRole(req, res) {
	const target = await User.findByPk(req.params.id)
	if (!target) {
		return res.status(404).json({ message: "User not found" })
	}
	if (target.id === req.user.id) {
		return res.status(403).json({ message: "You can't change your own role" })
	}
	if (target.role === ADMIN) {
		return res.status(403).json({ message: "An admin's role can't be changed here" })
	}

	const { role } = req.body
	if (target.role !== role) {
		await target.update({ role })
	}

	const reportCount = await Issue.count({ where: { userId: target.id } })
	res.status(200).json({
		message: `${target.first_name} ${target.last_name} is now ${role}`,
		user: toAccountJson(target, reportCount),
	})
}

module.exports = { createAccount, changeRole }
