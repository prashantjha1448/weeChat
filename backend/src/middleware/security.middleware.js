import helmet from 'helmet';
import hpp from 'hpp';
import { env } from '../config/env.js';

/**
 * Configure Helmet, HSTS & Strict Content-Security-Policy Headers
 */
export const helmetSecurity = helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'", "https://accounts.google.com"],
            styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
            fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
            imgSrc: ["'self'", "data:", "blob:", "https://res.cloudinary.com", "https://images.unsplash.com", "https://lh3.googleusercontent.com"],
            mediaSrc: ["'self'", "blob:", "mediastream:"],
            connectSrc: ["'self'", "wss:", "ws:", "https://oauth2.googleapis.com", "https://accounts.google.com", "https://api.cloudinary.com", "https:"],
            frameSrc: ["'self'", "https://accounts.google.com"],
            objectSrc: ["'none'"],
            frameAncestors: ["'none'"],
            baseUri: ["'self'"]
        }
    },
    hsts: env.NODE_ENV === 'production'
        ? {
              maxAge: 31536000, // 1 year
              includeSubDomains: true,
              preload: true
          }
        : false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
    frameguard: { action: 'deny' },
    noSniff: true,
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' }
});

/**
 * Configure HTTP Parameter Pollution Protection
 */
export const hppProtection = hpp();
