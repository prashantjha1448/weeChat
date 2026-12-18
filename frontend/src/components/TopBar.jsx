import React from 'react';
import { useLocation, useNavigate } from 'react-router';
import { Menu } from 'lucide-react';

const getBreadcrumb = (pathname) => {
    if (pathname === '/home' || pathname === '/home/') return ['Explore', 'Home'];
    if (pathname.startsWith('/home/match')) return ['Explore', 'Random'];
    if (pathname.startsWith('/home/rooms/create')) return ['Explore', 'Create a room'];
    if (pathname.startsWith('/home/rooms/')) return ['Explore', 'Live room'];
    if (pathname.startsWith('/home/rooms')) return ['Explore', 'Rooms directory'];
    if (pathname.startsWith('/home/history') || pathname.startsWith('/home/messages')) return ['Explore', 'Messages'];
    if (pathname.startsWith('/home/profile')) return ['Personal', 'Profile'];
    if (pathname.startsWith('/home/settings/privacy')) return ['Personal', 'Privacy & account'];
    if (pathname.startsWith('/home/settings/preferences')) return ['Personal', 'Match preferences'];
    if (pathname.startsWith('/home/settings')) return ['Personal', 'Profile & settings'];
    if (pathname.startsWith('/home/safety')) return ['Personal', 'Safety center'];
    if (pathname.startsWith('/home/support')) return ['Personal', 'Support'];
    return ['Explore', 'Home'];
};

/**
 * TopBar — Desktop breadcrumb + mobile hamburger header matching Figma D01–D12 & W01–W03
 */
const TopBar = ({ onOpenDrawer }) => {
    const location = useLocation();
    const navigate = useNavigate();
    const [section, pageTitle] = getBreadcrumb(location.pathname);

    return (
        <header className="sticky top-0 z-20 backdrop-blur-xl bg-[#F5F5F7]/85 border-b border-neutral-200/70 lg:border-b-0">
            <div className="max-w-[1200px] mx-auto w-full px-4 sm:px-6 lg:px-9 h-14 lg:h-[72px] flex items-center justify-between gap-3">
                {/* Left: Mobile Menu + Brand OR Desktop Breadcrumb */}
                <div className="flex items-center gap-3 min-w-0">
                    <button
                        type="button"
                        onClick={onOpenDrawer}
                        aria-label="Open navigation menu"
                        className="lg:hidden w-10 h-10 rounded-xl bg-white border border-neutral-200/80 text-[#1D1D1F] flex items-center justify-center cursor-pointer shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black"
                    >
                        <Menu className="w-5 h-5" />
                    </button>

                    <button
                        type="button"
                        onClick={() => navigate('/home')}
                        className="lg:hidden flex items-center gap-2 cursor-pointer"
                    >
                        <img
                            src="/weechat-logo.png"
                            alt="weeChat Logo"
                            className="w-7 h-7 rounded-lg object-cover border border-neutral-200"
                        />
                        <span className="text-base font-bold tracking-tight text-[#1D1D1F]">weeChat</span>
                    </button>

                    {/* Desktop Breadcrumb */}
                    <div className="hidden lg:flex items-center gap-2 text-[13px]">
                        <span className="font-medium text-[#52525B]">{section}</span>
                        <span className="text-neutral-400">/</span>
                        <span className="font-semibold text-[#1D1D1F]">{pageTitle}</span>
                    </div>
                </div>

                {/* Right: Community online pill */}
                <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
                    <div className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-emerald-50 border border-emerald-200/80 text-[11px] font-semibold text-emerald-800">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                        <span>Community online</span>
                    </div>
                </div>
            </div>
        </header>
    );
};

export default TopBar;
