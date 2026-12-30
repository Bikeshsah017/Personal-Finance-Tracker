const { randomUUID } = require("node:crypto");
const jwt = require("jsonwebtoken");
const User = require("../model/user.model");
const errorHandler = require("../utils/errorHandler");
const seedDemo = require("../../database/seed");

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const week = 7 * 86400000;

function profile(user) {
  return { _id: user.id, fullName: user.fullName, email: user.demo ? "" : user.email,
    profileImageUrl: user.profileImageUrl, demo: !!user.demo };
}

function signIn(req, res, user) {
  const token = jwt.sign({ id: user.id }, process.env.JWT_TOKEN, { expiresIn: "7d" });
  res.cookie("finora", token, { httpOnly: true, sameSite: "strict", secure: req.secure, maxAge: week });
  res.json(profile(user));
}

exports.registerUser = async (req, res, next) => {
  const { fullName, email, password, profileImageUrl } = req.body;
  if (typeof fullName !== "string" || !fullName.trim() || fullName.length > 80)
    return next(errorHandler(400, "Enter your full name."));
  if (typeof email !== "string" || email.length > 254 || !emailPattern.test(email.trim()))
    return next(errorHandler(400, "Invalid email format."));
  if (typeof password !== "string" || password.length < 6 || Buffer.byteLength(password) > 72)
    return next(errorHandler(400, "Password must be at least 6 characters and at most 72 bytes."));
  try {
    const user = await User.create({ fullName: fullName.trim(), email: email.trim().toLowerCase(),
      password, profileImageUrl: typeof profileImageUrl === "string" && /^\/uploads\/[\w.-]+$/.test(profileImageUrl) ? profileImageUrl : null });
    signIn(req, res, user);
  } catch (err) {
    next(err);
  }
};

exports.loginUser = async (req, res, next) => {
  const { email, password } = req.body;
  try {
    const user = typeof email === "string" && await User.findOne({ email: email.trim().toLowerCase() });
    if (!user || user.demo || typeof password !== "string" || !await user.comparePassword(password))
      return next(errorHandler(401, "Incorrect email or password."));
    signIn(req, res, user);
  } catch (err) {
    next(err);
  }
};

exports.demo = async (req, res, next) => {
  try {
    const user = await User.create({ fullName: "Alex Morgan", demo: true,
      email: randomUUID() + "@example.invalid", password: randomUUID(), expiresAt: new Date(Date.now() + week) });
    await seedDemo(user);
    signIn(req, res, user);
  } catch (err) {
    next(err);
  }
};

exports.getUserInfo = (req, res) => res.json(profile(req.user));
