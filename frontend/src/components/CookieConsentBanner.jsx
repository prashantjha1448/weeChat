import React, { useState, useEffect } from 'react';
import { Cookie } from 'lucide-react';

/**
 * CookieConsentBanner — Persistent Consent Gate until Accept or Reject is chosen
 * Essential auth cookies stay active; non-essential analytics stay off when rejected.
 */
const CookieConsentBanner = () => {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const saved = localStorage.getItem('cookieConsent');
        if (saved !== 'accepted' && saved !== 'rejected') {
            setVisible(true);
        }
    }, []);

    const handleChoice = (choice) => {
        localStorage.setItem('cookieConsent', choice);
        setVisible(false);
        window.dispatchEvent(new CustomEvent('weechat:cookie-consent', { detail: choice }));
    };

    if (!visible) return null;

    return (
        <aside
            aria-label="Cookie consent"
            className="fixed bottom-4 left-4 right-4 z-50 max-w-4xl mx-auto"
        >
            <div className="rounded-2xl bg-[#111216] text-white border border-neutral-800 shadow-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-left">
                <div className="flex items-start gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/25 text-amber-300 flex items-center justify-center shrink-0 mt-0.5">
                        <Cookie className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <div className="text-xs sm:text-sm leading-relaxed">
                        <p className="text-neutral-100 font-medium">
                            We use cookies to keep you signed in and improve your experience. By continuing, you agree to our{' '}
                            <a
                                href="/cookie-policy"
                                className="underline font-semibold text-white hover:text-neutral-200"
                            >
                                Cookie Policy
                            </a>
                            .
                        </p>
                        <p className="text-[11px] text-neutral-400 mt-1">
                            Essential authentication cookies are always required for login; rejecting disables optional analytics.
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0 w-full sm:w-auto justify-end">
                    <button
                        type="button"
                        onClick={() => handleChoice('rejected')}
                        className="px-4 py-2 rounded-full border border-neutral-600 text-neutral-200 hover:bg-neutral-800 text-xs font-semibold transition-colors cursor-pointer"
                    >
                        Reject
                    </button>
                    <button
                        type="button"
                        onClick={() => handleChoice('accepted')}
                        className="px-5 py-2 rounded-full bg-white text-[#1D1D1F] hover:bg-neutral-200 text-xs font-bold transition-colors cursor-pointer shadow-sm"
                    >
                        Accept
                    </button>
                </div>
            </div>
        </aside>
    );
};

export default CookieConsentBanner;
