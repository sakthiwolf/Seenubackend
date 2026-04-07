const jwt = require("jsonwebtoken");
const UserService = require("../services/UserService");
const jwtProvider = require("../utils/jwtProvider");

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.header("Authorization");
    if (!authHeader) {
      return res
        .status(401)
        .json({ message: "Authorization header is missing" });
    }

    const token = authHeader.split(" ")[1];
    if (!token) {
      return res.status(401).json({ message: "jwt token is missing" });
    }

    // Enforce role-based access: customer routes require a customer/admin token.
    try {
      const role = jwtProvider.getRoleFromJwt(token);
      if (role && role !== "ROLE_CUSTOMER" && role !== "ROLE_ADMIN") {
        return res.status(403).json({ message: "Forbidden: invalid role for user access" });
      }
    } catch (e) {
      return res.status(401).json({ message: "Invalid or expired token" });
    }

    const user = await UserService.findUserProfileByJwt(token)
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    req.user = user;

    next();
  } catch (error) {
    console.error("Error in authentication middleware: ", error.message);
    return res.status(500).json({ message: error.message });
  }
};

module.exports = authMiddleware;
