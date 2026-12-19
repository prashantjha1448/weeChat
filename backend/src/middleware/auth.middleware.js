import UserModel from "../models/user.model.js";
import ApiError from "../utils/ApiError.js";
import { verifyClientJwtWithRotation } from '../utils/jwtVerify.js';

const authMiddleware = async (req, res, next) => {
    try {
        const token = req.cookies?.accessToken || req.header('Authorization')?.replace("Bearer ", "").trim();

        if (!token) {
            throw new ApiError(401, "Unauthorized request - Token missing");
        }

        const decoded = verifyClientJwtWithRotation(token);

        const user = await UserModel.findById(decoded?._id).select("-password -refreshToken");

        if (!user || user.isDeleted || user.deletedAt) {
            throw new ApiError(401, "Invalid Access Token - Account not found or deleted");
        }

        if (user.isBanned) {
            throw new ApiError(403, "User account is banned");
        }

        req.user = user;
        next();

    } catch (error) {
        throw new ApiError(error.statusCode || 401, error?.message || "Invalid or Expired Access Token");
    }
};

export default authMiddleware;