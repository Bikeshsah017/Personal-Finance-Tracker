const router = require("express").Router();
const { protect } = require("../middleware/authMiddleware");
const { getdashboardData } = require("../controllers/dashboard.controller");
const { subscribe } = require("../live");

router.get("/", protect, getdashboardData);
router.get("/events", protect, subscribe);
module.exports = router;
