const jwt = require("jsonwebtoken");
const User = require("../model/user.model");

exports.protect = async (req, res, next) => {
  const token = req.get("authorization")?.split(" ")[1] ||
    req.headers.cookie?.match(/(?:^|;\s*)finora=([^;]+)/)?.[1];
  let claims;
  try {
    claims = jwt.verify(token, process.env.JWT_TOKEN);
  } catch {
    return res.status(401).json({ message: "Please sign in again." });
  }
  try {
    req.user = await User.findById(claims.id).select("-password");
    if (!req.user) return res.status(401).json({ message: "Account not found." });
    req.expires = claims.exp * 1000;
    next();
  } catch (err) {
    next(err);
  }
};
