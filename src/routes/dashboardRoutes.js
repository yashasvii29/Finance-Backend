const express = require("express");
const router = express.Router();
const {
  getSummary,
  getCategoryBreakdown,
  getMonthlyTrends,
  getRecentActivity,
  getWeeklyTrends,
} = require("../controllers/dashboardController");
const { authenticate, authorize } = require("../middleware/auth");
const { ROLES } = require("../models/User");

// All dashboard routes: authenticated users with any role
const allRoles = [ROLES.VIEWER, ROLES.ANALYST, ROLES.ADMIN];

router.use(authenticate, authorize(...allRoles));

router.get("/summary", getSummary);
router.get("/categories", getCategoryBreakdown);
router.get("/trends/monthly", getMonthlyTrends);
router.get("/trends/weekly", getWeeklyTrends);
router.get("/recent", getRecentActivity);

module.exports = router;
