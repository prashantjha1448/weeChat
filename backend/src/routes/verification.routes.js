import express from 'express';
import authMiddleware from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
    forgotPasswordSchema,
    verifyResetOtpSchema,
    resetPasswordSchema
} from '../validations/auth.validation.js';
import {
    resendOtp,
    verifyEmail,
    forgotPasswordRequest,
    verifyResetOtp,
    resetPasswordWithToken
} from '../controller/verification.controller.js';

const router = express.Router();

router.post('/resend-otp', authMiddleware, resendOtp);
router.post('/verify-email', authMiddleware, verifyEmail);

// Public Forgot Password + Email OTP Verify + Password Reset Flow
router.post('/forgot-password', validate(forgotPasswordSchema), forgotPasswordRequest);
router.post('/verify-reset-otp', validate(verifyResetOtpSchema), verifyResetOtp);
router.post('/reset-password', validate(resetPasswordSchema), resetPasswordWithToken);

export default router;
