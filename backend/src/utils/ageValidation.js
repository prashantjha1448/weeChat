/**
 * Age & Consent Validation Utility (Backend)
 * Enforces exact validation order:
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
 * Parse DOB string/Date safely into calendar year/month/day and compute age.
 */
export const calculateAgeFromDob = (dobInput) => {
    if (!dobInput) return null;

    let birthYear;
    let birthMonth;
    let birthDay;
    let parsedDate;

    if (typeof dobInput === 'string') {
        const trimmed = dobInput.trim();
        const ymdMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
        if (ymdMatch) {
            birthYear = Number(ymdMatch[1]);
            birthMonth = Number(ymdMatch[2]);
            birthDay = Number(ymdMatch[3]);
            parsedDate = new Date(Date.UTC(birthYear, birthMonth - 1, birthDay));
            if (
                parsedDate.getUTCFullYear() !== birthYear ||
                parsedDate.getUTCMonth() !== birthMonth - 1 ||
                parsedDate.getUTCDate() !== birthDay
            ) {
                return null;
            }
        } else {
            parsedDate = new Date(trimmed);
            if (Number.isNaN(parsedDate.getTime())) return null;
            birthYear = parsedDate.getUTCFullYear();
            birthMonth = parsedDate.getUTCMonth() + 1;
            birthDay = parsedDate.getUTCDate();
        }
    } else if (dobInput instanceof Date) {
        if (Number.isNaN(dobInput.getTime())) return null;
        parsedDate = dobInput;
        birthYear = dobInput.getUTCFullYear();
        birthMonth = dobInput.getUTCMonth() + 1;
        birthDay = dobInput.getUTCDate();
    } else {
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

    return {
        parsedDob: parsedDate,
        age,
        isFuture
    };
};

/**
 * Validate DOB, >= 18 age check, and Terms/Privacy consent in strict order.
 */
export const validateAgeAndConsent = ({ dob, ageConsentAccepted } = {}, { requireConsent = true } = {}) => {
    if (!dob || (typeof dob === 'string' && !dob.trim())) {
        return {
            valid: false,
            field: 'dob',
            message: AGE_CONSENT_ERRORS.DOB_REQUIRED
        };
    }

    const ageResult = calculateAgeFromDob(dob);
    if (!ageResult || ageResult.isFuture || ageResult.age < 18 || ageResult.age > 120) {
        return {
            valid: false,
            field: 'dob',
            message: AGE_CONSENT_ERRORS.UNDER_18
        };
    }

    const consentGiven = ageConsentAccepted === true || ageConsentAccepted === 'true';
    if (requireConsent && !consentGiven) {
        return {
            valid: false,
            field: 'ageConsentAccepted',
            message: AGE_CONSENT_ERRORS.CONSENT_REQUIRED
        };
    }

    return {
        valid: true,
        parsedDob: ageResult.parsedDob,
        age: ageResult.age
    };
};
