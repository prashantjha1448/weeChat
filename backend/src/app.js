import express from 'express';
import cors from 'cors';
import cookieparser from 'cookie-parser';

// Config & Middleware Imports
import { env, isLocalOrigin } from './config/env.js';
import errorHandler from './middleware/error.middleware.js';
import { notFound } from './middleware/notFound.middleware.js';
import { requestLogger } from './middleware/requestLogger.middleware.js';
import { helmetSecurity, hppProtection } from './middleware/security.middleware.js';
import { sanitizeInput } from './middleware/sanitizer.middleware.js';
import { csrfProtection } from './middleware/csrf.middleware.js';
import { checkBanned } from './middleware/checkBanned.middleware.js';
import { apiLimiter, authLimiter, otpLimiter, publicLimiter, uploadLimiter } from './middleware/rateLimiter.middleware.js';

// Route Imports
import healthRoutes from './routes/health.routes.js';
import authRoutes from './routes/auth.Routes.js';
import verificationRoutes from './routes/verification.routes.js';
import sessionRoutes from './routes/session.routes.js';
import profileRoutes from './routes/profile.routes.js';
import callRoutes from './routes/callSession.routes.js';
import reportRoutes from './routes/report.routes.js';
import blockRoutes from './routes/block.routes.js';
import moderationRoutes from './routes/moderation.routes.js';
import notificationRoutes from './routes/notification.routes.js';
import supportRoutes from './routes/support.routes.js';
import adminUserRoutes from './routes/adminUser.routes.js';
import adminAnalyticsRoutes from './routes/adminAnalytics.routes.js';
import adminConfigRoutes from './routes/adminConfig.routes.js';
import adminAdsRoutes from './routes/adminAds.routes.js';
import adminTransactionRoutes from './routes/adminTransaction.routes.js';
import { getActivePublicAds, trackAdEvent } from './controller/adminAds.controller.js';
import uploadRoutes from './routes/upload.routes.js';
import customRoomRoutes from './routes/customRoom.routes.js';
import publicStatsRoutes from './routes/publicStats.routes.js';
import { requestPublicDataDeletion } from './controller/profile.controller.js';

import { connectDB } from './config/db.js';

const app = express();

// 1. TRUST PROXY FIRST (Required for Render / Reverse Proxy & Rate Limiting)
app.set('trust proxy', 1);

// 2. Disable X-Powered-By & Enable Helmet Security
app.disable('x-powered-by');
app.use(helmetSecurity);

// 3. Exact CORS Origin Allowlist Configuration (local allowed only outside production)
const isOriginAllowed = (origin) => {
    if (!origin) return true;
    if (isLocalOrigin(origin)) {
        return env.NODE_ENV !== 'production';
    }
    if (env.parsedClientUrls && env.parsedClientUrls.includes(origin)) return true;
    if (origin === 'https://wee-chat-virid.vercel.app' || /^https:\/\/wee-chat[a-z0-9-]*\.vercel\.app$/.test(origin)) {
        return true;
    }
    return false;
};

app.use(cors({
    origin: (origin, callback) => {
        if (isOriginAllowed(origin)) {
            callback(null, true);
        } else {
            callback(new Error('CORS Access Denied: Origin not allowed'));
        }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'x-request-id']
}));

connectDB();

// 4. Body Limits & Cookie Parser (allow compressed avatar payload on /api/user/profile if Cloudinary fallback used)
app.use('/api/user/profile', express.json({ limit: '512kb' }));
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(cookieparser());
app.use(requestLogger);

// 5. Express 5 Non-Mutating Sanitizer & HPP Protection
app.use(sanitizeInput);
app.use(hppProtection);

// 6. Un-rate-limited & Un-logged Health Check Endpoints
app.use('/', healthRoutes);
app.use('/health', healthRoutes);

// 7. CSRF Protection, IP/Account Ban Check & Rate Limiters
app.use('/api/', csrfProtection);
app.use('/api/', checkBanned);
app.use('/api/', apiLimiter);

// Specific Auth, OTP & Upload Rate Limiters (both /api/* and /* aliases)
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/google', authLimiter);
app.use('/auth/login', authLimiter);
app.use('/auth/register', authLimiter);
app.use('/auth/google', authLimiter);
app.use('/api/auth/verify-email', otpLimiter);
app.use('/api/auth/resend-otp', otpLimiter);
app.use('/api/auth/forgot-password', otpLimiter);
app.use('/api/auth/verify-reset-otp', otpLimiter);
app.use('/api/auth/reset-password', authLimiter);
app.use('/auth/verify-email', otpLimiter);
app.use('/auth/resend-otp', otpLimiter);
app.use('/auth/forgot-password', otpLimiter);
app.use('/auth/verify-reset-otp', otpLimiter);
app.use('/auth/reset-password', authLimiter);
app.use('/api/data-deletion', authLimiter);
app.use('/api/public/data-deletion', authLimiter);
app.use('/api/public/', publicLimiter);
app.use('/api/stats/', publicLimiter);
app.use('/api/ads/', publicLimiter);
app.use('/api/upload/', uploadLimiter);

// 8. API Endpoint Registrations
app.use('/api/auth/', authRoutes);
app.use('/auth/', authRoutes);
app.use('/api/auth/', verificationRoutes);
app.use('/auth/', verificationRoutes);
app.use('/api/upload/', uploadRoutes);
app.use('/api/rooms/', customRoomRoutes);
app.use('/api/sessions/', sessionRoutes);
app.use('/api/user/', profileRoutes);
app.use('/api/', profileRoutes);
app.use('/api/calls/', callRoutes);
app.use('/api/reports/', reportRoutes);
app.use('/api/blocks/', blockRoutes);
app.use('/api/moderation/', moderationRoutes);
app.use('/api/notifications/', notificationRoutes);
app.use('/api/support/', supportRoutes);
app.use('/api/stats/', publicStatsRoutes);
app.use('/api/public/stats/', publicStatsRoutes);
app.post('/api/data-deletion', requestPublicDataDeletion);
app.post('/api/public/data-deletion', requestPublicDataDeletion);
app.use('/api/admin/', adminUserRoutes);
app.use('/api/admin/', adminAnalyticsRoutes);
app.use('/api/admin/', adminConfigRoutes);
app.use('/api/admin/', adminAdsRoutes);
app.use('/api/admin/', adminTransactionRoutes);
app.get('/api/ads/active', getActivePublicAds);
app.get('/api/public/ads', getActivePublicAds);
app.post('/api/ads/:placementId/event', trackAdEvent);

// 9. 404 & Global Error Handling
app.use(notFound);
app.use(errorHandler);

export default app;