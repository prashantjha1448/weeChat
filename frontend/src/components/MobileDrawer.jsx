import React, { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useSelector } from 'react-redux';
import { X, ShieldCheck, User, Settings, LogOut } from 'lucide-react';
import { EXPLORE_NAV, PERSONAL_NAV, isNavActive } from '../constants/navigation';
import { useAuthentication } from '../hooks/auth.hooks';

/**
 * MobileDrawer — Accessible modal <dialog> Navigation Drawer matching Figma W04 (Light Apple Glass palette)
 * Follows Modern Web Guidance top-layer modal dialog behavior (focus, Esc dismiss, overscroll containment).
 */
const MobileDrawer = ({ isOpen, onClose }) => {
    const dialogRef = useRef(null);
    const location = useLocation();
    const navigate = useNavigate();
    const { user } = useSelector((state) => state.auth);
    const { profile } = useSelector((state) => state.profile);
    const { onLogoutSubmit } = useAuthentication();

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;

        if (isOpen && !dialog.open) {
            dialog.showModal();
        } else if (!isOpen && dialog.open) {
            dialog.close();
        }
    }, [isOpen]);

    const handleNavigate = (path) => {
        onClose();
        navigate(path);
    };

    const handleBackdropClick = (e) => {
        if (e.target === dialogRef.current) {
            onClose();
        }
    };

    const displayName = profile?.displayName || user?.name || 'Member';
    const avatarUrl = profile?.avatar || user?.avatar || '';
    const initial = displayName.charAt(0).toUpperCase();

    return (
        <dialog
            ref={dialogRef}
            onClose={onClose}
            onClick={handleBackdropClick}
            aria-label="Mobile Navigation Drawer"
            className="weechat-drawer m-0 p-0 bg-transparent max-w-none max-h-none w-full h-full backdrop:bg-black/40 backdrop:backdrop-blur-xs"
        >
            <div className="w-[min(290px,82vw)] h-[100svh] bg-white border-r border-neutral-200 flex flex-col justify-between p-5 shadow-2xl overflow-y-auto overscroll-contain">
                <div>
                    {/* Drawer Header */}
                    <div className="flex items-center justify-between pb-5 border-b border-neutral-200/80">
                        <button
                            type="button"
                            onClick={() => handleNavigate('/home')}
                            className="flex items-center gap-2.5 cursor-pointer text-left"
                        >
                            <img
                                src="/weechat-logo.png"
                                alt="Wizz-Me Logo"
                                className="w-8 h-8 rounded-xl object-cover border border-neutral-200"
                            />
                            <span className="text-lg font-bold tracking-tight text-[#1D1D1F]">Wizz-Me</span>
                        </button>
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Close navigation menu"
                            autoFocus
                            className="w-10 h-10 rounded-xl bg-neutral-100 text-[#52525B] hover:text-black flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Nav Links */}
                    <nav className="flex flex-col gap-1.5 pt-5">
                        <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#636369]">
                            EXPLORE
                        </p>
                        {EXPLORE_NAV.map((item) => {
                            const Icon = item.icon;
                            const active = isNavActive(location.pathname, item.path);
                            return (
                                <button
                                    key={item.key}
                                    type="button"
                                    onClick={() => handleNavigate(item.path)}
                                    className={`w-full min-h-[48px] px-3 rounded-xl flex items-center gap-3 text-sm transition-colors cursor-pointer ${
                                        active
                                            ? 'bg-[#F2F2F7] text-[#1D1D1F] font-bold border border-neutral-200/80'
                                            : 'text-[#52525B] font-medium hover:bg-neutral-100'
                                    }`}
                                >
                                    <Icon className={`w-5 h-5 shrink-0 ${active ? 'text-[#0071E3]' : 'text-[#52525B]'}`} />
                                    <span>{item.label}</span>
                                </button>
                            );
                        })}

                        <p className="px-3 pt-4 pb-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#636369]">
                            PERSONAL
                        </p>
                        {PERSONAL_NAV.map((item) => {
                            const Icon = item.icon;
                            const active = isNavActive(location.pathname, item.path);
                            return (
                                <button
                                    key={item.key}
                                    type="button"
                                    onClick={() => handleNavigate(item.path)}
                                    className={`w-full min-h-[48px] px-3 rounded-xl flex items-center gap-3 text-sm transition-colors cursor-pointer ${
                                        active
                                            ? 'bg-[#F2F2F7] text-[#1D1D1F] font-bold border border-neutral-200/80'
                                            : 'text-[#52525B] font-medium hover:bg-neutral-100'
                                    }`}
                                >
                                    <Icon className={`w-5 h-5 shrink-0 ${active ? 'text-[#0071E3]' : 'text-[#52525B]'}`} />
                                    <span>{item.label}</span>
                                </button>
                            );
                        })}

                        <button
                            type="button"
                            onClick={() => handleNavigate('/home/profile')}
                            className="w-full min-h-[48px] px-3 rounded-xl flex items-center gap-3 text-sm text-[#52525B] font-medium hover:bg-neutral-100 cursor-pointer"
                        >
                            <User className="w-5 h-5 shrink-0" />
                            <span>My Profile</span>
                        </button>
                    </nav>
                </div>

                {/* Footer Safety + Sign out */}
                <div className="pt-4 border-t border-neutral-200/80 space-y-3">
                    <button
                        type="button"
                        onClick={() => handleNavigate('/home/safety')}
                        className="w-full text-left p-3 rounded-2xl bg-[#F5F5F7] border border-neutral-200/80 flex items-center gap-2.5 cursor-pointer"
                    >
                        <ShieldCheck className="w-5 h-5 text-[#0071E3] shrink-0" />
                        <div className="min-w-0">
                            <p className="text-xs font-bold text-[#1D1D1F]">Your space, your rules</p>
                            <p className="text-[11px] text-[#52525B] truncate">Leave, block or report anytime.</p>
                        </div>
                    </button>

                    <div className="flex items-center justify-between gap-2 px-1">
                        <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-9 h-9 rounded-full bg-[#1D1D1F] text-white font-bold text-xs flex items-center justify-center overflow-hidden shrink-0 border border-black/[0.08]">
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
                            <div className="min-w-0">
                                <p className="text-xs font-bold text-[#1D1D1F] truncate">{displayName}</p>
                                <p className="text-[11px] text-emerald-700 font-medium">Available</p>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={() => {
                                onClose();
                                onLogoutSubmit();
                            }}
                            aria-label="Sign out"
                            className="p-2.5 rounded-xl bg-red-50 text-red-600 hover:bg-red-100 cursor-pointer"
                        >
                            <LogOut className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </div>
        </dialog>
    );
};

export default MobileDrawer;
