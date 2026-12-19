import { z } from 'zod';

/**
 * Auth & Registration Input Validation Schemas (Zod)
 */
export const registerSchema = z.object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60, 'Name cannot exceed 60 characters'),
    username: z.string().trim().min(3, 'Username must be at least 3 characters').max(30, 'Username cannot exceed 30 characters')
        .regex(/^[a-zA-Z0-9_.-]+$/, 'Username can only contain letters, numbers, underscores, dots, or hyphens'),
    email: z.string().trim().email('Please provide a valid email address').max(120),
    mobile_Number: z.string().trim().max(20).optional(),
    dob: z.string().min(1, 'Please enter your date of birth.'),
    gender: z.enum(['male', 'female', 'other']).optional().default('other'),
    password: z.string().min(6, 'Password must be at least 6 characters').max(128, 'Password cannot exceed 128 characters'),
    ageConsentAccepted: z.union([z.boolean(), z.literal('true')]).optional()
});

export const loginSchema = z.object({
    usernameOrEmail: z.string().trim().min(1).max(120).optional(),
    email: z.string().trim().email().max(120).optional(),
    username: z.string().trim().min(1).max(60).optional(),
    mobile_Number: z.string().trim().max(20).optional(),
    password: z.string().min(1, 'Password is required').max(128)
}).refine(
    (data) => Boolean(data.usernameOrEmail || data.email || data.username || data.mobile_Number),
    { message: 'Email or username is required' }
);

export const googleAuthSchema = z.object({
    token: z.string().max(4096).optional(),
    credential: z.string().max(4096).optional(),
    idToken: z.string().max(4096).optional(),
    accessToken: z.string().max(4096).optional(),
    access_token: z.string().max(4096).optional()
}).refine(
    (data) => Boolean(data.token || data.credential || data.idToken || data.accessToken || data.access_token),
    { message: 'Google token is required for authentication' }
);

export const forgotPasswordSchema = z.object({
    email: z.string().trim().email('Please enter a valid email address').max(120)
});

export const verifyResetOtpSchema = z.object({
    email: z.string().trim().email('Please enter a valid email address').max(120),
    otp: z.string().trim().regex(/^\d{6}$/, 'Please enter the 6-digit verification code')
});

export const resetPasswordSchema = z.object({
    resetToken: z.string().trim().min(10, 'Invalid password reset token').max(2048),
    newPassword: z.string().min(6, 'Password must be at least 6 characters').max(128, 'Password cannot exceed 128 characters'),
    confirmPassword: z.string().min(6, 'Confirm password must be at least 6 characters').max(128).optional()
}).refine(
    (data) => data.confirmPassword === undefined || data.newPassword === data.confirmPassword,
    { message: 'Passwords do not match' }
);
