import React, { useState, useRef, useEffect } from 'react';
import { ShieldCheck, Calendar, LogOut } from 'lucide-react';
import { useAuthentication } from '../hooks/auth.hooks.js';
import { getTodayDateString, validateAgeAndConsent } from '../utils/ageValidation.js';

/**
 * AgeConsentModal — Mandatory 18+ DOB & Consent Gate for Google OAuth Users
 * Shown whenever an authenticated user does not have a verified DOB / consent recorded.
 */
const AgeConsentModal = ({ isOpen }) => {
    const { submitAgeConsent, onLogoutSubmit } = useAuthentication();
    const [dob, setDob] = useState('');
    const [ageConsentAccepted, setAgeConsentAccepted] = useState(false);
    const [fieldErrors, setFieldErrors] = useState({ dob: '', ageConsentAccepted: '' });
    const [serverError, setServerError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const dobInputRef = useRef(null);
    const consentInputRef = useRef(null);
    const todayStr = getTodayDateString();

    useEffect(() => {
        if (isOpen) {
            dobInputRef.current?.focus();
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const handleDobChange = (e) => {
        setDob(e.target.value);
        if (fieldErrors.dob) {
            setFieldErrors((prev) => ({ ...prev, dob: '' }));
        }
        if (serverError) setServerError('');
    };

    const handleConsentChange = (e) => {
        setAgeConsentAccepted(e.target.checked);
        if (fieldErrors.ageConsentAccepted) {
            setFieldErrors((prev) => ({ ...prev, ageConsentAccepted: '' }));
        }
        if (serverError) setServerError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setServerError('');

        const validation = validateAgeAndConsent({ dob, ageConsentAccepted });
        if (!validation.valid) {
            setFieldErrors({
                dob: validation.field === 'dob' ? validation.message : '',
                ageConsentAccepted: validation.field === 'ageConsentAccepted' ? validation.message : ''
            });
            if (validation.field === 'dob') {
                dobInputRef.current?.focus();
            } else {
                consentInputRef.current?.focus();
            }
            return;
        }

        try {
            setIsSubmitting(true);
            await submitAgeConsent({ dob, ageConsentAccepted: true });
        } catch (err) {
            setServerError(err?.response?.data?.message || 'Unable to save age confirmation.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-md"
            role="dialog"
            aria-modal="true"
            aria-labelledby="oauth-age-modal-title"
            aria-describedby="oauth-age-modal-subtext"
        >
            <div className="w-full max-w-md rounded-3xl bg-white border border-neutral-200/90 shadow-2xl p-6 sm:p-8 text-left text-[#1D1D1F]">
                <div className="flex items-center gap-3 mb-4">
                    <div className="w-11 h-11 rounded-2xl bg-[#1D1D1F] text-white flex items-center justify-center shrink-0 shadow-sm">
                        <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div>
                        <h2 id="oauth-age-modal-title" className="text-xl font-bold tracking-tight text-neutral-900">
                            Before you continue
                        </h2>
                        <p id="oauth-age-modal-subtext" className="text-xs sm:text-sm text-neutral-600 mt-0.5">
                            We need to confirm your age to use Wizz-Me.
                        </p>
                    </div>
                </div>

                <form onSubmit={handleSubmit} noValidate className="space-y-5 mt-5">
                    {/* Date of Birth */}
                    <div>
                        <label
                            htmlFor="oauth-age-dob"
                            className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-neutral-700 mb-2"
                        >
                            <Calendar className="w-4 h-4 text-neutral-500" aria-hidden="true" />
                            <span>Date of Birth</span>
                        </label>
                        <input
                            ref={dobInputRef}
                            id="oauth-age-dob"
                            name="dob"
                            type="date"
                            max={todayStr}
                            value={dob}
                            onChange={handleDobChange}
                            required
                            aria-invalid={Boolean(fieldErrors.dob)}
                            aria-describedby={fieldErrors.dob ? 'oauth-dob-error' : undefined}
                            className="w-full px-4 py-3.5 min-h-[48px] bg-neutral-50 border border-neutral-300 rounded-2xl text-base text-neutral-900 focus:bg-white focus:border-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black transition-all"
                        />
                        {fieldErrors.dob && (
                            <p id="oauth-dob-error" role="alert" className="text-xs sm:text-sm text-red-600 mt-1.5 font-medium">
                                {fieldErrors.dob}
                            </p>
                        )}
                    </div>

                    {/* 18+ & Legal Consent Checkbox */}
                    <div>
                        <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-neutral-50 border border-neutral-200/90">
                            <input
                                ref={consentInputRef}
                                id="oauth-age-consent"
                                name="ageConsentAccepted"
                                type="checkbox"
                                checked={ageConsentAccepted}
                                onChange={handleConsentChange}
                                aria-invalid={Boolean(fieldErrors.ageConsentAccepted)}
                                aria-describedby={fieldErrors.ageConsentAccepted ? 'oauth-consent-error' : undefined}
                                className="mt-0.5 w-5 h-5 rounded border-neutral-400 accent-black shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
                            />
                            <label
                                htmlFor="oauth-age-consent"
                                className="text-xs sm:text-sm text-neutral-700 leading-relaxed cursor-pointer select-none"
                            >
                                I confirm I am 18 years or older and I accept the{' '}
                                <a
                                    href="/terms"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="font-semibold text-[#1D1D1F] underline hover:text-black"
                                >
                                    Terms &amp; Conditions
                                </a>{' '}
                                and{' '}
                                <a
                                    href="/privacy"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="font-semibold text-[#1D1D1F] underline hover:text-black"
                                >
                                    Privacy Policy
                                </a>
                                .
                            </label>
                        </div>
                        {fieldErrors.ageConsentAccepted && (
                            <p id="oauth-consent-error" role="alert" className="text-xs sm:text-sm text-red-600 mt-1.5 font-medium">
                                {fieldErrors.ageConsentAccepted}
                            </p>
                        )}
                    </div>

                    {serverError && (
                        <p role="alert" className="text-xs sm:text-sm text-red-600 font-medium bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                            {serverError}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full py-3.5 min-h-[48px] rounded-full bg-black text-white text-sm sm:text-base font-semibold hover:bg-neutral-800 active:scale-[0.99] transition-all cursor-pointer shadow-lg shadow-black/10 disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                        {isSubmitting ? 'Saving...' : 'Continue'}
                    </button>

                    <div className="pt-1 flex justify-center">
                        <button
                            type="button"
                            onClick={onLogoutSubmit}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 hover:text-neutral-900 transition-colors cursor-pointer"
                        >
                            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Sign out and use a different account</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default AgeConsentModal;
