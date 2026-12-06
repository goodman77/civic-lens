// import your user model
const { User } = require("../models/user.model");
// import bcrypt
const bcrypt = require("bcrypt");
// ? salt - random value added to our hash
const SALT = Number(process.env.SALT);
// import jsonwebtoken
const jwt = require("jsonwebtoken");
// import our secret key
const JWT_KEY = process.env.JWT_KEY;


let register = async (req, res) => {
	let { first_name, last_name, email, password } = req.body;

	// ceck if we have a user with that email 
	let foundUser = await User.findOne({ where: { email } });

	if (foundUser) {
		res.status(403).json({
			message: "User already exists",
		});

		return; 
	}

	// call create on your User schema and pass the data
	let newUser = await User.create({
		first_name: first_name,
		last_name: last_name,
		email: email,
		// ? generate hash of the password
		password: bcrypt.hashSync(password, SALT),
	});

	// ? Generate a token
	const token = jwt.sign(
		// payload (user id information)
		{ id: newUser.dataValues.id },
		JWT_KEY,
		// options (expiration)
		{ expiresIn: "24h" }
	);

	res.status(201).json({
		message: `User created`,
		user: {   
			id: newUser.dataValues.id,
			first_name: newUser.dataValues.first_name,
			last_name: newUser.dataValues.last_name,
			email: newUser.dataValues.email,
			role: newUser.dataValues.role,
			createdAt: newUser.dataValues.createdAt,
			updatedAt: newUser.dataValues.updatedAt,
		},
		token,
	});
};

let login = async (req, res) => {
	const { email, password } = req.body;

	// findOne accepts query object where we match email from db to email from req
	// let foundUser = await User.findOne({ where: { email: req.body.email }})

	let foundUser = await User.findOne({ where: { email } });

	if (!foundUser) {
		res.status(403).json({
			message: "Invalid username or password",
		});

		return;
	}

	// example of object destructuring and giving it an alias
	let { dataValues: user } = foundUser;

	// ? compare database password (hash) with that of the user (pwd)
	let verifyPwd = await bcrypt.compare(password, user.password);

	if (!verifyPwd) {
		res.status(403).json({
			message: "Invalid username or password",
		});

		return;
	}

	const token = jwt.sign(
		// payload (user id information)
		{ id: user.id },
		JWT_KEY,
		// options (expiration)
		{ expiresIn: "24h" }
	);

	res.status(200).json({
		message: `${user.email} logged in`,
		token
	});
};

let resetPassword = async (req, res) => {
	const { currentPassword, newPassword } = req.body;

	let validPassword = await bcrypt.compare(currentPassword, req.user.password)

	if (!validPassword) {
		return res.status(403).json({
			message: "Incorrect current password"
		})
	}

	req.user.password = bcrypt.hashSync(newPassword, SALT);

	await req.user.save();

	res.status(200).json({
		message: "Password Updated",
	});
};

// The profile fields that are safe to send to the browser (never the password hash)
const profileJson = (user) => ({
	id: user.id,
	first_name: user.first_name,
	last_name: user.last_name,
	email: user.email,
	role: user.role,
	createdAt: user.createdAt,
	updatedAt: user.updatedAt,
});

// Returns the signed-in user's own profile.
// validateSession has already loaded the user from the token, so no extra query is needed.
let getMe = (req, res) => {
	res.status(200).json({
		message: "User fetched successfully",
		user: profileJson(req.user),
	});
};

// "  Ada   Lovelace " -> "Ada Lovelace"
const tidyName = (name) => name.trim().replace(/\s+/g, " ");

// Changes the signed-in user's first and last name. Email, role and password cannot be changed here.
// Names shown on reports come from the user row, so older reports show the new name too.
let updateProfile = async (req, res) => {
	req.user.first_name = tidyName(req.body.first_name);
	req.user.last_name = tidyName(req.body.last_name);
	await req.user.save();

	res.status(200).json({
		message: "Profile updated",
		user: profileJson(req.user),
	});
};

module.exports = { register, login, resetPassword, getMe, updateProfile };