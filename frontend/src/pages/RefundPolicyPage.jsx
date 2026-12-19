import React from 'react';
import { useNavigate } from 'react-router';
import { ArrowLeft, ReceiptText, Building2 } from 'lucide-react';

/**
 * RefundPolicyPage — Free Service & Future Billing Policy + Business Details
 * Route: /refund-policy
 */
const RefundPolicyPage = () => {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-[#F5F5F7] text-[#1D1D1F] font-sans antialiased flex flex-col">
            <header className="sticky top-0 z-40 backdrop-blur-xl bg-white/85 border-b border-neutral-200/80">
                <div className="max-w-4xl mx-auto px-6 h-14 flex items-center justify-between">
                    <button
                        type="button"
                        onClick={() => navigate('/')}
                        className="flex items-center gap-2 cursor-pointer group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black rounded-lg"
                    >
                        <img
                            src="/weechat-logo.png"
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

            <main className="flex-1 py-16 px-6 max-w-3xl mx-auto w-full text-left space-y-8">
                <div className="border-b border-neutral-200/80 pb-6">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold uppercase tracking-wider mb-4 border border-emerald-200">
                        <ReceiptText className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Billing &amp; Refund Policy</span>
                    </div>
                    <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#1D1D1F]">
                        Refund Policy
                    </h1>
                    <p className="text-xs sm:text-sm text-neutral-600 mt-2">
                        Last Updated: December 19, 2026
                    </p>
                </div>

                <section className="bg-white p-6 sm:p-8 rounded-3xl border border-neutral-200/80 shadow-xs space-y-4">
                    <h2 className="text-lg font-bold text-neutral-900">Free Service &amp; Payment Terms</h2>
                    <p className="text-sm sm:text-base text-neutral-700 leading-relaxed">
                        Wizz-Me is currently offered free of charge. We do not process payments at this time. If paid plans are introduced in the future, this policy will be updated with applicable refund terms.
                    </p>
                </section>

                <section className="bg-white p-6 sm:p-8 rounded-3xl border border-neutral-200/80 shadow-xs space-y-3">
                    <h2 className="text-lg font-bold text-neutral-900 flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-neutral-700" aria-hidden="true" />
                        <span>Business &amp; Operator Details</span>
                    </h2>
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm text-neutral-700">
                        <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200/70">
                            <dt className="font-bold text-neutral-900">Business Name</dt>
                            <dd>Wizz-Me Inc.</dd>
                        </div>
                        <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200/70">
                            <dt className="font-bold text-neutral-900">Support Email</dt>
                            <dd>
                                <a href="mailto:support@weechat.app" className="text-blue-700 underline">
                                    support@weechat.app
                                </a>
                            </dd>
                        </div>
                        <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200/70">
                            <dt className="font-bold text-neutral-900">Operating Location</dt>
                            <dd>New Delhi, India</dd>
                        </div>
                        <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200/70">
                            <dt className="font-bold text-neutral-900">Governing Law</dt>
                            <dd>Laws of India (Jurisdiction: New Delhi)</dd>
                        </div>
                    </dl>
                </section>
            </main>

            <footer className="border-t border-neutral-200 py-8 bg-white text-center text-xs text-neutral-600">
                <div className="max-w-4xl mx-auto px-6 flex flex-col sm:flex-row justify-between items-center gap-3">
                    <span>© {new Date().getFullYear()} Wizz-Me Inc. • Support: support@weechat.app</span>
                    <div className="flex gap-4">
                        <button type="button" onClick={() => navigate('/privacy')} className="hover:text-black cursor-pointer">Privacy Policy</button>
                        <button type="button" onClick={() => navigate('/terms')} className="hover:text-black cursor-pointer">Terms of Service</button>
                        <button type="button" onClick={() => navigate('/cookie-policy')} className="hover:text-black cursor-pointer">Cookie Policy</button>
                        <button type="button" onClick={() => navigate('/data-deletion')} className="hover:text-black cursor-pointer">Data Deletion</button>
                    </div>
                </div>
            </footer>
        </div>
    );
};

export default RefundPolicyPage;
