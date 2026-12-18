import React from 'react';
import { Link, useNavigate } from 'react-router';
import { Shield, Flag, Ban, LifeBuoy, Camera, FileCheck, AlertTriangle } from 'lucide-react';

/**
 * SafetyCenterPage (D12 · Safety Center)
 * Dedicated Trust & Safety hub matching Figma D12 structure in Light Apple Glass styling.
 */
const SafetyCenterPage = () => {
    const navigate = useNavigate();

    return (
        <div className="w-full py-2 sm:py-4 pb-20 sm:pb-8 flex flex-col gap-6 font-sans text-left">
            {/* Hero Safety Banner (D12) */}
            <section className="relative overflow-hidden rounded-3xl bg-white border border-black/[0.08] p-6 sm:p-10 shadow-[0_8px_30px_rgba(0,0,0,0.04)]">
                <div className="max-w-2xl">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-bold uppercase tracking-[0.12em] text-emerald-700">
                        <Shield className="w-3.5 h-3.5" />
                        <span>TRUST &amp; SAFETY / 18+</span>
                    </div>

                    <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#1D1D1F] mt-3">
                        You&apos;re in control
                    </h1>
                    <p className="text-sm sm:text-base text-[#52525B] mt-2 leading-relaxed">
                        Leave, block, or report at any time. Every report immediately disconnects the call and prevents future matching with that person.
                    </p>

                    <div className="mt-6 flex flex-wrap items-center gap-3">
                        <button
                            type="button"
                            onClick={() => navigate('/home/settings/privacy/reports')}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1D1D1F] hover:bg-black text-white text-xs sm:text-sm font-semibold transition-all cursor-pointer min-h-[42px]"
                        >
                            <Flag className="w-4 h-4" />
                            <span>View or track reports</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => navigate('/home/settings/privacy/blocked')}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[#1D1D1F] border border-black/[0.08] text-xs sm:text-sm font-semibold transition-all cursor-pointer min-h-[42px]"
                        >
                            <Ban className="w-4 h-4 text-rose-600" />
                            <span>Blocked accounts</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => navigate('/home/settings/help/tickets')}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white hover:bg-[#F2F2F7] text-[#1D1D1F] border border-black/[0.08] text-xs sm:text-sm font-semibold transition-all cursor-pointer min-h-[42px]"
                        >
                            <LifeBuoy className="w-4 h-4 text-[#0071E3]" />
                            <span>Contact support</span>
                        </button>
                    </div>
                </div>
            </section>

            {/* 3-Column Safety Principles Grid (D12) */}
            <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {/* 01 / EXPECTATIONS */}
                <article className="rounded-3xl bg-white border border-black/[0.08] p-6 shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex flex-col justify-between gap-4">
                    <div>
                        <div className="flex items-center justify-between gap-2 mb-3">
                            <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#52525B]">
                                01 / EXPECTATIONS
                            </span>
                            <div className="w-9 h-9 rounded-2xl bg-[#F2F2F7] flex items-center justify-center text-[#1D1D1F]">
                                <FileCheck className="w-4 h-4" />
                            </div>
                        </div>
                        <h2 className="text-lg font-bold text-[#1D1D1F]">18+ &amp; respectful conduct</h2>
                        <p className="text-xs sm:text-sm text-[#52525B] mt-2 leading-relaxed">
                            weeChat is strictly for adults 18 and older. Harassment, hate speech, non-consensual nudity, scams, and underage accounts are zero-tolerance violations.
                        </p>
                    </div>

                    <div className="pt-3 border-t border-black/[0.06] flex flex-wrap gap-3 text-xs font-semibold">
                        <Link to="/terms" className="text-[#0071E3] hover:underline">
                            Community terms →
                        </Link>
                        <Link to="/child-safety" className="text-[#1D1D1F] hover:underline">
                            CSAE policy →
                        </Link>
                    </div>
                </article>

                {/* 02 / DEVICE CONTROL */}
                <article className="rounded-3xl bg-white border border-black/[0.08] p-6 shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex flex-col justify-between gap-4">
                    <div>
                        <div className="flex items-center justify-between gap-2 mb-3">
                            <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#52525B]">
                                02 / DEVICE CONTROL
                            </span>
                            <div className="w-9 h-9 rounded-2xl bg-[#F2F2F7] flex items-center justify-center text-[#1D1D1F]">
                                <Camera className="w-4 h-4" />
                            </div>
                        </div>
                        <h2 className="text-lg font-bold text-[#1D1D1F]">Camera, mic &amp; privacy</h2>
                        <p className="text-xs sm:text-sm text-[#52525B] mt-2 leading-relaxed">
                            Preview your video before matching, mute or switch devices anytime, enable background blur, and disconnect from any 1:1 call or room with one tap.
                        </p>
                    </div>

                    <div className="pt-3 border-t border-black/[0.06] flex flex-wrap gap-3 text-xs font-semibold">
                        <Link to="/home/settings/privacy" className="text-[#0071E3] hover:underline">
                            Privacy settings →
                        </Link>
                        <Link to="/home/match" className="text-[#1D1D1F] hover:underline">
                            Test setup →
                        </Link>
                    </div>
                </article>

                {/* 03 / WHAT TO EXPECT */}
                <article className="rounded-3xl bg-white border border-black/[0.08] p-6 shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex flex-col justify-between gap-4">
                    <div>
                        <div className="flex items-center justify-between gap-2 mb-3">
                            <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#52525B]">
                                03 / WHAT TO EXPECT
                            </span>
                            <div className="w-9 h-9 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
                                <AlertTriangle className="w-4 h-4" />
                            </div>
                        </div>
                        <h2 className="text-lg font-bold text-[#1D1D1F]">Immediate protection &amp; review</h2>
                        <p className="text-xs sm:text-sm text-[#52525B] mt-2 leading-relaxed">
                            Submitting a report auto-disconnects the call and blocks both accounts permanently. Severe flags (such as underage reports) escalate immediately to priority safety review.
                        </p>
                    </div>

                    <div className="pt-3 border-t border-black/[0.06] flex flex-wrap gap-3 text-xs font-semibold">
                        <Link to="/privacy" className="text-[#0071E3] hover:underline">
                            Privacy policy →
                        </Link>
                        <Link to="/data-deletion" className="text-[#1D1D1F] hover:underline">
                            Data deletion →
                        </Link>
                    </div>
                </article>
            </section>
        </div>
    );
};

export default SafetyCenterPage;
