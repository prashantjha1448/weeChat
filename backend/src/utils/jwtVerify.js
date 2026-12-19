import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

/**
 * Verifies a client access JWT against the active JWT_SECRET, falling back
 * to JWT_SECRET_PREVIOUS (when configured) to allow zero-downtime key rotation.
 */
export const verifyClientJwtWithRotation = (token) => {
    const secrets = [env.JWT_SECRET];
    const prev = (env.JWT_SECRET_PREVIOUS || '').trim();
    if (prev && prev !== env.JWT_SECRET) {
        secrets.push(prev);
    }

    let lastError;
    for (const secret of secrets) {
        try {
            return jwt.verify(token, secret, {
                algorithms: ['HS256'],
                issuer: 'weechat-auth',
                audience: 'weechat-client'
            });
        } catch (err) {
            lastError = err;
            try {
                return jwt.verify(token, secret, {
                    algorithms: ['HS256'],
                    issuer: 'nexus-auth',
                    audience: 'nexus-client'
                });
            } catch {
                try {
                    return jwt.verify(token, secret, { algorithms: ['HS256'] });
                } catch (fallbackErr) {
                    lastError = fallbackErr;
                }
            }
        }
    }

    throw lastError || new Error('Invalid or expired JWT');
};
