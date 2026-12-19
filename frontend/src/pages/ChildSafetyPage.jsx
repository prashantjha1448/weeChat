import { useNavigate } from 'react-router';
import { ArrowLeft, ShieldAlert, Flag, Lock, Mail } from 'lucide-react';

/**
 * ChildSafetyPage — Public CSAE Standards & Child Safety Policy (/child-safety)
 * Required public standards page for Google Play Child Safety Standards Compliance.
 */
const ChildSafetyPage = () => {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-[#F5F5F7] text-[#1D1D1F] font-sans antialiased">
            {/* Sticky Header */}
            <header className="sticky top-0 z-50 backdrop-blur-2xl bg-white/85 border-b border-neutral-200/80">
                <div className="max-w-4xl mx-auto px-6 h-16 flex items-center justify-between">
                    <button
                        type="button"
                        onClick={() => navigate('/')}
                        className="flex items-center gap-2 group cursor-pointer"
                    >
                        <img
                            src="/wizz-me-logo.png"
                            alt="Wizz-Me Logo"
                            className="w-6 h-6 rounded-lg object-cover group-hover:scale-105 transition-transform"
                        />
                        <span className="text-sm font-semibold tracking-tight text-neutral-900">Wizz-Me</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => navigate('/terms')}
                        className="flex items-center gap-1.5 text-xs font-semibold text-neutral-700 hover:text-black cursor-pointer transition-colors"
                    >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        Terms &amp; Community Guidelines
                    </button>
                </div>
            </header>

            <main className="max-w-3xl mx-auto px-6 py-14 sm:py-20 space-y-8">
                <div className="space-y-4">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-50 border border-red-200 text-red-700 text-xs font-bold uppercase tracking-wider">
                        <ShieldAlert className="w-3.5 h-3.5" />
                        Zero-Tolerance Safety Standards
                    </div>
                    <h1 className="text-4xl font-extrabold tracking-tight text-neutral-950">
                        Child Safety &amp; CSAE Policy
                    </h1>
                    <p className="text-sm text-[#52525B]">
                        Published by <strong>Wizz-Me Inc.</strong> • Last Updated: {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                    </p>
                </div>

                {/* Core CSAE Statement */}
                <section className="bg-white p-6 sm:p-8 rounded-3xl border border-red-200/80 shadow-xs space-y-4 text-sm text-neutral-800 leading-relaxed">
                    <h2 className="text-lg font-bold text-neutral-900">
                        Published Child Sexual Abuse and Exploitation (CSAE) Standards
                    </h2>
                    <p>
                        <strong>Wizz-Me Inc.</strong> has zero tolerance for Child Sexual Abuse and Exploitation (CSAE). We prohibit any content or behavior that sexually exploits, abuses, endangers, or grooms a child.
                    </p>
                    <p>
                        Users who violate this policy will be permanently banned and reported to the <strong>National Center for Missing &amp; Exploited Children (NCMEC)</strong> and relevant law enforcement authorities, including those in India under the <strong>POCSO Act, 2012</strong> and the Information Technology Act, 2000.
                    </p>
                    <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-900 text-xs sm:text-sm font-medium">
                        To report suspected CSAE, use the in-app <strong>Report</strong> button or email{' '}
                        <a href="mailto:support@wizz-me.app" className="underline font-bold">support@wizz-me.app</a>.
                    </div>
                </section>

                {/* Enforcement & Safeguards */}
                <section className="bg-white p-6 sm:p-8 rounded-3xl border border-neutral-200/80 shadow-xs space-y-4 text-sm text-neutral-800 leading-relaxed">
                    <h2 className="text-lg font-bold text-neutral-900 flex items-center gap-2">
                        <Lock className="w-4 h-4 text-neutral-900" />
                        <span>Age Restrictions &amp; Platform Safeguards</span>
                    </h2>
                    <ul className="list-disc pl-5 space-y-2 text-neutral-700">
                        <li>
                            <strong>Strict 18+ Policy:</strong> Wizz-Me is restricted strictly to adults aged 18 and older. Account creation requires date-of-birth verification and explicit age consent on both web forms and Google OAuth sign-ups, enforced server-side.
                        </li>
                        <li>
                            <strong>Immediate Match Disconnect &amp; Auto-Suspension:</strong> Selecting <em>&quot;Underage user&quot;</em> or <em>&quot;Nudity or sexual content&quot;</em> in the in-app Report modal immediately disconnects the call, permanently blocks future matchmaking between the parties, places the reported account under immediate suspension, and prioritizes the report at the top of the moderation queue.
                        </li>
                        <li>
                            <strong>Evidence Preservation:</strong> Incident reports and associated call-session metadata are preserved for moderation review and lawful escalation even if a reported user attempts to delete their account.
                        </li>
                    </ul>
                </section>

                {/* Reporting & Point of Contact */}
                <section className="bg-white p-6 sm:p-8 rounded-3xl border border-neutral-200/80 shadow-xs space-y-4 text-sm text-neutral-800 leading-relaxed">
                    <h2 className="text-lg font-bold text-neutral-900 flex items-center gap-2">
                        <Flag className="w-4 h-4 text-rose-600" />
                        <span>In-App Reporting &amp; Child Safety Contact</span>
                    </h2>
                    <p>
                        Every 1-on-1 video call screen includes an accessible <strong>Report</strong> button and <strong>Block</strong> button. Reports submitted under child-safety categories are flagged as critical priority for urgent review by our Trust &amp; Safety team.
                    </p>
                    <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-200/70 text-xs sm:text-sm text-neutral-700 space-y-1.5">
                        <p><strong>Organization:</strong> Wizz-Me Inc.</p>
                        <p className="flex items-center gap-1.5">
                            <Mail className="w-3.5 h-3.5 text-neutral-500" />
                            <span>
                                <strong>Child Safety &amp; CSAE Contact:</strong>{' '}
                                <a href="mailto:support@wizz-me.app" className="text-blue-700 underline font-medium">
                                    support@wizz-me.app
                                </a>
                            </span>
                        </p>
                        <p><strong>Jurisdiction:</strong> New Delhi, India (Governing Law: Laws of India, including POCSO Act, 2012)</p>
                    </div>
                </section>
            </main>

            <footer className="border-t border-neutral-200 py-10 bg-white text-center text-xs text-neutral-600">
                <div className="max-w-4xl mx-auto px-6 flex flex-col sm:flex-row justify-between items-center gap-4">
                    <span>© {new Date().getFullYear()} Wizz-Me Inc. • support@wizz-me.app</span>
                    <div className="flex flex-wrap justify-center gap-4">
                        <button type="button" onClick={() => navigate('/')} className="hover:text-black cursor-pointer">Home</button>
                        <span>•</span>
                        <button type="button" onClick={() => navigate('/terms')} className="hover:text-black cursor-pointer">Terms of Service</button>
                        <span>•</span>
                        <button type="button" onClick={() => navigate('/privacy')} className="hover:text-black cursor-pointer">Privacy Policy</button>
                        <span>•</span>
                        <button type="button" onClick={() => navigate('/data-deletion')} className="hover:text-black cursor-pointer">Data Deletion</button>
                    </div>
                </div>
            </footer>
        </div>
    );
};

export default ChildSafetyPage;
