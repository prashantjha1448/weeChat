import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import VerificationTokenModel from '../models/verificationToken.model.js';
import ApiError from '../utils/ApiError.js';
import { env } from '../config/env.js';

/**
 * Verification Service — Email Verification, Password Reset & OTPs
 */
const MAX_OTP_ATTEMPTS = 5;

const hashValue = (value) => crypto.createHash('sha256').update(String(value)).digest('hex');

const safeHashEqual = (aHex, bHex) => {
    if (!aHex || !bHex || aHex.length !== bHex.length) return false;
    return crypto.timingSafeEqual(Buffer.from(aHex, 'hex'), Buffer.from(bHex, 'hex'));
};

// Generate Verification OTP Token (invalidates any prior active OTP of same type)
export const generateVerificationOtpService = async (userId, type = 'otp', ttlMinutes = 15) => {
    const otp = crypto.randomInt(100000, 1000000).toString();
    const tokenHash = hashValue(otp);
    const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000);

    await VerificationTokenModel.deleteMany({ userId, type });
    await VerificationTokenModel.create({
        userId,
        type,
        tokenHash,
        attempts: 0,
        expiresAt
    });

    return { otp, expiresAt };
};

// Verify OTP Token with constant-time compare & brute-force attempt limit
export const verifyOtpTokenService = async (userId, otp, type = 'otp') => {
    const cleanOtp = String(otp || '').trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
        throw new ApiError(400, 'Please enter a valid 6-digit verification code.');
    }

    const tokenDoc = await VerificationTokenModel.findOne({
        userId,
        type,
        expiresAt: { $gt: new Date() }
    }).sort({ createdAt: -1 });

    if (!tokenDoc) {
        throw new ApiError(400, 'Invalid or expired verification code.');
    }

    const computedHash = hashValue(cleanOtp);
    if (!safeHashEqual(tokenDoc.tokenHash, computedHash)) {
        const nextAttempts = (tokenDoc.attempts || 0) + 1;
        if (nextAttempts >= MAX_OTP_ATTEMPTS) {
            await VerificationTokenModel.findByIdAndDelete(tokenDoc._id);
            throw new ApiError(400, 'Too many incorrect attempts. Please request a new verification code.');
        }
        await VerificationTokenModel.findByIdAndUpdate(tokenDoc._id, { $set: { attempts: nextAttempts } });
        throw new ApiError(400, 'Invalid or expired verification code.');
    }

    await VerificationTokenModel.findByIdAndDelete(tokenDoc._id);
    return { verified: true };
};

// Issue a single-use, 10-minute password-reset session token after OTP verification
export const issuePasswordResetSessionToken = async (userId) => {
    const jti = crypto.randomBytes(24).toString('hex');
    const tokenHash = hashValue(jti);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await VerificationTokenModel.deleteMany({ userId, type: 'password_reset_session' });
    await VerificationTokenModel.create({
        userId,
        type: 'password_reset_session',
        tokenHash,
        attempts: 0,
        expiresAt
    });

    const resetToken = jwt.sign(
        {
            _id: String(userId),
            jti,
            purpose: 'password_reset'
        },
        env.JWT_SECRET,
        {
            algorithm: 'HS256',
            issuer: 'weechat-auth',
            audience: 'weechat-password-reset',
            expiresIn: '10m'
        }
    );

    return { resetToken, expiresAt };
};

// Atomically validate and consume a password-reset session token (one-time use)
export const consumePasswordResetSessionToken = async (resetToken) => {
    let decoded;
    try {
        decoded = jwt.verify(resetToken, env.JWT_SECRET, {
            algorithms: ['HS256'],
            issuer: 'weechat-auth',
            audience: 'weechat-password-reset'
        });
    } catch {
        throw new ApiError(401, 'Password reset session has expired. Please verify your email OTP again.');
    }

    if (!decoded?._id || !decoded?.jti || decoded?.purpose !== 'password_reset') {
        throw new ApiError(401, 'Invalid password reset session.');
    }

    const tokenHash = hashValue(decoded.jti);
    const consumed = await VerificationTokenModel.findOneAndDelete({
        userId: decoded._id,
        type: 'password_reset_session',
        tokenHash,
        expiresAt: { $gt: new Date() }
    });

    if (!consumed) {
        throw new ApiError(401, 'This password reset link/session has already been used or expired.');
    }

    return { userId: String(decoded._id) };
};
