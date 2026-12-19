import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { ArrowLeft, Trash2, Mail, CheckCircle2 } from 'lucide-react';
import api from '../api/axios';

/**
 * DataDeletionPage — Public Logged-Out Data Deletion Request Page
 * Route: /data-deletion
 */
const DataDeletionPage = () => {
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [reason, setReason] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMsg('');

        if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
            setErrorMsg('Please enter the email address associated with your account.');
            return;
        }

        try {
            setSubmitting(true);
            await api.post('data-deletion', {
                email: email.trim(),
                reason: reason.trim()
            });
            setSubmitted(true);
        } catch (err) {
            setErrorMsg(err?.response?.data?.message || 'Unable to submit request. Please email support@wizz-me.app directly.');
        } finally {
            setSubmitting(false);
        }
    };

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

            <main className="flex-1 py-16 px-6 max-w-3xl mx-auto w-full text-left space-y-8">
                <div className="border-b border-neutral-200/80 pb-6">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-50 text-red-700 text-xs font-bold uppercase tracking-wider mb-4 border border-red-200">
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Privacy &amp; Erasure</span>
                    </div>
                    <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#1D1D1F]">
                        Request Data Deletion
                    </h1>
                </div>

                <section className="bg-white p-6 sm:p-8 rounded-3xl border border-neutral-200/80 shadow-xs space-y-4">
                    <p className="text-sm sm:text-base text-neutral-700 leading-relaxed">
                        If you no longer have access to your account but want your data deleted, email us at{' '}
                        <a
                            href="mailto:support@wizz-me.app?subject=Data%20Deletion%20Request"
                            className="font-semibold text-blue-700 underline hover:text-blue-900"
                        >
                            support@wizz-me.app
                        </a>{' '}
                        with the email address associated with your account. We will process your request within 30 days.
                    </p>

                    <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-200/70 text-xs sm:text-sm text-neutral-700 flex items-start gap-3">
                        <Mail className="w-4 h-4 text-neutral-700 mt-0.5 shrink-0" aria-hidden="true" />
                        <div>
                            <strong className="block text-neutral-900">Already signed in or have your password?</strong>
                            You can also delete your account immediately anytime inside{' '}
                            <button
                                type="button"
                                onClick={() => navigate('/home/settings/account')}
                                className="font-semibold text-blue-700 underline hover:text-blue-900 cursor-pointer"
                            >
                                Settings &rarr; Account &amp; Security &rarr; Delete account
                            </button>.
                        </div>
                    </div>
                </section>

                {/* Direct Deletion Request Form */}
                <section className="bg-white p-6 sm:p-8 rounded-3xl border border-neutral-200/80 shadow-xs">
                    <h2 className="text-lg font-bold text-neutral-900 mb-2">Submit a Deletion Request Online</h2>
                    <p className="text-xs sm:text-sm text-neutral-600 mb-5">
                        Alternatively, submit your account email below to log a formal data deletion request for our support team.
                    </p>

                    {submitted ? (
                        <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-start gap-3">
                            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                            <div className="text-xs sm:text-sm">
                                <strong className="block font-bold">Request Logged</strong>
                                We have received your data deletion request for <strong>{email}</strong> and will process it within 30 days.
                            </div>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} noValidate className="space-y-4">
                            <div>
                                <label htmlFor="deletion-email" className="block text-xs sm:text-sm font-semibold text-neutral-700 mb-1.5">
                                    Account Email Address
                                </label>
                                <input
                                    id="deletion-email"
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="you@example.com"
                                    className="w-full px-4 py-3 bg-neutral-50 border border-neutral-300 rounded-xl text-sm text-neutral-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-black"
                                />
                            </div>
                            <div>
                                <label htmlFor="deletion-reason" className="block text-xs sm:text-sm font-semibold text-neutral-700 mb-1.5">
                                    Additional notes (optional)
                                </label>
                                <textarea
                                    id="deletion-reason"
                                    rows={3}
                                    value={reason}
                                    onChange={(e) => setReason(e.target.value)}
                                    placeholder="Username or details to help verify your account..."
                                    className="w-full px-4 py-3 bg-neutral-50 border border-neutral-300 rounded-xl text-sm text-neutral-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-black resize-y"
                                />
                            </div>
                            {errorMsg && (
                                <p role="alert" className="text-xs text-red-600 font-medium">
                                    {errorMsg}
                                </p>
                            )}
                            <button
                                type="submit"
                                disabled={submitting}
                                className="px-6 py-3 rounded-full bg-[#1D1D1F] text-white text-xs sm:text-sm font-semibold hover:bg-neutral-800 transition-colors cursor-pointer disabled:opacity-60"
                            >
                                {submitting ? 'Submitting...' : 'Submit Deletion Request'}
                            </button>
                        </form>
                    )}
                </section>
            </main>

            <footer className="border-t border-neutral-200 py-8 bg-white text-center text-xs text-neutral-600">
                <div className="max-w-4xl mx-auto px-6 flex flex-col sm:flex-row justify-between items-center gap-3">
                    <span>© {new Date().getFullYear()} Wizz-Me Inc. • Support: support@wizz-me.app</span>
                    <div className="flex gap-4">
                        <button type="button" onClick={() => navigate('/privacy')} className="hover:text-black cursor-pointer">Privacy Policy</button>
                        <button type="button" onClick={() => navigate('/terms')} className="hover:text-black cursor-pointer">Terms of Service</button>
                        <button type="button" onClick={() => navigate('/cookie-policy')} className="hover:text-black cursor-pointer">Cookie Policy</button>
                    </div>
                </div>
            </footer>
        </div>
    );
};

export default DataDeletionPage;
