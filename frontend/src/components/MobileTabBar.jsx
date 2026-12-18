import React from 'react';
import { useLocation, useNavigate } from 'react-router';
import { Home, Globe, Tv, MessageSquare, User } from 'lucide-react';
import { isNavActive } from '../constants/navigation';

const MobileTabBar = () => {
    const location = useLocation();
    const navigate = useNavigate();

    const tabs = [
        { name: 'Home', path: '/home', icon: Home },
        { name: 'Random', path: '/home/match', icon: Globe },
        { name: 'Rooms', path: '/home/rooms', icon: Tv },
        { name: 'Messages', path: '/home/history', icon: MessageSquare },
        { name: 'Profile', path: '/home/profile', icon: User }
    ];

    return (
        <nav
            aria-label="Mobile Bottom Navigation"
            className="fixed bottom-0 left-0 right-0 z-40 lg:hidden backdrop-blur-xl bg-white/90 border-t border-neutral-200/80 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] flex items-center justify-around font-sans"
        >
            {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = isNavActive(location.pathname, tab.path);
                return (
                    <button
                        key={tab.name}
                        type="button"
                        onClick={() => navigate(tab.path)}
                        aria-current={active ? 'page' : undefined}
                        className={`min-h-[48px] min-w-[56px] flex flex-col items-center justify-center gap-0.5 px-2 py-1 rounded-xl transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black ${
                            active
                                ? 'text-[#1D1D1F] font-bold'
                                : 'text-[#52525B] font-medium hover:text-[#1D1D1F]'
                        }`}
                    >
                        <Icon className={`w-5 h-5 ${active ? 'text-[#0071E3]' : ''}`} />
                        <span className="text-[10px] tracking-tight">{tab.name}</span>
                    </button>
                );
            })}
        </nav>
    );
};

export default MobileTabBar;
