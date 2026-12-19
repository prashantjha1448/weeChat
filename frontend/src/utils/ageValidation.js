/**
 * Age & Consent Validation Utility (Frontend)
 * Exact validation order:
 * 1. Check DOB is not empty
 * 2. Check Age >= 18 (and not a future date)
 * 3. Check ageConsentAccepted === true
 */

export const AGE_CONSENT_ERRORS = {
    DOB_REQUIRED: 'Please enter your date of birth.',
    UNDER_18: 'You must be at least 18 years old to use Wizz-Me.',
    CONSENT_REQUIRED: 'You must accept the Terms & Privacy Policy to continue.'
};

/**
 * Returns local calendar today's date in YYYY-MM-DD format for <input type="date" max={...}>
 */
export const getTodayDateString = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

/**
 * Calculate age from YYYY-MM-DD string using exact calendar year/month/day comparison.
 */
export const calculateAgeFromDob = (dobStr) => {
    if (!dobStr || typeof dobStr !== 'string') return null;

    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dobStr.trim());
    if (!match) return null;

    const birthYear = Number(match[1]);
    const birthMonth = Number(match[2]);
    const birthDay = Number(match[3]);

    const probe = new Date(Date.UTC(birthYear, birthMonth - 1, birthDay));
    if (
        probe.getUTCFullYear() !== birthYear ||
        probe.getUTCMonth() !== birthMonth - 1 ||
        probe.getUTCDate() !== birthDay
    ) {
        return null;
    }

    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;
    const currentDay = now.getDate();

    const isFuture =
        birthYear > currentYear ||
        (birthYear === currentYear && birthMonth > currentMonth) ||
        (birthYear === currentYear && birthMonth === currentMonth && birthDay > currentDay);

    let age = currentYear - birthYear;
    if (currentMonth < birthMonth || (currentMonth === birthMonth && currentDay < birthDay)) {
        age = age - 1;
    }

    return { age, isFuture };
};

/**
 * Validate DOB, >= 18 age check, and consent checkbox in strict order.
 */
export const validateAgeAndConsent = ({ dob, ageConsentAccepted } = {}) => {
    if (!dob || (typeof dob === 'string' && !dob.trim())) {
        return {
            valid: false,
            field: 'dob',
            message: AGE_CONSENT_ERRORS.DOB_REQUIRED
        };
    }

    const result = calculateAgeFromDob(dob);
    if (!result || result.isFuture || result.age < 18 || result.age > 120) {
        return {
            valid: false,
            field: 'dob',
            message: AGE_CONSENT_ERRORS.UNDER_18
        };
    }

    if (ageConsentAccepted !== true) {
        return {
            valid: false,
            field: 'ageConsentAccepted',
            message: AGE_CONSENT_ERRORS.CONSENT_REQUIRED
        };
    }

    return { valid: true, age: result.age };
};

/**
 * Determines whether an authenticated user still needs to provide DOB + 18+ consent
 * (primarily after Google OAuth signup when dob/consent is missing).
 */
export const needsUserAgeConsent = (user) => {
    if (!user) return false;
    if (!user.dob) return true;
    if (user.googleId && !user.ageConsentAccepted) return true;
    return false;
};
