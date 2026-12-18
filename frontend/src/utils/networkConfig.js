const PROD_API_URL = 'https://weechat-api.onrender.com/api/';
const DEV_API_URL = 'http://localhost:3002/api/';

/**
 * Returns true if the URL targets localhost, 127.0.0.1, or ::1.
 */
export const isLocalHostUrl = (rawUrl) => {
    if (!rawUrl || typeof rawUrl !== 'string') return false;
    try {
        const parsed = new URL(rawUrl.trim());
        const host = parsed.hostname.toLowerCase();
        return host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === '[::1]';
    } catch {
        return /localhost|127\.0\.0\.1/i.test(rawUrl);
    }
};

/**
 * Resolves the API base URL.
 * - Development: allows local backend (default http://localhost:3002/api/).
 * - Production: blocks localhost/127.0.0.1 targets and resolves to production API URL.
 */
export const getApiBaseUrl = () => {
    const isProdBuild = import.meta.env.PROD;
    let url = import.meta.env.VITE_API_URL;
    if (url && url.includes(',')) {
        url = url.split(',')[0];
    }
    url = url?.trim();

    if (isProdBuild && (!url || isLocalHostUrl(url))) {
        url = PROD_API_URL;
    }

    if (!url) {
        url = isProdBuild ? PROD_API_URL : DEV_API_URL;
    }

    if (!url.endsWith('/')) url += '/';
    if (!url.endsWith('api/')) url += 'api/';
    return url;
};

/**
 * Resolves the Socket.IO server URL using the same development/production rule.
 */
export const getSocketServerUrl = () => {
    const isProdBuild = import.meta.env.PROD;
    const explicitSocket = import.meta.env.VITE_SOCKET_URL?.trim();
    if (explicitSocket && !(isProdBuild && isLocalHostUrl(explicitSocket))) {
        return explicitSocket.replace(/\/$/, '');
    }
    return getApiBaseUrl().replace(/\/api\/?$/, '');
};
