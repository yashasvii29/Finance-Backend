const { User } = require("../models/User");
const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} = require("../utils/jwt");
const { sendSuccess, sendError } = require("../utils/response");

const register = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return sendError(res, "Email already registered", 409);
    }

    const user = await User.create({ name, email, password, role });

    const accessToken = generateAccessToken(user._id, user.role);
    const refreshToken = generateRefreshToken(user._id);

    await User.findByIdAndUpdate(user._id, {
      $push: { refreshTokens: refreshToken },
    });

    return sendSuccess(
      res,
      { data: { user, accessToken, refreshToken } },
      "Registration successful",
      201
    );
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select("+password +refreshTokens");
    if (!user || !(await user.comparePassword(password))) {
      return sendError(res, "Invalid email or password", 401);
    }

    if (!user.isActive) {
      return sendError(res, "Account is deactivated. Contact admin.", 403);
    }

    const accessToken = generateAccessToken(user._id, user.role);
    const refreshToken = generateRefreshToken(user._id);

    user.refreshTokens.push(refreshToken);
    user.lastLogin = new Date();
    await user.save();

    const userResponse = user.toJSON();

    return sendSuccess(
      res,
      { data: { user: userResponse, accessToken, refreshToken } },
      "Login successful"
    );
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

const refreshToken = async (req, res) => {
  try {
    const { refreshToken: token } = req.body;
    if (!token) return sendError(res, "Refresh token required", 400);

    let decoded;
    try {
      decoded = verifyRefreshToken(token);
    } catch {
      return sendError(res, "Invalid or expired refresh token", 401);
    }

    const user = await User.findById(decoded.id).select("+refreshTokens");
    if (!user || !user.refreshTokens.includes(token)) {
      return sendError(res, "Refresh token not recognized", 401);
    }

    // Rotate refresh token
    user.refreshTokens = user.refreshTokens.filter((t) => t !== token);
    const newAccessToken = generateAccessToken(user._id, user.role);
    const newRefreshToken = generateRefreshToken(user._id);
    user.refreshTokens.push(newRefreshToken);
    await user.save();

    return sendSuccess(
      res,
      { data: { accessToken: newAccessToken, refreshToken: newRefreshToken } },
      "Token refreshed"
    );
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

const logout = async (req, res) => {
  try {
    const { refreshToken: token } = req.body;

    if (token) {
      await User.findByIdAndUpdate(req.user._id, {
        $pull: { refreshTokens: token },
      });
    }

    return sendSuccess(res, {}, "Logged out successfully");
  } catch (err) {
    return sendError(res, err.message, 500);
  }
};

const getMe = async (req, res) => {
  return sendSuccess(res, { data: { user: req.user } }, "Profile fetched");
};

module.exports = { register, login, refreshToken, logout, getMe };
