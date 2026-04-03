const { body, query, param, validationResult } = require("express-validator");
const { CATEGORIES } = require("../models/FinancialRecord");
const { ROLES } = require("../models/User");
const { sendError } = require("../utils/response");

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formatted = errors.array().map((e) => ({
      field: e.path,
      message: e.msg,
    }));
    return sendError(res, "Validation failed", 422, formatted);
  }
  next();
};

const registerValidation = [
  body("name").trim().notEmpty().withMessage("Name is required")
    .isLength({ min: 2, max: 50 }).withMessage("Name must be 2-50 characters"),
  body("email").trim().isEmail().withMessage("Valid email is required").normalizeEmail(),
  body("password").isLength({ min: 6 }).withMessage("Password must be at least 6 characters"),
  body("role").optional().isIn(Object.values(ROLES)).withMessage("Invalid role"),
  handleValidationErrors,
];

const loginValidation = [
  body("email").trim().isEmail().withMessage("Valid email is required").normalizeEmail(),
  body("password").notEmpty().withMessage("Password is required"),
  handleValidationErrors,
];

const recordValidation = [
  body("title").trim().notEmpty().withMessage("Title is required")
    .isLength({ max: 100 }).withMessage("Title max 100 characters"),
  body("amount").isFloat({ min: 0.01 }).withMessage("Amount must be a positive number"),
  body("type").isIn(["income", "expense"]).withMessage("Type must be income or expense"),
  body("category").isIn(CATEGORIES).withMessage(`Category must be one of: ${CATEGORIES.join(", ")}`),
  body("date").optional().isISO8601().withMessage("Date must be a valid ISO 8601 date"),
  body("notes").optional().trim().isLength({ max: 500 }).withMessage("Notes max 500 characters"),
  handleValidationErrors,
];

const updateRecordValidation = [
  body("title").optional().trim().notEmpty().withMessage("Title cannot be empty")
    .isLength({ max: 100 }).withMessage("Title max 100 characters"),
  body("amount").optional().isFloat({ min: 0.01 }).withMessage("Amount must be a positive number"),
  body("type").optional().isIn(["income", "expense"]).withMessage("Type must be income or expense"),
  body("category").optional().isIn(CATEGORIES).withMessage("Invalid category"),
  body("date").optional().isISO8601().withMessage("Date must be a valid ISO 8601 date"),
  body("notes").optional().trim().isLength({ max: 500 }).withMessage("Notes max 500 characters"),
  handleValidationErrors,
];

const paginationValidation = [
  query("page").optional().isInt({ min: 1 }).withMessage("Page must be a positive integer"),
  query("limit").optional().isInt({ min: 1, max: 100 }).withMessage("Limit must be 1-100"),
  handleValidationErrors,
];

const mongoIdValidation = (field = "id") => [
  param(field).isMongoId().withMessage("Invalid ID format"),
  handleValidationErrors,
];

module.exports = {
  registerValidation,
  loginValidation,
  recordValidation,
  updateRecordValidation,
  paginationValidation,
  mongoIdValidation,
};
