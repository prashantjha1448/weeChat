import rateLimit from 'express-rate-limit';

/**
 * Phase 1 API Rate Limiter
 * 300 req / 15 min per IP
 */
export const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: (req, res) => {
        res.setHeader('Retry-After', Math.ceil(15 * 60));
        return {
            status: 429,
            success: false,
            message: 'Too many requests. Please try again after 15 minutes.'
        };
    }
});

/**
 * Phase 1 Auth Rate Limiter (Brute-Force & Credential Stuffing Protection)
 * Strict 5 attempts / 15 min per IP
 */
export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    skipSuccessfulRequests: false,
    standardHeaders: true,
    legacyHeaders: false,
    validate: false,
    keyGenerator: (req) => `${req.ip}`,
    message: (req, res) => {
        res.setHeader('Retry-After', Math.ceil(15 * 60));
        return {
            status: 429,
            success: false,
            message: 'Too many authentication attempts from this IP. Please try again after 15 minutes.'
        };
    }
});

/**
 * Dedicated OTP / Verification Endpoint Rate Limiter
 * 5 attempts / 15 min per IP
 */
export const otpLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    standardHeaders: true,
    legacyHeaders: false,
    validate: false,
    keyGenerator: (req) => `${req.ip}`,
    message: (req, res) => {
        res.setHeader('Retry-After', Math.ceil(15 * 60));
        return {
            status: 429,
            success: false,
            message: 'Too many OTP or verification attempts. Please wait 15 minutes before retrying.'
        };
    }
});

/**
 * Public Read/Telemetry Endpoint Rate Limiter (Anti-Scraping)
 * 60 requests / 15 min per IP
 */
export const publicLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    validate: false,
    keyGenerator: (req) => `${req.ip}`,
    message: (req, res) => {
        res.setHeader('Retry-After', Math.ceil(15 * 60));
        return {
            status: 429,
            success: false,
            message: 'Too many requests to public endpoints. Please try again later.'
        };
    }
});

/**
 * Phase 1 Media Upload Limiter
 * 20 uploads / hour per user (or IP)
 */
export const uploadLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    validate: false,
    keyGenerator: (req) => req.user?._id ? String(req.user._id) : req.ip,
    message: (req, res) => {
        res.setHeader('Retry-After', Math.ceil(60 * 60));
        return {
            status: 429,
            success: false,
            message: 'Upload limit reached. Please try again in an hour.'
        };
    }
});
