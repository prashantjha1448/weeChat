import React, { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useSelector } from 'react-redux';
import {
    ChevronDown,
    User,
    Settings,
    LogOut,
    Shield,
    ShieldCheck
} from 'lucide-react';
import { EXPLORE_NAV, PERSONAL_NAV, isNavActive } from '../constants/navigation';
import { useAuthentication } from '../hooks/auth.hooks';

/**
 * DesktopSidebar — Persistent 240px left navigation matching Figma D01–D12 (Light Apple Glass palette)
 */
const DesktopSidebar = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const { user } = useSelector((state) => state.auth);
    const { profile } = useSelector((state) => state.profile);
    const { onLogoutSubmit } = useAuthentication();
    const [menuOpen, setMenuOpen] = useState(false);
    const accountRef = useRef(null);

    useEffect(() => {
        const handleOutside = (e) => {
            if (accountRef.current && !accountRef.current.contains(e.target)) {
                setMenuOpen(false);
            }
        };
        const handleKey = (e) => {
            if (menuOpen && e.key === 'Escape') setMenuOpen(false);
        };
        document.addEventListener('mousedown', handleOutside);
        window.addEventListener('keydown', handleKey);
        return () => {
            document.removeEventListener('mousedown', handleOutside);
            window.removeEventListener('keydown', handleKey);
        };
    }, [menuOpen]);

    const displayName = profile?.displayName || user?.name || 'Member';
    const avatarUrl = profile?.avatar || user?.avatar || '';
    const initial = displayName.charAt(0).toUpperCase();

    return (
        <aside
            aria-label="Primary Sidebar"
            className="hidden lg:flex flex-col justify-between w-[240px] shrink-0 h-screen sticky top-0 bg-white/90 backdrop-blur-xl border-r border-neutral-200/80 p-6 select-none z-30"
        >
            {/* Top Brand + Nav Groups */}
            <div className="flex flex-col min-h-0 overflow-y-auto">
                {/* Brand */}
                <button
                    type="button"
                    onClick={() => navigate('/home')}
                    className="flex items-center gap-2.5 h-[42px] text-left cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black rounded-xl"
                >
                    <div className="w-9 h-9 rounded-xl bg-neutral-100 border border-neutral-200/80 flex items-center justify-center overflow-hidden shrink-0 group-hover:scale-105 transition-transform">
                        <img
                            src="/wizz-me-logo.png"
                            alt="Wizz-Me Logo"
                            className="w-7 h-7 rounded-lg object-cover"
                        />
                    </div>
                    <span className="text-[22px] font-bold tracking-[-0.04em] text-[#1D1D1F]">
                        Wizz-Me
                    </span>
                </button>

                {/* Primary Navigation */}
                <nav className="flex flex-col gap-1.5 pt-8">
                    <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#636369]">
                        EXPLORE
                    </div>
                    {EXPLORE_NAV.map((item) => {
                        const Icon = item.icon;
                        const active = isNavActive(location.pathname, item.path);
                        return (
                            <button
                                key={item.key}
                                type="button"
                                onClick={() => navigate(item.path)}
                                aria-current={active ? 'page' : undefined}
                                className={`w-full h-[44px] px-3 rounded-[11px] flex items-center gap-2.5 text-[13px] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black ${
                                    active
                                        ? 'bg-[#F2F2F7] text-[#1D1D1F] font-bold border border-neutral-200/80 shadow-2xs'
                                        : 'text-[#52525B] font-medium hover:bg-neutral-100/70 hover:text-[#1D1D1F]'
                                }`}
                            >
                                <Icon className={`w-[18px] h-[18px] shrink-0 ${active ? 'text-[#0071E3]' : 'text-[#52525B]'}`} />
                                <span className="truncate">{item.label}</span>
                            </button>
                        );
                    })}

                    <div className="h-3" />

                    <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#636369]">
                        PERSONAL
                    </div>
                    {PERSONAL_NAV.map((item) => {
                        const Icon = item.icon;
                        const active = isNavActive(location.pathname, item.path);
                        return (
                            <button
                                key={item.key}
                                type="button"
                                onClick={() => navigate(item.path)}
                                aria-current={active ? 'page' : undefined}
                                className={`w-full h-[44px] px-3 rounded-[11px] flex items-center gap-2.5 text-[13px] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black ${
                                    active
                                        ? 'bg-[#F2F2F7] text-[#1D1D1F] font-bold border border-neutral-200/80 shadow-2xs'
                                        : 'text-[#52525B] font-medium hover:bg-neutral-100/70 hover:text-[#1D1D1F]'
                                }`}
                            >
                                <Icon className={`w-[18px] h-[18px] shrink-0 ${active ? 'text-[#0071E3]' : 'text-[#52525B]'}`} />
                                <span className="truncate">{item.label}</span>
                            </button>
                        );
                    })}
                </nav>

                {/* Community Safety Card */}
                <button
                    type="button"
                    onClick={() => navigate('/home/safety')}
                    className="mt-6 w-full text-left p-3.5 rounded-[14px] bg-[#F5F5F7] border border-neutral-200/80 hover:border-neutral-300 transition-all cursor-pointer flex flex-col gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black"
                >
                    <ShieldCheck className="w-[18px] h-[18px] text-[#0071E3]" />
                    <span className="text-xs font-bold text-[#1D1D1F]">Your space, your rules</span>
                    <span className="text-[11px] text-[#52525B] leading-snug">
                        Leave, block or report at any time.
                    </span>
                </button>
            </div>

            {/* Bottom Account Identity Card + Menu */}
            <div className="relative pt-4 border-t border-neutral-200/70" ref={accountRef}>
                {menuOpen && (
                    <div
                        role="menu"
                        className="absolute bottom-full left-0 right-0 mb-2 bg-white border border-neutral-200/90 rounded-2xl shadow-xl p-1.5 flex flex-col gap-0.5 z-50"
                    >
                        <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                                setMenuOpen(false);
                                navigate('/home/profile');
                            }}
                            className="w-full px-3 py-2 rounded-xl text-xs font-semibold text-[#1D1D1F] hover:bg-neutral-100 flex items-center gap-2 cursor-pointer text-left"
                        >
                            <User className="w-3.5 h-3.5 text-[#52525B]" />
                            My Profile
                        </button>
                        <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                                setMenuOpen(false);
                                navigate('/home/settings/account');
                            }}
                            className="w-full px-3 py-2 rounded-xl text-xs font-semibold text-[#1D1D1F] hover:bg-neutral-100 flex items-center gap-2 cursor-pointer text-left"
                        >
                            <Settings className="w-3.5 h-3.5 text-[#52525B]" />
                            Privacy &amp; Settings
                        </button>
                        {(user?.role === 'admin' || user?.role === 'moderator') && (
                            <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                    setMenuOpen(false);
                                    navigate('/home/admin');
                                }}
                                className="w-full px-3 py-2 rounded-xl text-xs font-semibold text-purple-700 hover:bg-purple-50 flex items-center gap-2 cursor-pointer text-left"
                            >
                                <Shield className="w-3.5 h-3.5" />
                                Admin Panel
                            </button>
                        )}
                        <div className="my-1 border-t border-neutral-100" />
                        <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                                setMenuOpen(false);
                                onLogoutSubmit();
                            }}
                            className="w-full px-3 py-2 rounded-xl text-xs font-semibold text-red-600 hover:bg-red-50 flex items-center gap-2 cursor-pointer text-left"
                        >
                            <LogOut className="w-3.5 h-3.5" />
                            Sign out
                        </button>
                    </div>
                )}

                <button
                    type="button"
                    onClick={() => setMenuOpen((prev) => !prev)}
                    aria-expanded={menuOpen}
                    aria-label="Account menu"
                    className="w-full flex items-center gap-2.5 p-1.5 rounded-xl hover:bg-neutral-100/80 transition-colors cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black"
                >
                    <div className="w-9 h-9 rounded-full bg-[#1D1D1F] text-white font-bold text-sm flex items-center justify-center overflow-hidden shrink-0 border border-black/[0.08]">
                        {avatarUrl ? (
                            <img
                                src={avatarUrl}
                                alt={displayName ? `${displayName}'s avatar` : 'User avatar'}
                                className="w-full h-full object-cover"
                            />
                        ) : (
                            initial
                        )}
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-[#1D1D1F] truncate">{displayName}</p>
                        <p className="text-[11px] font-medium text-emerald-700">Available</p>
                    </div>
                    <ChevronDown className={`w-4 h-4 text-[#52525B] transition-transform ${menuOpen ? 'rotate-180' : ''}`} />
                </button>
            </div>
        </aside>
    );
};

export default DesktopSidebar;
