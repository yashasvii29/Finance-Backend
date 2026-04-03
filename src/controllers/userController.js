const { User, ROLES } = require("../models/User");
const { sendSuccess, sendError, getPaginationMeta } = require("../utils/response");

const getAllUsers = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.role) filter.role = req.query.role;
    if (req.query.isActive !== undefined) filter.isActive = req.query.isActive === "true";
    if (req.query.search) {
      filter.$or = [
        { name: { $regex: req.query.search, $options: "i" } },
        { email: { $regex: req.query.search, $options: "i" } },
      ];
    }

    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      User.countDocuments(filter),
    ]);

    return sendSuccess(res, {
      data: { users },
      pagination: getPaginationMeta(total, page, limit),
    });
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return sendError(res, "User not found", 404);
    return sendSuccess(res, { data: { user } });
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

const updateUser = async (req, res) => {
  try {
    const { name, role, isActive } = req.body;

    // Prevent self-demotion
    if (
      req.params.id === req.user._id.toString() &&
      role !== undefined &&
      role !== ROLES.ADMIN
    ) {
      return sendError(res, "You cannot change your own role", 403);
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { ...(name && { name }), ...(role && { role }), ...(isActive !== undefined && { isActive }) },
      { new: true, runValidators: true }
    );

    if (!user) return sendError(res, "User not found", 404);
    return sendSuccess(res, { data: { user } }, "User updated");
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

const deleteUser = async (req, res) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return sendError(res, "You cannot delete your own account", 403);
    }

    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return sendError(res, "User not found", 404);
    return sendSuccess(res, {}, "User deleted");
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

module.exports = { getAllUsers, getUserById, updateUser, deleteUser };
