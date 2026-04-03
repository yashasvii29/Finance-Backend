const mongoose = require("mongoose");

const TRANSACTION_TYPES = { INCOME: "income", EXPENSE: "expense" };

const CATEGORIES = [
  "salary", "freelance", "investment", "rental",
  "food", "transport", "utilities", "healthcare",
  "entertainment", "education", "shopping", "other",
];

const financialRecordSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      maxlength: [100, "Title cannot exceed 100 characters"],
    },
    amount: {
      type: Number,
      required: [true, "Amount is required"],
      min: [0.01, "Amount must be greater than 0"],
    },
    type: {
      type: String,
      required: [true, "Transaction type is required"],
      enum: {
        values: Object.values(TRANSACTION_TYPES),
        message: "Type must be income or expense",
      },
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      enum: { values: CATEGORIES, message: "Invalid category" },
    },
    date: {
      type: Date,
      required: [true, "Date is required"],
      default: Date.now,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, "Notes cannot exceed 500 characters"],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    isDeleted: {
      type: Boolean,
      default: false,
      select: false,
    },
    deletedAt: {
      type: Date,
      select: false,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
  }
);

// Indexes for fast querying
financialRecordSchema.index({ type: 1, date: -1 });
financialRecordSchema.index({ category: 1 });
financialRecordSchema.index({ createdBy: 1, date: -1 });
financialRecordSchema.index({ title: "text", notes: "text" });

// Auto-exclude soft-deleted records
financialRecordSchema.pre(/^find/, function (next) {
  if (!this.getOptions().includeDeleted) {
    this.where({ isDeleted: { $ne: true } });
  }
  next();
});

const FinancialRecord = mongoose.model("FinancialRecord", financialRecordSchema);

module.exports = { FinancialRecord, TRANSACTION_TYPES, CATEGORIES };
