import React from 'react';
import { Outlet, useNavigate } from 'react-router';
import { useSelector } from 'react-redux';
import AgeConsentModal from '../components/AgeConsentModal';
import { needsUserAgeConsent } from '../utils/ageValidation';

/**
 * AuthLayout — Minimalist Authentication Layout (Logo only top bar)
 */
const AuthLayout = () => {
    const navigate = useNavigate();
    const { isAuthenticated, user } = useSelector((state) => state.auth);
    const showAgeConsentModal = Boolean(isAuthenticated && needsUserAgeConsent(user));

    return (
        <div className="min-h-screen bg-[#F5F5F7] text-neutral-900 font-sans antialiased flex flex-col selection:bg-black selection:text-white">
            
            {/* Header with Logo Only */}
            <header className="h-16 px-6 sm:px-10 flex items-center justify-between border-b border-neutral-200/40 bg-[#F5F5F7]/80 backdrop-blur-xl sticky top-0 z-50">
                <button
                    type="button"
                    onClick={() => navigate('/')}
                    className="flex items-center gap-2 cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black rounded-full px-1"
                    aria-label="Wizz-Me home"
                >
                    <img src="/wizz-me-logo.png" alt="Wizz-Me Logo" className="w-6 h-6 rounded-lg object-cover group-hover:scale-105 transition-transform" />
                    <span className="text-base font-bold tracking-tight text-neutral-900 group-hover:text-black transition-colors">
                        Wizz-Me
                    </span>
                </button>
            </header>

            {/* Auth Page Content */}
            <main className="flex-1 flex items-center justify-center p-4 sm:p-8 md:p-12">
                <Outlet />
            </main>

            {/* Mandatory Age & Consent Modal after Google OAuth when DOB/consent is missing */}
            <AgeConsentModal isOpen={showAgeConsentModal} />
        </div>
    );
};

export default AuthLayout;
