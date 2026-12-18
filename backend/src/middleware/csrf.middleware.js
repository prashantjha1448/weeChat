import ApiError from '../utils/ApiError.js';
import { env, isLocalOrigin } from '../config/env.js';

/**
 * CSRF Protection Middleware for Cookie Authentication
 * Validates Origin/Referer against env.parsedClientUrls & enforces X-Requested-With header.
 * Localhost/127.0.0.1 origins are allowed in development and rejected in production.
 */
export const csrfProtection = (req, res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
        return next();
    }

    const requestedWith = req.header('X-Requested-With');
    if (requestedWith !== 'weechat' && requestedWith !== 'weechat-admin' && requestedWith !== 'nexus') {
        throw new ApiError(403, 'CSRF Protection: Missing or invalid X-Requested-With header');
    }

    const origin = req.header('Origin') || req.header('Referer');
    if (origin) {
        try {
            const originUrl = new URL(origin).origin;
            const localOrigin = isLocalOrigin(originUrl);

            if (localOrigin) {
                if (env.NODE_ENV === 'production') {
                    throw new ApiError(403, 'CSRF Protection: Local origin is not allowed in production');
                }
                return next();
            }

            const isInClientUrls = env.parsedClientUrls.some((allowed) => {
                try {
                    return new URL(allowed).origin === originUrl;
                } catch {
                    return false;
                }
            });
            const isVercelDeploy = originUrl === 'https://wee-chat-virid.vercel.app' || /^https:\/\/wee-chat[a-z0-9-]*\.vercel\.app$/.test(originUrl);

            if (!isInClientUrls && !isVercelDeploy && env.NODE_ENV === 'production') {
                throw new ApiError(403, 'CSRF Protection: Forbidden untrusted origin');
            }
        } catch (err) {
            if (err instanceof ApiError) throw err;
        }
    }

    next();
};
