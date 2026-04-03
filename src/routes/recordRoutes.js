const express = require("express");
const router = express.Router();
const {
  getAllRecords,
  getRecordById,
  createRecord,
  updateRecord,
  deleteRecord,
} = require("../controllers/recordController");
const { authenticate, authorize } = require("../middleware/auth");
const { ROLES } = require("../models/User");
const {
  recordValidation,
  updateRecordValidation,
  paginationValidation,
  mongoIdValidation,
} = require("../middleware/validators");

// All record routes require authentication
router.use(authenticate);

// Viewers, Analysts, and Admins can read
router.get(
  "/",
  authorize(ROLES.VIEWER, ROLES.ANALYST, ROLES.ADMIN),
  paginationValidation,
  getAllRecords
);
router.get(
  "/:id",
  authorize(ROLES.VIEWER, ROLES.ANALYST, ROLES.ADMIN),
  mongoIdValidation("id"),
  getRecordById
);

// Only Admins can create, update, delete
router.post(
  "/",
  authorize(ROLES.ADMIN),
  recordValidation,
  createRecord
);
router.patch(
  "/:id",
  authorize(ROLES.ADMIN),
  mongoIdValidation("id"),
  updateRecordValidation,
  updateRecord
);
router.delete(
  "/:id",
  authorize(ROLES.ADMIN),
  mongoIdValidation("id"),
  deleteRecord
);

module.exports = router;
