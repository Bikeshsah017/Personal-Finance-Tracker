const multer = require("multer");
const path = require("node:path");
const { randomUUID } = require("node:crypto");

module.exports = multer({
  limits: { fileSize: 2 * 1024 * 1024 },
  storage: multer.diskStorage({
    destination: path.join(__dirname, "../uploads"),
    filename: (req, file, cb) => cb(null, randomUUID() + (file.mimetype === "image/png" ? ".png" : ".jpg"))
  }),
  fileFilter: (req, file, cb) => cb(null, ["image/jpeg", "image/png"].includes(file.mimetype))
});
