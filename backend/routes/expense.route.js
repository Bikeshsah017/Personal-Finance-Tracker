const router = require("express").Router();
const { protect } = require("../middleware/authMiddleware");
const { read, write } = require("../controllers/expense.controller");

router.use(protect);
router.get("/get", read);
router.get("/downloads", read);
router.post("/add", write);
router.put("/:id", write);
router.delete("/:id", write);
module.exports = router;
