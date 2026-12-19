import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { ArrowLeft, Cookie, CheckCircle2 } from 'lucide-react';

/**
 * CookiePolicyPage — Essential & Analytics Cookie Disclosures
 * Route: /cookie-policy
 */
const CookiePolicyPage = () => {
    const navigate = useNavigate();
    const [consentState, setConsentState] = useState(
        () => (typeof window !== 'undefined' ? localStorage.getItem('cookieConsent') : null)
    );

    const updateConsent = (choice) => {
        localStorage.setItem('cookieConsent', choice);
        setConsentState(choice);
        window.dispatchEvent(new CustomEvent('weechat:cookie-consent', { detail: choice }));
    };

    return (
        <div className="min-h-screen bg-[#F5F5F7] text-[#1D1D1F] font-sans antialiased flex flex-col">
            <header className="sticky top-0 z-40 backdrop-blur-xl bg-white/85 border-b border-neutral-200/80">
                <div className="max-w-5xl mx-auto px-6 h-14 flex items-center justify-between">
                    <button
                        type="button"
                        onClick={() => navigate('/')}
                        className="flex items-center gap-2 cursor-pointer group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black rounded-lg"
                    >
                        <img
                            src="/wizz-me-logo.png"
                            alt="Wizz-Me Logo"
                            className="w-6 h-6 rounded-lg object-cover group-hover:scale-105 transition-transform"
                        />
                        <span className="text-sm font-semibold tracking-tight text-[#1D1D1F]">
                            Wizz-Me Legal
                        </span>
                    </button>

                    <button
                        type="button"
                        onClick={() => navigate('/')}
                        className="text-xs font-semibold text-neutral-700 hover:text-black transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Back to Home</span>
                    </button>
                </div>
            </header>

            <main className="flex-1 py-16 px-6 max-w-4xl mx-auto w-full text-left space-y-8">
                <div className="border-b border-neutral-200/80 pb-6">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 text-amber-800 text-xs font-bold uppercase tracking-wider mb-4 border border-amber-200">
                        <Cookie className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Cookie Disclosures</span>
                    </div>
                    <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#1D1D1F]">
                        Cookie Policy
                    </h1>
                    <p className="text-xs sm:text-sm text-neutral-600 mt-2">
                        Last Updated: December 19, 2026 • Wizz-Me Inc.
                    </p>
                </div>

                {/* Essential Cookies */}
                <section className="bg-white p-6 sm:p-8 rounded-3xl border border-neutral-200/80 shadow-xs space-y-3">
                    <h2 className="text-xl font-bold text-neutral-900">1. Essential cookies</h2>
                    <p className="text-sm text-neutral-700 leading-relaxed">
                        Used for authentication and session management. Required for the app to function.
                    </p>
                    <p className="text-xs text-neutral-600 leading-relaxed">
                        Because authentication tokens are required to keep your account signed in securely and prevent CSRF attacks, essential cookies remain active even if you reject optional cookies.
                    </p>
                </section>

                {/* Analytics Cookies */}
                <section className="bg-white p-6 sm:p-8 rounded-3xl border border-neutral-200/80 shadow-xs space-y-3">
                    <h2 className="text-xl font-bold text-neutral-900">2. Analytics cookies</h2>
                    <p className="text-sm text-neutral-700 leading-relaxed">
                        Used to understand how visitors use our site.
                    </p>
                    <p className="text-xs text-neutral-600 leading-relaxed">
                        Optional analytics remain disabled unless you click <strong>Accept</strong> on our cookie banner. You can change your preference below at any time.
                    </p>
                </section>

                {/* Cookie Table */}
                <section className="bg-white rounded-3xl border border-neutral-200/80 shadow-xs overflow-hidden">
                    <div className="p-6 border-b border-neutral-100">
                        <h2 className="text-xl font-bold text-neutral-900">Cookies &amp; Local Storage Used</h2>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs sm:text-sm">
                            <thead>
                                <tr className="bg-neutral-50 border-b border-neutral-200 text-neutral-900">
                                    <th scope="col" className="p-4 font-bold">Cookie name</th>
                                    <th scope="col" className="p-4 font-bold">Purpose</th>
                                    <th scope="col" className="p-4 font-bold">Duration</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-neutral-100 text-neutral-700">
                                <tr>
                                    <td className="p-4 font-mono text-xs font-semibold text-neutral-900">accessToken</td>
                                    <td className="p-4">Essential — HTTP-only JWT cookie for session authentication and security.</td>
                                    <td className="p-4">15 minutes</td>
                                </tr>
                                <tr>
                                    <td className="p-4 font-mono text-xs font-semibold text-neutral-900">refreshToken</td>
                                    <td className="p-4">Essential — HTTP-only session refresh cookie to keep you signed in.</td>
                                    <td className="p-4">7 days</td>
                                </tr>
                                <tr>
                                    <td className="p-4 font-mono text-xs font-semibold text-neutral-900">cookieConsent</td>
                                    <td className="p-4">Essential Preference — Stores your &quot;accepted&quot; or &quot;rejected&quot; choice in browser storage.</td>
                                    <td className="p-4">Persistent (until cleared)</td>
                                </tr>
                                <tr>
                                    <td className="p-4 font-mono text-xs font-semibold text-neutral-900">_analytics_opt_in</td>
                                    <td className="p-4">Analytics — Used to understand how visitors use our site (disabled when Rejected).</td>
                                    <td className="p-4">Session / Disabled if rejected</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </section>

                {/* Manage Preference */}
                <section className="bg-white p-6 sm:p-8 rounded-3xl border border-neutral-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h2 className="text-base font-bold text-neutral-900">Your Current Cookie Preference</h2>
                        <p className="text-xs text-neutral-600 mt-1 flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                            <span>
                                Status:{' '}
                                <strong className="uppercase">{consentState || 'Not set yet'}</strong>
                            </span>
                        </p>
                    </div>
                    <div className="flex gap-2.5">
                        <button
                            type="button"
                            onClick={() => updateConsent('rejected')}
                            className="px-4 py-2 rounded-full border border-neutral-300 text-xs font-semibold text-neutral-800 hover:bg-neutral-100 cursor-pointer"
                        >
                            Reject Non-Essential
                        </button>
                        <button
                            type="button"
                            onClick={() => updateConsent('accepted')}
                            className="px-4 py-2 rounded-full bg-[#1D1D1F] text-white text-xs font-semibold hover:bg-neutral-800 cursor-pointer"
                        >
                            Accept All
                        </button>
                    </div>
                </section>
            </main>

            <footer className="border-t border-neutral-200 py-8 bg-white text-center text-xs text-neutral-600">
                <div className="max-w-4xl mx-auto px-6 flex flex-col sm:flex-row justify-between items-center gap-3">
                    <span>© {new Date().getFullYear()} Wizz-Me Inc. • Support: support@wizz-me.app</span>
                    <div className="flex gap-4">
                        <button type="button" onClick={() => navigate('/privacy')} className="hover:text-black cursor-pointer">Privacy Policy</button>
                        <button type="button" onClick={() => navigate('/terms')} className="hover:text-black cursor-pointer">Terms of Service</button>
                        <button type="button" onClick={() => navigate('/refund-policy')} className="hover:text-black cursor-pointer">Refund Policy</button>
                        <button type="button" onClick={() => navigate('/data-deletion')} className="hover:text-black cursor-pointer">Data Deletion</button>
                    </div>
                </div>
            </footer>
        </div>
    );
};

export default CookiePolicyPage;
