import bcrypt from 'bcryptjs';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import UserModel from '../models/user.model.js';
import AuthSessionModel from '../models/authSession.model.js';
import { env } from '../config/env.js';
import {
    sendEmailVerificationOtpEmail,
    sendPasswordResetOtpEmail
} from '../services/email.service.js';
import {
    consumePasswordResetSessionToken,
    generateVerificationOtpService,
    issuePasswordResetSessionToken,
    verifyOtpTokenService
} from '../services/verification.service.js';

// POST /api/auth/resend-otp
export const resendOtp = async (req, res) => {
    const { type } = req.body;
    const tokenType = type || 'email_verify';
    const { otp, expiresAt } = await generateVerificationOtpService(req.user._id, tokenType, 15);

    const emailResult = await sendEmailVerificationOtpEmail({
        to: req.user.email,
        name: req.user.name,
        otp,
        expiresMinutes: 15
    });

    const data = { expiresAt };
    if (env.NODE_ENV !== 'production' && emailResult?.devFallback) {
        data.devOtp = otp;
    }

    return res.status(200).json(new ApiResponse(200, data, 'Verification OTP sent successfully'));
};

// POST /api/auth/verify-email
export const verifyEmail = async (req, res) => {
    const { otp } = req.body;
    await verifyOtpTokenService(req.user._id, otp, 'email_verify');

    const updatedUser = await UserModel.findByIdAndUpdate(
        req.user._id,
        { isVerified: true },
        { new: true }
    ).select('-password -refreshToken');

    return res.status(200).json(new ApiResponse(200, { user: updatedUser, isVerified: true }, 'Email verified successfully'));
};

// POST /api/auth/forgot-password
export const forgotPasswordRequest = async (req, res) => {
    const normalizedEmail = req.body.email.toLowerCase().trim();
    const user = await UserModel.findOne({
        email: normalizedEmail,
        isDeleted: { $ne: true },
        deletedAt: null
    }).select('_id name email isBanned');

    const genericMessage = 'If an account exists with this email, a 6-digit password reset code has been sent.';

    if (!user) {
        return res.status(200).json(new ApiResponse(200, {}, genericMessage));
    }

    if (user.isBanned) {
        throw new ApiError(403, 'This account is suspended. Please contact support.');
    }

    const { otp, expiresAt } = await generateVerificationOtpService(user._id, 'password_reset', 15);
    const emailResult = await sendPasswordResetOtpEmail({
        to: user.email,
        name: user.name,
        otp,
        expiresMinutes: 15
    });

    const data = { expiresAt };
    if (env.NODE_ENV !== 'production' && emailResult?.devFallback) {
        data.devOtp = otp;
    }

    return res.status(200).json(new ApiResponse(200, data, genericMessage));
};

// POST /api/auth/verify-reset-otp
export const verifyResetOtp = async (req, res) => {
    const normalizedEmail = req.body.email.toLowerCase().trim();
    const { otp } = req.body;

    const user = await UserModel.findOne({
        email: normalizedEmail,
        isDeleted: { $ne: true },
        deletedAt: null
    }).select('_id isBanned');

    if (!user || user.isBanned) {
        throw new ApiError(400, 'Invalid or expired verification code.');
    }

    await verifyOtpTokenService(user._id, otp, 'password_reset');
    const { resetToken, expiresAt } = await issuePasswordResetSessionToken(user._id);

    return res.status(200).json(
        new ApiResponse(
            200,
            { verified: true, resetToken, expiresAt },
            'OTP verified. Please set your new password.'
        )
    );
};

// POST /api/auth/reset-password
export const resetPasswordWithToken = async (req, res) => {
    const { resetToken, newPassword } = req.body;
    const { userId } = await consumePasswordResetSessionToken(resetToken);

    const hashedPassword = await bcrypt.hash(newPassword, 12);

    const updatedUser = await UserModel.findOneAndUpdate(
        {
            _id: userId,
            isDeleted: { $ne: true },
            deletedAt: null
        },
        {
            $set: {
                password: hashedPassword,
                isVerified: true,
                failedLoginAttempts: 0,
                lockUntil: null
            },
            $unset: { refreshToken: 1 }
        },
        { new: true }
    ).select('_id email');

    if (!updatedUser) {
        throw new ApiError(404, 'Account not found or no longer active.');
    }

    await AuthSessionModel.updateMany(
        { userId: updatedUser._id, revokedAt: null },
        { $set: { revokedAt: new Date() } }
    );

    const isProd = env.NODE_ENV === 'production';
    const cookieOptions = {
        httpOnly: true,
        secure: isProd,
        sameSite: isProd ? 'none' : (env.COOKIE_SAMESITE || 'lax'),
        path: '/',
        ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {})
    };

    return res
        .status(200)
        .clearCookie('accessToken', cookieOptions)
        .clearCookie('refreshToken', cookieOptions)
        .json(
            new ApiResponse(
                200,
                { email: updatedUser.email, reset: true },
                'Password reset successfully. Please sign in with your new password.'
            )
        );
};
