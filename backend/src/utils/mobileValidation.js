/**
 * Normalize and validate a 10-digit Indian mobile number.
 * Returns { valid, provided, value, message } so controllers/services handle empty vs invalid consistently.
 */
export const normalizeAndValidateMobile = (raw) => {
    if (raw === undefined) {
        return { valid: true, provided: false, value: undefined };
    }

    if (raw === null || String(raw).trim() === '') {
        return { valid: true, provided: true, value: '' };
    }

    let cleaned = String(raw).trim().replace(/[\s\-().]/g, '');

    if (cleaned.startsWith('+91') && cleaned.length === 13) {
        cleaned = cleaned.slice(3);
    } else if (cleaned.startsWith('91') && cleaned.length === 12) {
        cleaned = cleaned.slice(2);
    } else if (cleaned.startsWith('0') && cleaned.length === 11) {
        cleaned = cleaned.slice(1);
    }

    if (!/^[6-9]\d{9}$/.test(cleaned)) {
        return {
            valid: false,
            provided: true,
            value: cleaned,
            message: 'Please enter a valid 10-digit mobile number (starting with 6-9).'
        };
    }

    return { valid: true, provided: true, value: cleaned };
};
