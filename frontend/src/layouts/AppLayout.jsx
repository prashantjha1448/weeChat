import React, { useState, useEffect } from 'react';
import { Outlet } from 'react-router';
import { useDispatch, useSelector } from 'react-redux';
import DesktopSidebar from '../components/DesktopSidebar';
import MobileDrawer from '../components/MobileDrawer';
import TopBar from '../components/TopBar';
import MobileTabBar from '../components/MobileTabBar';
import { fetchProfileApi } from '../services/profile.services';
import { setProfile } from '../states/profileSlice';
import { update_user_fields } from '../states/authSlice';

/**
 * AppLayout — Persistent 240px Desktop Sidebar + Responsive Mobile Drawer + Centered 1200px Shell
 * Also hydrates profile state once on entry so sidebar/mobile drawer always display the user's uploaded avatar.
 */
const AppLayout = () => {
    const [drawerOpen, setDrawerOpen] = useState(false);
    const dispatch = useDispatch();
    const { user } = useSelector((state) => state.auth);
    const { profile } = useSelector((state) => state.profile);

    useEffect(() => {
        let active = true;
        if (user && !profile) {
            fetchProfileApi()
                .then((res) => {
                    if (!active || !res?.data) return;
                    dispatch(setProfile(res.data));
                    if (res.data.avatar !== undefined || res.data.displayName) {
                        dispatch(update_user_fields({
                            ...(res.data.avatar !== undefined && { avatar: res.data.avatar }),
                            ...(res.data.displayName && { name: res.data.displayName })
                        }));
                    }
                })
                .catch(() => {
                    // Non-blocking profile preload
                });
        }
        return () => {
            active = false;
        };
    }, [user, profile, dispatch]);

    return (
        <div className="min-h-[100dvh] bg-[#F5F5F7] text-[#1D1D1F] font-sans antialiased flex selection:bg-[#1D1D1F] selection:text-white overflow-x-hidden">
            {/* Persistent 240px Desktop Sidebar */}
            <DesktopSidebar />

            {/* Accessible Mobile Navigation Drawer (hidden above lg) */}
            <MobileDrawer isOpen={drawerOpen} onClose={() => setDrawerOpen(false)} />

            {/* Right Main Viewport Area */}
            <div className="flex-1 min-w-0 flex flex-col min-h-[100dvh]">
                <TopBar onOpenDrawer={() => setDrawerOpen(true)} />

                <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-9 pb-24 lg:pb-10 pt-2 lg:pt-1">
                    <Outlet />
                </main>
            </div>

            {/* Responsive Mobile Bottom Tab Bar */}
            <MobileTabBar />
        </div>
    );
};

export default AppLayout;
