const jwt = require("jsonwebtoken")
const { User } = require("../models/user.model")
const JWT_KEY = process.env.JWT_KEY

function validateSession(req, res, next) {
	if (req.method === "OPTIONS") {
		return next()
	}

	// ? check if token exists
	// ? token passed in headers, may have Bearer prefix
	if (!req.headers.authorization) {
		return res.status(403).json({
			message: "Forbidden"
		})
	}

	// ? handle the auth header as Bearer or naked token
	let authToken = req.headers.authorization.includes("Bearer")
		? req.headers.authorization.split(" ")[1]
		: req.headers.authorization

	// ? jwt verifies if token generated using our key
	jwt.verify(authToken, JWT_KEY, async (err, payload) => {
		if (err) {
			return res.status(403).json({
				message: "Forbidden"
			})
		}

		try {
			// ? Comes from database, so it's safe to attach to the request
			const user = await User.findByPk(payload.id)

			// ? the user may have been deleted after the token was issued
			if (!user) {
				return res.status(403).json({
					message: "Forbidden"
				})
			}

			req.user = user
			next()
		} catch (error) {
			next(error)
		}
	})
}

module.exports = validateSession
