import bcrypt from 'bcryptjs';
import ProfileModel from '../models/profile.model.js';
import UserModel from '../models/user.model.js';
import MatchPreferenceModel from '../models/matchPreference.model.js';
import ChatMessageModel from '../models/chatMessage.model.js';
import NotificationModel from '../models/notification.model.js';
import BlockModel from '../models/block.model.js';
import VerificationTokenModel from '../models/verificationToken.model.js';
import AuthSessionModel from '../models/authSession.model.js';
import AuditLogModel from '../models/auditLog.model.js';
import DataDeletionRequestModel from '../models/dataDeletionRequest.model.js';
import ReportModel, { SEVERE_REPORT_REASONS } from '../models/report.model.js';
import { deleteFromCloudinary } from './cloudinary.service.js';
import ApiError from '../utils/ApiError.js';
import { normalizeAndValidateMobile } from '../utils/mobileValidation.js';

/**
 * Extract Cloudinary public_id from a Cloudinary delivery URL.
 */
const extractCloudinaryPublicId = (url) => {
    if (!url || typeof url !== 'string' || !url.includes('cloudinary.com')) return null;
    const match = /\/upload\/(?:v\d+\/)?(.+?)\.[a-zA-Z0-9]+(?:\?.*)?$/.exec(url);
    return match ? match[1] : null;
};

/**
 * Profile Service — Step 3: Service Layer (Decoupled Business Logic)
 */

// Fetch User Profile with fallback to User basic details
export const getUserProfileService = async (userId) => {
    let profile = await ProfileModel.findOne({ userId }).populate('userId', 'name username email mobile_Number gender dob avatar');

    if (!profile) {
        // Fallback initialization if profile doesn't exist yet
        const user = await UserModel.findById(userId);
        if (!user) {
            throw new ApiError(404, "User not found");
        }

        profile = await ProfileModel.create({
            userId: user._id,
            displayName: user.name,
            avatar: user.avatar || '',
            gender: user.gender,
            dob: user.dob
        });
        profile = await ProfileModel.findById(profile._id).populate('userId', 'name username email mobile_Number gender dob avatar');
    } else if (!profile.avatar && profile.userId?.avatar) {
        profile.avatar = profile.userId.avatar;
    }

    return profile;
};

const sanitizeSocialValue = (val) => {
    if (typeof val !== 'string') return '';
    const trimmed = val.trim().slice(0, 180);
    if (!trimmed) return '';
    if (/^(javascript|data|vbscript):/i.test(trimmed)) return '';
    return trimmed;
};

// Create or Update Profile details (Mass-Assignment Protected)
export const createOrUpdateProfileService = async (userId, profileData = {}) => {
    // Whitelist only safe user-updatable fields
    const safePayload = {};
    const allowedKeys = ['displayName', 'avatar', 'dob', 'gender', 'heightCm', 'country', 'state', 'city', 'languages', 'bio'];

    for (const key of allowedKeys) {
        if (profileData[key] !== undefined) {
            safePayload[key] = profileData[key];
        }
    }

    if (profileData.socialLinks && typeof profileData.socialLinks === 'object') {
        const platforms = ['whatsapp', 'facebook', 'instagram', 'x'];
        for (const platform of platforms) {
            if (profileData.socialLinks[platform] !== undefined) {
                safePayload[`socialLinks.${platform}`] = sanitizeSocialValue(profileData.socialLinks[platform]);
            }
        }
    }

    // Validate and enforce one-account-per-mobile uniqueness before modifying profile or user
    const userSetPayload = {};
    const userUnsetPayload = {};

    if (profileData.mobile_Number !== undefined) {
        const mobileCheck = normalizeAndValidateMobile(profileData.mobile_Number);
        if (!mobileCheck.valid) {
            throw new ApiError(400, mobileCheck.message);
        }

        if (mobileCheck.value) {
            const existingMobileOwner = await UserModel.findOne({
                mobile_Number: mobileCheck.value,
                _id: { $ne: userId }
            });
            if (existingMobileOwner) {
                throw new ApiError(409, "This mobile number is already linked to another account. Only one account is allowed per mobile number.");
            }
            userSetPayload.mobile_Number = mobileCheck.value;
        } else {
            userUnsetPayload.mobile_Number = 1;
        }
    }

    if (safePayload.avatar !== undefined) userSetPayload.avatar = safePayload.avatar;
    if (safePayload.displayName) userSetPayload.name = safePayload.displayName;

    if (Object.keys(userSetPayload).length > 0 || Object.keys(userUnsetPayload).length > 0) {
        const userUpdateQuery = {};
        if (Object.keys(userSetPayload).length > 0) userUpdateQuery.$set = userSetPayload;
        if (Object.keys(userUnsetPayload).length > 0) userUpdateQuery.$unset = userUnsetPayload;
        await UserModel.findByIdAndUpdate(userId, userUpdateQuery, { runValidators: true });
    }

    const updatedProfile = await ProfileModel.findOneAndUpdate(
        { userId },
        { $set: safePayload },
        { new: true, upsert: true, runValidators: true }
    ).populate('userId', 'name username email mobile_Number gender dob avatar');

    return updatedProfile;
};

/**
 * Delete & Anonymize User Account (DELETE /api/profile)
 * - Verifies password if user has a local password
 * - Cleans up uploaded media from Cloudinary
 * - Deletes personal profile, preferences, chat messages, notifications, blocks & tokens
 * - Revokes all active sessions
 * - Preserves Report records (pointing to anonymized user) for legal/moderation audit trail
 */
export const deleteUserAccountService = async (userId, { password } = {}) => {
    const user = await UserModel.findById(userId).select('+password');
    if (!user || user.isDeleted || user.deletedAt) {
        throw new ApiError(404, "Account not found or already deleted");
    }

    // If user has a password (non-OAuth or password-set account), require valid password when provided or set
    if (user.password) {
        if (!password || typeof password !== 'string') {
            throw new ApiError(400, "Current password is required to delete your account.");
        }
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            throw new ApiError(401, "Incorrect password. Please try again.");
        }
    }

    const existingProfile = await ProfileModel.findOne({ userId });

    // Best-effort cleanup of user-uploaded Cloudinary avatars
    const mediaUrls = [user.avatar, existingProfile?.avatar].filter(Boolean);
    for (const url of new Set(mediaUrls)) {
        const publicId = extractCloudinaryPublicId(url);
        if (publicId) {
            try {
                await deleteFromCloudinary(publicId, 'image');
            } catch (err) {
                console.warn('[ACCOUNT DELETE CLOUDINARY CLEANUP WARN]', err.message);
            }
        }
    }

    // Legal/Safety Evidence Retention Safeguard:
    // If this account has an unreviewed (pending) or severe/underage report against it,
    // preserve CallSession metadata, Report records, and ChatMessage evidence until admin review.
    const hasPendingOrSevereReport = Boolean(
        await ReportModel.exists({
            reportedUser: userId,
            $or: [
                { status: 'pending' },
                { isHighPriority: true },
                { reason: { $in: SEVERE_REPORT_REASONS } }
            ]
        })
    );

    // Delete personal data records & revoke all active sessions in parallel
    // Note: CallSessionModel & ReportModel records are always retained for safety/audit compliance.
    const cleanupTasks = [
        ProfileModel.deleteMany({ userId }),
        MatchPreferenceModel.deleteMany({ userId }),
        NotificationModel.deleteMany({ userId }),
        BlockModel.deleteMany({ $or: [{ blocker: userId }, { blockedUser: userId }] }),
        VerificationTokenModel.deleteMany({ userId }),
        AuthSessionModel.updateMany({ userId, revokedAt: null }, { revokedAt: new Date() })
    ];

    if (hasPendingOrSevereReport) {
        cleanupTasks.push(
            ReportModel.updateMany({ reportedUser: userId }, { $set: { evidenceRetained: true } })
        );
    } else {
        cleanupTasks.push(ChatMessageModel.deleteMany({ sender: userId }));
    }

    await Promise.all(cleanupTasks);

    // Anonymize UserModel PII while keeping _id intact so moderation reports retain audit integrity
    const suffix = `${userId.toString().slice(-6)}_${Date.now().toString(36)}`;
    await UserModel.findByIdAndUpdate(userId, {
        $set: {
            name: 'Deleted User',
            username: `deleted_${suffix}`,
            email: `deleted_${suffix}@deleted.local`,
            gender: 'other',
            ageConsentAccepted: false,
            isVerified: false,
            isDeleted: true,
            deletedAt: new Date()
        },
        $unset: {
            mobile_Number: 1,
            googleId: 1,
            password: 1,
            refreshToken: 1,
            dob: 1,
            avatar: 1
        }
    });

    try {
        await AuditLogModel.create({
            actor: userId,
            action: 'ACCOUNT_SELF_DELETED',
            targetModel: 'users',
            targetId: userId,
            details: {
                note: 'User permanently deleted & anonymized personal data; call session metadata & reports preserved.',
                evidenceHoldActive: hasPendingOrSevereReport
            }
        });
    } catch (e) {}

    return { deleted: true };
};

/**
 * Create a public logged-out Data Deletion Request (logged for admin processing within 30 days)
 */
export const createPublicDataDeletionRequestService = async ({ email, reason = '', ip = '' } = {}) => {
    if (!email || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        throw new ApiError(400, "Please enter a valid email address.");
    }

    const requestDoc = await DataDeletionRequestModel.create({
        email: email.toLowerCase().trim(),
        reason: typeof reason === 'string' ? reason.trim().slice(0, 1000) : '',
        ip,
        status: 'pending'
    });

    try {
        await AuditLogModel.create({
            action: 'PUBLIC_DATA_DELETION_REQUEST',
            targetModel: 'data_deletion_requests',
            targetId: requestDoc._id,
            details: { email: requestDoc.email, ip }
        });
    } catch (e) {}

    return requestDoc;
};
