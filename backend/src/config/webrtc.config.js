import crypto from 'crypto';

/**
 * STUN / TURN Server Configuration Helper for WebRTC Production Traversal
 * Supports:
 * - Option A (Managed TURN, e.g., Metered.ca / Twilio):
 *   TURN_SERVER_URL (single or comma-separated URLs) + TURN_USERNAME + TURN_CREDENTIAL
 * - Option B (Self-hosted coturn HMAC-SHA1 time-limited credentials):
 *   TURN_SERVER_URL + TURN_AUTH_SECRET
 */
export const getIceServersConfig = (userId = 'guest') => {
    const stunServer = process.env.STUN_SERVER_URL || 'stun:stun.l.google.com:19302';
    const rawTurnServers = process.env.TURN_SERVER_URL || process.env.TURN_URL || '';
    const turnSecret = process.env.TURN_AUTH_SECRET || process.env.TURN_SECRET || '';
    const turnUsername = process.env.TURN_USERNAME || '';
    const turnCredential = process.env.TURN_CREDENTIAL || '';

    const iceServers = [
        { urls: stunServer },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' }
    ];

    const turnUrls = rawTurnServers
        .split(',')
        .map((u) => u.trim())
        .filter(Boolean);

    if (turnUrls.length > 0) {
        const urlsField = turnUrls.length === 1 ? turnUrls[0] : turnUrls;
        const isManagedRelay = turnUrls.some((u) => /metered\.ca|twilio\.com|xirsys/i.test(u));
        const useHmacSecret = process.env.TURN_USE_HMAC === 'true' || (Boolean(turnSecret) && !turnUsername && !isManagedRelay);

        if (useHmacSecret && turnSecret) {
            // Coturn use-auth-secret: ephemeral time-limited credential (valid 24h)
            const expiry = Math.floor(Date.now() / 1000) + 86400;
            const username = `${expiry}:${userId}`;
            const credential = crypto
                .createHmac('sha1', turnSecret)
                .update(username)
                .digest('base64');

            iceServers.push({
                urls: urlsField,
                username,
                credential
            });
        } else if (turnUsername && (turnCredential || turnSecret)) {
            // Static / Managed TURN credentials (e.g., Metered.ca / Twilio)
            iceServers.push({
                urls: urlsField,
                username: turnUsername,
                credential: turnCredential || turnSecret
            });
        }
    }

    return { iceServers };
};
