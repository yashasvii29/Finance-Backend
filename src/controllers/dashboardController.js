const { FinancialRecord } = require("../models/FinancialRecord");
const { sendSuccess, sendError } = require("../utils/response");

// Helper to build date range filter
const getDateRange = (period) => {
  const now = new Date();
  const start = new Date();

  switch (period) {
    case "week":
      start.setDate(now.getDate() - 7);
      break;
    case "month":
      start.setMonth(now.getMonth() - 1);
      break;
    case "quarter":
      start.setMonth(now.getMonth() - 3);
      break;
    case "year":
      start.setFullYear(now.getFullYear() - 1);
      break;
    default:
      start.setMonth(now.getMonth() - 1); // default: last month
  }

  return { $gte: start, $lte: now };
};

const getSummary = async (req, res) => {
  try {
    const { period = "month", startDate, endDate } = req.query;
    const dateFilter = startDate && endDate
      ? { $gte: new Date(startDate), $lte: new Date(endDate) }
      : getDateRange(period);

    const [summary] = await FinancialRecord.aggregate([
      { $match: { date: dateFilter, isDeleted: { $ne: true } } },
      {
        $group: {
          _id: null,
          totalIncome: {
            $sum: { $cond: [{ $eq: ["$type", "income"] }, "$amount", 0] },
          },
          totalExpenses: {
            $sum: { $cond: [{ $eq: ["$type", "expense"] }, "$amount", 0] },
          },
          totalRecords: { $sum: 1 },
          avgTransactionAmount: { $avg: "$amount" },
        },
      },
      {
        $addFields: {
          netBalance: { $subtract: ["$totalIncome", "$totalExpenses"] },
        },
      },
    ]);

    const result = summary || {
      totalIncome: 0,
      totalExpenses: 0,
      netBalance: 0,
      totalRecords: 0,
      avgTransactionAmount: 0,
    };

    return sendSuccess(res, { data: { summary: result } });
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

const getCategoryBreakdown = async (req, res) => {
  try {
    const { period = "month", type } = req.query;
    const matchStage = {
      date: getDateRange(period),
      isDeleted: { $ne: true },
    };
    if (type) matchStage.type = type;

    const breakdown = await FinancialRecord.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: "$category",
          total: { $sum: "$amount" },
          count: { $sum: 1 },
          type: { $first: "$type" },
        },
      },
      { $sort: { total: -1 } },
      {
        $project: {
          category: "$_id",
          total: { $round: ["$total", 2] },
          count: 1,
          _id: 0,
        },
      },
    ]);

    return sendSuccess(res, { data: { breakdown } });
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

const getMonthlyTrends = async (req, res) => {
  try {
    const months = parseInt(req.query.months) || 6;
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - months);

    const trends = await FinancialRecord.aggregate([
      {
        $match: {
          date: { $gte: startDate },
          isDeleted: { $ne: true },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: "$date" },
            month: { $month: "$date" },
            type: "$type",
          },
          total: { $sum: "$amount" },
          count: { $sum: 1 },
        },
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } },
      {
        $group: {
          _id: { year: "$_id.year", month: "$_id.month" },
          entries: {
            $push: {
              type: "$_id.type",
              total: { $round: ["$total", 2] },
              count: "$count",
            },
          },
        },
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } },
      {
        $project: {
          _id: 0,
          year: "$_id.year",
          month: "$_id.month",
          entries: 1,
        },
      },
    ]);

    return sendSuccess(res, { data: { trends } });
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

const getRecentActivity = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;

    const records = await FinancialRecord.find()
      .populate("createdBy", "name")
      .sort({ createdAt: -1 })
      .limit(limit);

    return sendSuccess(res, { data: { records } });
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

const getWeeklyTrends = async (req, res) => {
  try {
    const weeks = parseInt(req.query.weeks) || 4;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - weeks * 7);

    const trends = await FinancialRecord.aggregate([
      {
        $match: {
          date: { $gte: startDate },
          isDeleted: { $ne: true },
        },
      },
      {
        $group: {
          _id: {
            week: { $week: "$date" },
            year: { $year: "$date" },
            type: "$type",
          },
          total: { $sum: "$amount" },
          count: { $sum: 1 },
        },
      },
      { $sort: { "_id.year": 1, "_id.week": 1 } },
    ]);

    return sendSuccess(res, { data: { trends } });
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

module.exports = {
  getSummary,
  getCategoryBreakdown,
  getMonthlyTrends,
  getRecentActivity,
  getWeeklyTrends,
};
