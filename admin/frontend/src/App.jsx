import React, { useState, useEffect, useCallback } from 'react';
import {
    LayoutDashboard,
    Users,
    LifeBuoy,
    Globe,
    ShieldAlert,
    Lock,
    RefreshCw,
    LogOut,
    Radio,
    Trash2
} from 'lucide-react';
import { Toaster, toast } from 'sonner';
import OverviewTab from './components/OverviewTab.jsx';
import LocationTrafficTab from './components/LocationTrafficTab.jsx';
import UsersTab from './components/UsersTab.jsx';
import QueriesTab from './components/QueriesTab.jsx';
import SecurityAuditTab from './components/SecurityAuditTab.jsx';
import AdminLoginModal from './components/AdminLoginModal.jsx';
import {
    getAdminProfile,
    adminLogout,
    getAdminStats,
    broadcastAnnouncement,
    flushExpiredSessions
} from './api/admin.api.js';

/**
 * App — Wizz-Me Dedicated Admin Console
 * Clean sidebar navigation (icons + labels) backed by real-time MongoDB analytics.
 */
function App() {
    const [adminUser, setAdminUser] = useState(null);
    const [isLoginOpen, setIsLoginOpen] = useState(false);
    const [activeTab, setActiveTab] = useState('overview');
    const [stats, setStats] = useState(null);
    const [loadingStats, setLoadingStats] = useState(true);
    const [lastSyncedAt, setLastSyncedAt] = useState(null);

    // Broadcast Modal State
    const [isBroadcastOpen, setIsBroadcastOpen] = useState(false);
    const [broadcastTitle, setBroadcastTitle] = useState('');
    const [broadcastMsg, setBroadcastMsg] = useState('');
    const [broadcastPriority, setBroadcastPriority] = useState('normal');
    const [isBroadcasting, setIsBroadcasting] = useState(false);

    const loadStats = useCallback(async ({ silent = false } = {}) => {
        try {
            if (!silent) setLoadingStats(true);
            const data = await getAdminStats();
            setStats(data);
            setLastSyncedAt(new Date());
        } catch (err) {
            if (!silent) {
                console.error(err);
                toast.error('Failed to load real-time analytics', {
                    description: err.response?.data?.message || err.message
                });
            }
        } finally {
            if (!silent) setLoadingStats(false);
        }
    }, []);

    const checkAuth = useCallback(async () => {
        try {
            const profile = await getAdminProfile();
            if (profile) {
                setAdminUser(profile);
                loadStats();
            } else {
                setIsLoginOpen(true);
            }
        } catch (err) {
            console.log('No existing session detected in admin portal', err.message);
            setIsLoginOpen(true);
        }
    }, [loadStats]);

    useEffect(() => {
        checkAuth();
    }, [checkAuth]);

    // Real-time auto-polling every 15 seconds while authenticated
    useEffect(() => {
        if (!adminUser) return undefined;
        const interval = setInterval(() => {
            loadStats({ silent: true });
        }, 15000);
        return () => clearInterval(interval);
    }, [adminUser, loadStats]);

    const handleLogout = async () => {
        try {
            await adminLogout();
        } catch {
            // Ignore logout errors
        }
        localStorage.removeItem('admin_token');
        localStorage.removeItem('token');
        setAdminUser(null);
        setIsLoginOpen(true);
        toast.info('Signed out from Wizz-Me Admin');
    };

    const handleBroadcastSubmit = async (e) => {
        e.preventDefault();
        if (!broadcastTitle.trim() || !broadcastMsg.trim()) {
            toast.error('Please enter both announcement title and message');
            return;
        }
        try {
            setIsBroadcasting(true);
            await broadcastAnnouncement(broadcastTitle.trim(), broadcastMsg.trim(), broadcastPriority);
            toast.success('Platform announcement dispatched');
            setIsBroadcastOpen(false);
            setBroadcastTitle('');
            setBroadcastMsg('');
            loadStats();
        } catch (err) {
            toast.error(err.response?.data?.message || err.message || 'Broadcast failed');
        } finally {
            setIsBroadcasting(false);
        }
    };

    const handleFlushSessions = async () => {
        if (!window.confirm('Purge all expired and revoked sessions from MongoDB? Active valid sessions will not be affected.')) return;
        try {
            const res = await flushExpiredSessions();
            toast.success(res.message || 'Expired sessions purged');
            loadStats();
        } catch (err) {
            toast.error(err.response?.data?.message || err.message || 'Failed to flush sessions');
        }
    };

    const navSections = [
        { id: 'overview', label: 'Dashboard & Analytics', icon: LayoutDashboard },
        { id: 'locations', label: 'Location & Traffic', icon: Globe, badge: stats?.activeUsersNow ? `${stats.activeUsersNow} live` : null },
        { id: 'users', label: 'Client Management', icon: Users, badge: stats?.totalUsers ?? null },
        { id: 'queries', label: 'Client Queries', icon: LifeBuoy, badge: stats?.openQueries ? `${stats.openQueries} open` : null },
        { id: 'reports', label: 'Safety & Reports', icon: ShieldAlert, badge: stats?.pendingReports ? `${stats.pendingReports}` : null },
        { id: 'security', label: 'Security & Audit', icon: Lock }
    ];

    const dbHealth = stats?.systemHealth?.database;

    return (
        <div className="min-h-screen bg-[#F6F7F9] dark:bg-[#0A0D14] text-neutral-900 dark:text-neutral-100 font-sans antialiased flex flex-col">
            <Toaster position="top-right" richColors />

            {/* Clean Top Header */}
            <header className="sticky top-0 z-40 h-16 backdrop-blur-2xl bg-white/85 dark:bg-neutral-900/85 border-b border-neutral-200/80 dark:border-neutral-800/80 px-4 sm:px-6 flex items-center justify-between shadow-xs">
                {/* Brand & Real DB Status */}
                <div className="flex items-center gap-3.5">
                    <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-black dark:bg-white text-white dark:text-black flex items-center justify-center font-extrabold text-sm shadow-sm">
                            W
                        </div>
                        <span className="text-sm font-extrabold tracking-tight text-neutral-950 dark:text-neutral-50">
                            Wizz-Me Admin
                        </span>
                    </div>

                    {dbHealth && (
                        <div className="hidden lg:flex items-center gap-2 px-3 py-1 rounded-full bg-neutral-100/80 dark:bg-neutral-800/80 border border-neutral-200/60 dark:border-neutral-700/60 text-[11px] font-mono text-neutral-600 dark:text-neutral-300">
                            <span className={`w-2 h-2 rounded-full ${dbHealth.status === 'CONNECTED' ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
                            <span>DB: {dbHealth.status}</span>
                            {dbHealth.pingMs != null && (
                                <>
                                    <span className="text-neutral-400">·</span>
                                    <span>{dbHealth.pingMs}ms</span>
                                </>
                            )}
                            {lastSyncedAt && (
                                <>
                                    <span className="text-neutral-400">·</span>
                                    <span>Synced {lastSyncedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
                                </>
                            )}
                        </div>
                    )}
                </div>

                {/* Right Quick Actions & Admin User */}
                <div className="flex items-center gap-2 sm:gap-3">
                    <button
                        type="button"
                        onClick={() => setIsBroadcastOpen(true)}
                        className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer border border-blue-200/60 dark:border-blue-900/40"
                    >
                        <Radio className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Broadcast</span>
                    </button>

                    <button
                        type="button"
                        onClick={handleFlushSessions}
                        className="p-1.5 sm:px-3 sm:py-1.5 rounded-xl border border-neutral-200/80 dark:border-neutral-700/80 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                        title="Purge expired and revoked sessions"
                    >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Purge Expired</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => loadStats()}
                        className="p-1.5 sm:p-2 rounded-xl border border-neutral-200/80 dark:border-neutral-700/80 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                        title="Refresh real-time telemetry"
                        aria-label="Refresh analytics"
                    >
                        <RefreshCw className={`w-3.5 h-3.5 ${loadingStats ? 'animate-spin' : ''}`} />
                    </button>

                    {adminUser && (
                        <div className="flex items-center gap-2 pl-2 sm:pl-3 border-l border-neutral-200 dark:border-neutral-800">
                            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white font-bold text-xs flex items-center justify-center">
                                {(adminUser.name || 'Wizz-Me').replace(/weechat/gi, 'Wizz-Me').charAt(0).toUpperCase() || 'W'}
                            </div>
                            <div className="hidden md:block text-left">
                                <p className="text-xs font-bold text-neutral-900 dark:text-neutral-100 leading-tight">
                                    {(adminUser.name || 'Wizz-Me SuperAdmin').replace(/weechat/gi, 'Wizz-Me')}
                                </p>
                                <p className="text-[10px] text-purple-600 dark:text-purple-400 font-mono uppercase font-semibold">
                                    {adminUser.role || 'Admin'}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={handleLogout}
                                className="p-1.5 rounded-lg text-neutral-400 hover:text-rose-600 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                                title="Sign out"
                                aria-label="Sign out"
                            >
                                <LogOut className="w-4 h-4" />
                            </button>
                        </div>
                    )}
                </div>
            </header>

            {/* Sidebar + Main Content Layout */}
            <div className="flex-1 max-w-[1440px] mx-auto w-full flex flex-col lg:flex-row gap-6 px-4 sm:px-6 py-6">
                {/* Left Sidebar Navigation (Icons + Names) */}
                <aside className="lg:w-64 shrink-0">
                    <nav className="lg:sticky lg:top-24 p-2 rounded-3xl bg-white/80 dark:bg-neutral-900/80 backdrop-blur-xl border border-neutral-200/80 dark:border-neutral-800 flex lg:flex-col gap-1.5 overflow-x-auto shadow-xs">
                        {navSections.map((item) => {
                            const Icon = item.icon;
                            const isActive = activeTab === item.id;
                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => setActiveTab(item.id)}
                                    className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                                        isActive
                                            ? 'bg-black text-white dark:bg-white dark:text-black shadow-sm'
                                            : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100/80 dark:hover:bg-neutral-800/70'
                                    }`}
                                >
                                    <span className="flex items-center gap-2.5">
                                        <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white dark:text-black' : 'text-neutral-400'}`} />
                                        <span>{item.label}</span>
                                    </span>

                                    {item.badge !== null && item.badge !== undefined && (
                                        <span
                                            className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
                                                isActive
                                                    ? 'bg-neutral-800 text-neutral-200 dark:bg-neutral-200 dark:text-neutral-900'
                                                    : 'bg-neutral-200 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300'
                                            }`}
                                        >
                                            {item.badge}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </nav>
                </aside>

                {/* Main Content Panel */}
                <main className="flex-1 min-w-0 text-left">
                    {activeTab === 'overview' && (
                        <OverviewTab
                            stats={stats}
                            loading={loadingStats}
                            onNavigateTab={(tab) => setActiveTab(tab)}
                            onRefresh={() => loadStats()}
                        />
                    )}

                    {activeTab === 'locations' && (
                        <LocationTrafficTab stats={stats} loading={loadingStats} />
                    )}

                    {activeTab === 'users' && <UsersTab />}

                    {activeTab === 'queries' && <QueriesTab initialSection="tickets" />}

                    {activeTab === 'reports' && <QueriesTab initialSection="reports" />}

                    {activeTab === 'security' && (
                        <SecurityAuditTab
                            stats={stats}
                            loading={loadingStats}
                            onTriggerFlush={handleFlushSessions}
                            onRefresh={() => loadStats()}
                        />
                    )}
                </main>
            </div>

            {/* Broadcast System Announcement Modal */}
            {isBroadcastOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-fade-in">
                    <div
                        className="relative w-full max-w-lg bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 shadow-2xl text-left"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold shadow-xs">
                                <Radio className="w-5 h-5" />
                            </div>
                            <div>
                                <h3 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                                    Broadcast Platform Announcement
                                </h3>
                                <p className="text-xs text-neutral-500">Dispatch notice to active users</p>
                            </div>
                        </div>

                        <form onSubmit={handleBroadcastSubmit} className="space-y-4 text-xs">
                            <div>
                                <label className="block font-bold mb-1 text-neutral-700 dark:text-neutral-300">
                                    Announcement Title
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={broadcastTitle}
                                    onChange={(e) => setBroadcastTitle(e.target.value)}
                                    placeholder="e.g. Scheduled Maintenance Notice"
                                    className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white"
                                />
                            </div>

                            <div>
                                <label className="block font-bold mb-1 text-neutral-700 dark:text-neutral-300">
                                    Notice Message
                                </label>
                                <textarea
                                    required
                                    rows={4}
                                    value={broadcastMsg}
                                    onChange={(e) => setBroadcastMsg(e.target.value)}
                                    placeholder="Enter message..."
                                    className="w-full p-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white"
                                />
                            </div>

                            <div>
                                <label className="block font-bold mb-1 text-neutral-700 dark:text-neutral-300">
                                    Priority Level
                                </label>
                                <select
                                    value={broadcastPriority}
                                    onChange={(e) => setBroadcastPriority(e.target.value)}
                                    className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white"
                                >
                                    <option value="normal">Normal (Informational)</option>
                                    <option value="urgent">Urgent (Highlighted Banner)</option>
                                    <option value="critical">Critical (Maintenance Alert)</option>
                                </select>
                            </div>

                            <div className="flex justify-end gap-2.5 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setIsBroadcastOpen(false)}
                                    className="px-4 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 font-bold hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isBroadcasting}
                                    className="px-5 py-2 rounded-xl bg-black text-white dark:bg-white dark:text-black font-bold hover:opacity-90 cursor-pointer disabled:opacity-50"
                                >
                                    {isBroadcasting ? 'Broadcasting...' : 'Send Live Broadcast'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Standalone Admin Login Modal */}
            <AdminLoginModal
                isOpen={isLoginOpen}
                onLoginSuccess={(user) => {
                    setAdminUser(user);
                    setIsLoginOpen(false);
                    loadStats();
                }}
            />
        </div>
    );
}

export default App;
