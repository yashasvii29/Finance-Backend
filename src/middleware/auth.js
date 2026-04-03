const { User } = require("../models/User");
const { verifyAccessToken } = require("../utils/jwt");
const { sendError } = require("../utils/response");

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return sendError(res, "Access token required", 401);
    }

    const token = authHeader.split(" ")[1];
    const decoded = verifyAccessToken(token);

    const user = await User.findById(decoded.id).select("+isActive");
    if (!user) return sendError(res, "User no longer exists", 401);
    if (!user.isActive) return sendError(res, "Account is deactivated", 403);

    req.user = user;
    next();
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return sendError(res, "Access token expired", 401);
    }
    return sendError(res, "Invalid access token", 401);
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) return sendError(res, "Authentication required", 401);
    if (!roles.includes(req.user.role)) {
      return sendError(
        res,
        `Role '${req.user.role}' is not permitted to perform this action`,
        403
      );
    }
    next();
  };
};

module.exports = { authenticate, authorize };
