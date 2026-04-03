const { FinancialRecord } = require("../models/FinancialRecord");
const { sendSuccess, sendError, getPaginationMeta } = require("../utils/response");

const buildFilter = (query) => {
  const filter = {};

  if (query.type) filter.type = query.type;
  if (query.category) filter.category = query.category;

  if (query.startDate || query.endDate) {
    filter.date = {};
    if (query.startDate) filter.date.$gte = new Date(query.startDate);
    if (query.endDate) filter.date.$lte = new Date(query.endDate);
  }

  if (query.minAmount || query.maxAmount) {
    filter.amount = {};
    if (query.minAmount) filter.amount.$gte = parseFloat(query.minAmount);
    if (query.maxAmount) filter.amount.$lte = parseFloat(query.maxAmount);
  }

  if (query.search) {
    filter.$text = { $search: query.search };
  }

  return filter;
};

const getAllRecords = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    const sortField = req.query.sortBy || "date";
    const sortOrder = req.query.order === "asc" ? 1 : -1;

    const filter = buildFilter(req.query);

    const [records, total] = await Promise.all([
      FinancialRecord.find(filter)
        .populate("createdBy", "name email")
        .sort({ [sortField]: sortOrder })
        .skip(skip)
        .limit(limit),
      FinancialRecord.countDocuments(filter),
    ]);

    return sendSuccess(res, {
      data: { records },
      pagination: getPaginationMeta(total, page, limit),
    });
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

const getRecordById = async (req, res) => {
  try {
    const record = await FinancialRecord.findById(req.params.id).populate(
      "createdBy",
      "name email"
    );
    if (!record) return sendError(res, "Record not found", 404);
    return sendSuccess(res, { data: { record } });
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

const createRecord = async (req, res) => {
  try {
    const record = await FinancialRecord.create({
      ...req.body,
      createdBy: req.user._id,
    });

    await record.populate("createdBy", "name email");
    return sendSuccess(res, { data: { record } }, "Record created", 201);
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

const updateRecord = async (req, res) => {
  try {
    const record = await FinancialRecord.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    ).populate("createdBy", "name email");

    if (!record) return sendError(res, "Record not found", 404);
    return sendSuccess(res, { data: { record } }, "Record updated");
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

const deleteRecord = async (req, res) => {
  try {
    const record = await FinancialRecord.findById(req.params.id);
    if (!record) return sendError(res, "Record not found", 404);

    // Soft delete
    await FinancialRecord.findByIdAndUpdate(req.params.id, {
      isDeleted: true,
      deletedAt: new Date(),
    });

    return sendSuccess(res, {}, "Record deleted");
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

module.exports = {
  getAllRecords,
  getRecordById,
  createRecord,
  updateRecord,
  deleteRecord,
};
