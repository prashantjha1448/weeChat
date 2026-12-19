import { z } from 'zod';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Checks if a URL or origin points to localhost / 127.0.0.1 / ::1.
 */
export const isLocalOrigin = (rawUrl) => {
    if (!rawUrl || typeof rawUrl !== 'string') return false;
    try {
        const parsed = new URL(rawUrl.trim());
        const host = parsed.hostname.toLowerCase();
        return host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === '[::1]';
    } catch {
        return false;
    }
};

const isProductionEnv = process.env.NODE_ENV === 'production';
const defaultClientUrls = isProductionEnv
    ? 'https://wee-chat-virid.vercel.app'
    : 'http://localhost:5173,https://wee-chat-virid.vercel.app';

const envSchema = z.object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    PORT: z.string().default('3002'),
    MONGO_URI: z.string().min(1, 'MONGO_URI or MONGODB_URL is required').catch(() => process.env.MONGODB_URL || ''),
    JWT_SECRET: z.string().min(32, 'JWT_SECRET or ACCESS_TOKEN_SECRET must be at least 32 characters long').catch(() => process.env.ACCESS_TOKEN_SECRET || 'default_jwt_secret_min_32_characters_long_key_12345'),
    JWT_SECRET_PREVIOUS: z.string().optional(),
    REFRESH_TOKEN_SECRET: z.string().optional().default(process.env.REFRESH_TOKEN_SECRET || 'default_refresh_secret_min_32_characters_long_key_67890'),
    CLIENT_URLS: z.string().min(1, 'CLIENT_URLS comma-separated list of origins is required').default(defaultClientUrls),
    COOKIE_SAMESITE: z.enum(['lax', 'strict', 'none']).default('lax'),
    COOKIE_DOMAIN: z.string().optional(),
    REDIS_URL: z.string().optional(),
    SENTRY_DSN: z.string().optional(),
    GOOGLE_CLIENT_ID: z.string().optional().default(process.env.GOOGLE_CLIENT_ID || ''),
    TURN_URL: z.string().optional(),
    TURN_SERVER_URL: z.string().optional(),
    TURN_SECRET: z.string().optional(),
    TURN_AUTH_SECRET: z.string().optional(),
    TURN_USERNAME: z.string().optional(),
    TURN_CREDENTIAL: z.string().optional(),
    STUN_SERVER_URL: z.string().optional(),
    RESEND_API_KEY: z.string().optional(),
    SMTP_HOST: z.string().optional(),
    SMTP_PORT: z.string().optional(),
    SMTP_SECURE: z.string().optional(),
    SMTP_USER: z.string().optional(),
    SMTP_PASS: z.string().optional(),
    SMTP_FROM: z.string().optional(),
    EMAIL_USER: z.string().optional(),
    EMAIL_PASS: z.string().optional(),
    EMAIL_FROM: z.string().optional()
});

let parsedEnv;
try {
    const rawMongo = process.env.MONGO_URI || process.env.MONGODB_URL || '';
    const rawJwtSecret = process.env.JWT_SECRET || process.env.ACCESS_TOKEN_SECRET || '';
    const rawClientUrls = process.env.CLIENT_URLS || process.env.CORS_ORIGIN || defaultClientUrls;
    const rawSameSite = ['lax', 'strict', 'none'].includes(process.env.COOKIE_SAMESITE) ? process.env.COOKIE_SAMESITE : 'lax';

    if (process.env.NODE_ENV === 'production' && (!rawJwtSecret || rawJwtSecret.length < 32 || rawJwtSecret.includes('default_jwt_secret'))) {
        throw new Error('FATAL SECURITY ERROR: JWT_SECRET must be at least 32 cryptographically secure characters in production.');
    }

    parsedEnv = envSchema.parse({
        ...process.env,
        MONGO_URI: rawMongo,
        JWT_SECRET: rawJwtSecret.length >= 32 ? rawJwtSecret : 'default_jwt_secret_min_32_characters_long_key_12345',
        CLIENT_URLS: rawClientUrls,
        COOKIE_SAMESITE: rawSameSite
    });
} catch (error) {
    console.error('❌ FATAL: Invalid Environment Configuration:');
    if (error instanceof z.ZodError) {
        const issues = error.issues || error.errors || [];
        issues.forEach(err => console.error(`  - ${err.path?.join('.') || 'env'}: ${err.message}`));
    } else {
        console.error(error);
    }
    process.exit(1);
}

const rawAllowedList = parsedEnv.CLIENT_URLS.split(',').map((url) => url.trim()).filter(Boolean);

export const env = {
    ...parsedEnv,
    // Strip localhost origins whenever running in production
    parsedClientUrls: parsedEnv.NODE_ENV === 'production'
        ? rawAllowedList.filter((url) => !isLocalOrigin(url))
        : rawAllowedList
};
