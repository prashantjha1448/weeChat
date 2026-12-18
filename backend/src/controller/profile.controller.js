import ApiResponse from '../utils/ApiResponse.js';
import {
    getUserProfileService,
    createOrUpdateProfileService,
    deleteUserAccountService,
    createPublicDataDeletionRequestService
} from '../services/profile.service.js';
import { getUserPreferenceService, createOrUpdatePreferenceService } from '../services/preference.service.js';
import InterestModel from '../models/interest.model.js';
import { env } from '../config/env.js';

/**
 * Profile & Preference Controllers — Step 4: Controllers + Routes
 */

// GET /api/v1/profile
export const getProfile = async (req, res) => {
    const profile = await getUserProfileService(req.user._id);
    return res.status(200).json(new ApiResponse(200, profile, "Profile fetched successfully"));
};

// PUT /api/v1/profile
export const updateProfile = async (req, res) => {
    const updatedProfile = await createOrUpdateProfileService(req.user._id, req.body);
    return res.status(200).json(new ApiResponse(200, updatedProfile, "Profile updated successfully"));
};

// GET /api/v1/preferences
export const getPreference = async (req, res) => {
    const preference = await getUserPreferenceService(req.user._id);
    return res.status(200).json(new ApiResponse(200, preference, "Matching preferences fetched successfully"));
};

// PUT /api/v1/preferences
export const updatePreference = async (req, res) => {
    const updatedPreference = await createOrUpdatePreferenceService(req.user._id, req.body);
    return res.status(200).json(new ApiResponse(200, updatedPreference, "Matching preferences updated successfully"));
};

// GET /api/v1/interests (Master Tag Seeding Listing)
export const getInterests = async (req, res) => {
    const interests = await InterestModel.find({ isActive: true }).select('type name code');
    return res.status(200).json(new ApiResponse(200, interests, "Active tags fetched successfully"));
};

// DELETE /api/profile
export const deleteAccount = async (req, res) => {
    const { password } = req.body || {};
    await deleteUserAccountService(req.user._id, { password });

    const isProd = env.NODE_ENV === "production";
    const clearOpts = {
        httpOnly: true,
        secure: isProd,
        sameSite: isProd ? "none" : (env.COOKIE_SAMESITE || "lax"),
        path: "/"
    };
    if (env.COOKIE_DOMAIN) clearOpts.domain = env.COOKIE_DOMAIN;

    return res
        .status(200)
        .clearCookie("accessToken", clearOpts)
        .clearCookie("refreshToken", clearOpts)
        .json(new ApiResponse(200, { deleted: true }, "Your account has been deleted."));
};

// POST /api/data-deletion (Public logged-out request)
export const requestPublicDataDeletion = async (req, res) => {
    const { email, reason } = req.body || {};
    const requestDoc = await createPublicDataDeletionRequestService({
        email,
        reason,
        ip: req.ip || ''
    });

    return res.status(201).json(
        new ApiResponse(201, { requestId: requestDoc._id }, "Data deletion request received. We will process your request within 30 days.")
    );
};
