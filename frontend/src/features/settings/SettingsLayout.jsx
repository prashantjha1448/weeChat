import React from 'react';
import { useLocation, useNavigate, Outlet } from 'react-router';
import { Shield, Sliders, Video, Lock, Palette, HelpCircle, ChevronRight } from 'lucide-react';

const SettingsLayout = () => {
    const location = useLocation();
    const navigate = useNavigate();

    const currentPath = location.pathname;

    const navItems = [
        { key: 'account', label: 'Account & Security', path: '/home/settings/account', desc: 'Password, sessions & credentials', icon: Shield },
        { key: 'preferences', label: 'Match Preferences', path: '/home/settings/preferences', desc: 'Gender, age range, languages & location', icon: Sliders },
        { key: 'call', label: 'Call Settings', path: '/home/settings/call', desc: 'Camera, mic & live video preview', icon: Video },
        { key: 'privacy', label: 'Privacy & Safety', path: '/home/settings/privacy', desc: 'Visibility flags, blocked users & reports', icon: Lock },
        { key: 'appearance', label: 'Appearance & Language', path: '/home/settings/appearance', desc: 'Theme mode & display language', icon: Palette },
        { key: 'help', label: 'Help & Legal', path: '/home/settings/help', desc: 'Support center, tickets & legal terms', icon: HelpCircle }
    ];

    // Check if route is exact index /home/settings or /home/settings/
    const isIndex = currentPath === '/home/settings' || currentPath === '/home/settings/';

    return (
        <div className="w-full py-2 sm:py-4 pb-20 sm:pb-8 font-sans text-left selection:bg-[#1D1D1F] selection:text-white">
            <div className="flex flex-col md:flex-row gap-6 sm:gap-8 items-start">
                
                {/* Desktop Sidebar Navigation */}
                <aside className="w-full md:w-64 lg:w-72 shrink-0 hidden md:block sticky top-24">
                    <nav className="bg-white border border-black/[0.08] rounded-3xl p-2 shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex flex-col gap-1">
                        {navItems.map((item) => {
                            const IconComponent = item.icon;
                            const isActive = currentPath.startsWith(item.path);
                            return (
                                <button
                                    key={item.key}
                                    type="button"
                                    onClick={() => navigate(item.path)}
                                    className={`w-full text-left px-3 py-2.5 rounded-2xl transition-all duration-150 cursor-pointer flex items-center gap-3 ${
                                        isActive
                                            ? 'bg-[#F2F2F7] text-[#1D1D1F] font-semibold border border-black/[0.06]'
                                            : 'text-[#52525B] hover:text-[#1D1D1F] hover:bg-[#F5F5F7] font-medium border border-transparent'
                                    }`}
                                >
                                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                                        isActive ? 'bg-[#1D1D1F] text-white' : 'bg-[#F2F2F7] text-[#52525B]'
                                    }`}>
                                        <IconComponent className="w-4 h-4" />
                                    </div>

                                    <div className="flex flex-col min-w-0 pr-1">
                                        <span className="text-xs font-semibold tracking-tight truncate">{item.label}</span>
                                        <span className="text-[11px] text-[#52525B] font-normal truncate mt-0.5">
                                            {item.desc}
                                        </span>
                                    </div>
                                </button>
                            );
                        })}
                    </nav>
                </aside>

                {/* Main Settings Content Area */}
                <main className="flex-1 w-full min-w-0">
                    {/* On mobile index view: show category list if at /home/settings */}
                    {isIndex ? (
                        <div className="w-full flex flex-col gap-5 md:hidden">
                            <div className="mb-1">
                                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1D1D1F]">Settings</h1>
                                <p className="text-sm text-[#52525B] mt-1 font-normal">Select a category to manage settings</p>
                            </div>

                            <div className="bg-white rounded-3xl border border-black/[0.08] shadow-[0_4px_20px_rgba(0,0,0,0.03)] divide-y divide-black/[0.06] overflow-hidden">
                                {navItems.map((item) => {
                                    const IconComponent = item.icon;
                                    return (
                                        <button
                                            key={item.key}
                                            type="button"
                                            onClick={() => navigate(item.path)}
                                            className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-[#F5F5F7] active:bg-[#F2F2F7] transition-colors cursor-pointer"
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-xl bg-[#F2F2F7] flex items-center justify-center text-[#1D1D1F]">
                                                    <IconComponent className="w-4 h-4" />
                                                </div>
                                                <div>
                                                    <p className="text-sm font-semibold text-[#1D1D1F]">{item.label}</p>
                                                    <p className="text-xs text-[#52525B]">{item.desc}</p>
                                                </div>
                                            </div>
                                            <ChevronRight className="w-4 h-4 text-[#52525B] shrink-0" />
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    ) : null}

                    {/* Outlet for nested sub-routes */}
                    <div className={isIndex ? 'hidden md:block' : 'block'}>
                        <Outlet />
                    </div>
                </main>

            </div>
        </div>
    );
};

export default SettingsLayout;
