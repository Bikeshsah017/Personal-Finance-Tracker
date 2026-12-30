const express = require("express");
const { protect } = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");
const auth = require("../controllers/auth.controller");
const router = express.Router();

router.post("/register", auth.registerUser);
router.post("/login", auth.loginUser);
router.post("/demo", auth.demo);
router.post("/logout", (req, res) => res.clearCookie("finora").sendStatus(204));
router.get("/getUser", protect, auth.getUserInfo);
router.post("/upload-image", upload.single("image"), (req, res) => {
  if (!req.file) return res.status(400).json({ message: "Choose a JPEG or PNG image." });
  res.json({ imageUrl: "/uploads/" + req.file.filename });
});
module.exports = router;
