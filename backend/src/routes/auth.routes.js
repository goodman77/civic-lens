const router = require("express").Router()
const { register, login, resetPassword, getMe, updateProfile } = require("../controllers/auth.controller")
const validateSession = require("../middleware/validateSession")
const {
	validateRegister,
	validateLogin,
	validateResetPassword,
	validateUpdateProfile,
} = require("../middleware/authValidator")

router.post("/register", validateRegister, register)
router.post("/login", validateLogin, login)
router.get("/me", validateSession, getMe)
router.patch("/me", validateSession, validateUpdateProfile, updateProfile)
router.put("/resetpassword", validateSession, validateResetPassword, resetPassword)

module.exports = router
