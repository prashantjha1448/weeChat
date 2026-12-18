import {
    Home,
    Globe,
    Tv,
    MessageSquare,
    UserCog,
    ShieldCheck
} from 'lucide-react';

export const EXPLORE_NAV = [
    { key: 'home', label: 'Home', path: '/home', icon: Home },
    { key: 'match', label: 'Random', path: '/home/match', icon: Globe },
    { key: 'rooms', label: 'Rooms', path: '/home/rooms', icon: Tv },
    { key: 'messages', label: 'Messages', path: '/home/history', icon: MessageSquare }
];

export const PERSONAL_NAV = [
    { key: 'profile-settings', label: 'Profile & settings', path: '/home/settings', icon: UserCog },
    { key: 'safety', label: 'Safety center', path: '/home/safety', icon: ShieldCheck }
];

export const isNavActive = (pathname, targetPath) => {
    if (targetPath === '/home') {
        return pathname === '/home' || pathname === '/home/';
    }
    if (targetPath === '/home/settings') {
        return pathname.startsWith('/home/settings') || pathname.startsWith('/home/profile');
    }
    if (targetPath === '/home/history') {
        return pathname.startsWith('/home/history') || pathname.startsWith('/home/messages');
    }
    return pathname === targetPath || pathname.startsWith(`${targetPath}/`);
};
