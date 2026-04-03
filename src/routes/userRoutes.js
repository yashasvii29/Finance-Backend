const express = require("express");
const router = express.Router();
const {
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
} = require("../controllers/userController");
const { authenticate, authorize } = require("../middleware/auth");
const { ROLES } = require("../models/User");
const {
  paginationValidation,
  mongoIdValidation,
} = require("../middleware/validators");

// All user routes require authentication + admin role
router.use(authenticate, authorize(ROLES.ADMIN));

router.get("/", paginationValidation, getAllUsers);
router.get("/:id", mongoIdValidation("id"), getUserById);
router.patch("/:id", mongoIdValidation("id"), updateUser);
router.delete("/:id", mongoIdValidation("id"), deleteUser);

module.exports = router;
