import React, { useState } from 'react';
import {
    Users,
    Zap,
    Video,
    PieChart,
    Calendar,
    ArrowUpRight,
    ShieldCheck,
    Activity,
    CheckCircle2,
    AlertTriangle,
    Database,
    Globe,
    Cpu,
    LifeBuoy,
    MapPin,
    Tv
} from 'lucide-react';
import { resolveSupportQuery, toggleBanUser } from '../api/admin.api.js';
import { toast } from 'sonner';

/**
 * OverviewTab — Real-Time Database Telemetry & Demographics Dashboard
 * Displays genuine MongoDB metrics: Total Users, Live Online, Rooms, Reports, Queries,
 * plus Gender, Age, Country, and City Analytics (Zero mocked/hardcoded stats).
 */
const OverviewTab = ({ stats, loading, onNavigateTab, onRefresh }) => {
    const [quickResolveReply, setQuickResolveReply] = useState('');
    const [resolvingTicket, setResolvingTicket] = useState(null);
    const [actionLoading, setActionLoading] = useState(false);

    if (loading && !stats) {
        return (
            <div className="py-28 flex flex-col items-center justify-center gap-3">
                <div className="w-9 h-9 rounded-full border-2 border-neutral-300 dark:border-neutral-700 border-t-black dark:border-t-white animate-spin" />
                <p className="text-xs text-neutral-500 font-medium tracking-wide">
                    Loading real-time MongoDB analytics...
                </p>
            </div>
        );
    }

    const gender = stats?.genderDistribution || {
        male: { count: 0, percent: 0 },
        female: { count: 0, percent: 0 },
        other: { count: 0, percent: 0 },
        unspecified: { count: 0, percent: 0 }
    };

    const ageList = stats?.ageDemographics || [];
    const countryList = stats?.countryDistribution || [];
    const cityList = stats?.cityDistribution || [];
    const liveLocations = stats?.liveLocationTraffic || [];
    const features = stats?.featureUsage?.features || [];
    const mostUsedFeatureName = stats?.featureUsage?.mostUsedFeature?.name || '1-on-1 Video Chat';
    const health = stats?.systemHealth || {};
    const tickets = stats?.recentTickets || [];
    const reports = stats?.recentReports || [];

    const handleQuickResolveSubmit = async (ticketId) => {
        if (!quickResolveReply.trim()) {
            toast.error('Please enter a resolution note for the user');
            return;
        }
        try {
            setActionLoading(true);
            await resolveSupportQuery(ticketId, quickResolveReply.trim(), 'resolved');
            toast.success('Query resolved and saved to database!');
            setResolvingTicket(null);
            setQuickResolveReply('');
            if (onRefresh) onRefresh();
        } catch (e) {
            toast.error(e.response?.data?.message || e.message || 'Failed to resolve query');
        } finally {
            setActionLoading(false);
        }
    };

    const handleQuickBan = async (user) => {
        if (!user?._id) return;
        if (!window.confirm(`Are you sure you want to immediately BAN @${user.username || 'this user'}?`)) return;
        try {
            await toggleBanUser(user._id, true, 'Banned from Admin Overview');
            toast.success(`User @${user.username} has been banned`);
            if (onRefresh) onRefresh();
        } catch (e) {
            toast.error('Ban action failed: ' + (e.response?.data?.message || e.message));
        }
    };

    return (
        <div className="space-y-6 animate-fade-in text-left">
            {/* 1. Real System Telemetry Ribbon */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-2xl bg-white/70 dark:bg-neutral-900/70 backdrop-blur-xl border border-neutral-200/70 dark:border-neutral-800 flex items-center gap-3 shadow-xs">
                    <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                        <Database className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                            <span className="text-[11px] font-bold text-neutral-800 dark:text-neutral-200 truncate">MongoDB DB</span>
                            <span className={`w-1.5 h-1.5 rounded-full ${health.database?.status === 'CONNECTED' ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
                        </div>
                        <p className="text-[10px] text-neutral-400 font-mono truncate">
                            {health.database?.pingMs != null ? `${health.database.pingMs}ms ping · ` : ''}
                            {health.database?.name || 'chat-app'}
                        </p>
                    </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-white/70 dark:bg-neutral-900/70 backdrop-blur-xl border border-neutral-200/70 dark:border-neutral-800 flex items-center gap-3 shadow-xs">
                    <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                        <Cpu className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                            <span className="text-[11px] font-bold text-neutral-800 dark:text-neutral-200 truncate">Heap Memory</span>
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                        </div>
                        <p className="text-[10px] text-neutral-400 font-mono truncate">
                            {health.server?.heapUsedMB ?? 0}MB / {health.server?.heapTotalMB ?? 0}MB (RSS {health.server?.rssMB ?? 0}MB)
                        </p>
                    </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-white/70 dark:bg-neutral-900/70 backdrop-blur-xl border border-neutral-200/70 dark:border-neutral-800 flex items-center gap-3 shadow-xs">
                    <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                        <Tv className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                            <span className="text-[11px] font-bold text-neutral-800 dark:text-neutral-200 truncate">Group Rooms</span>
                            <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                        </div>
                        <p className="text-[10px] text-neutral-400 font-mono truncate">
                            {stats?.featureUsage?.activeRooms ?? 0} active / {stats?.featureUsage?.totalRooms ?? 0} total
                        </p>
                    </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-white/70 dark:bg-neutral-900/70 backdrop-blur-xl border border-neutral-200/70 dark:border-neutral-800 flex items-center gap-3 shadow-xs">
                    <div className="w-8 h-8 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                        <ShieldCheck className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                            <span className="text-[11px] font-bold text-neutral-800 dark:text-neutral-200 truncate">Runtime</span>
                            <span className="w-1.5 h-1.5 rounded-full bg-purple-500" />
                        </div>
                        <p className="text-[10px] text-neutral-400 font-mono truncate">
                            {health.server?.environment || 'dev'} · up {health.server?.uptimeSecs ?? 0}s
                        </p>
                    </div>
                </div>
            </div>

            {/* 2. Real Database KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {/* Total Registered Clients */}
                <div
                    onClick={() => onNavigateTab('users')}
                    className="p-5 rounded-3xl bg-white/80 dark:bg-neutral-900/80 backdrop-blur-xl border border-neutral-200/80 dark:border-neutral-800 shadow-xs hover:shadow-md hover:border-blue-500/40 transition-all cursor-pointer group"
                >
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">Total Users in DB</span>
                        <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                            <Users className="w-4 h-4" />
                        </div>
                    </div>
                    <p className="text-3xl font-extrabold tracking-tight text-neutral-900 dark:text-neutral-100">
                        {stats?.totalUsers?.toLocaleString() || 0}
                    </p>
                    <div className="mt-2 flex items-center justify-between text-[11px]">
                        <span className="text-neutral-500">{stats?.activeBannedUsers || 0} banned</span>
                        <span className="text-neutral-400 group-hover:text-blue-500 flex items-center gap-0.5 font-medium">
                            Manage <ArrowUpRight className="w-3 h-3" />
                        </span>
                    </div>
                </div>

                {/* Live Online Users */}
                <div
                    onClick={() => onNavigateTab('locations')}
                    className="p-5 rounded-3xl bg-white/80 dark:bg-neutral-900/80 backdrop-blur-xl border border-neutral-200/80 dark:border-neutral-800 shadow-xs hover:shadow-md hover:border-emerald-500/40 transition-all cursor-pointer group"
                >
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">Live Online</span>
                        <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                            <Zap className="w-4 h-4" />
                        </div>
                    </div>
                    <div className="flex items-baseline gap-2">
                        <p className="text-3xl font-extrabold tracking-tight text-neutral-900 dark:text-neutral-100">
                            {stats?.activeUsersNow ?? 0}
                        </p>
                        {(stats?.activeUsersNow || 0) > 0 ? (
                            <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                                Live
                            </span>
                        ) : (
                            <span className="text-[11px] font-medium text-neutral-400">Standby</span>
                        )}
                    </div>
                    <p className="mt-2 text-[11px] text-neutral-500 truncate">
                        {stats?.activeSessionsCount ?? 0} active sessions (15m window)
                    </p>
                </div>

                {/* 1-on-1 Calls */}
                <div className="p-5 rounded-3xl bg-white/80 dark:bg-neutral-900/80 backdrop-blur-xl border border-neutral-200/80 dark:border-neutral-800 shadow-xs">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">1-on-1 Calls</span>
                        <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                            <Video className="w-4 h-4" />
                        </div>
                    </div>
                    <p className="text-3xl font-extrabold tracking-tight text-neutral-900 dark:text-neutral-100">
                        {stats?.featureUsage?.totalCalls?.toLocaleString() || 0}
                    </p>
                    <p className="mt-2 text-[11px] text-neutral-500 truncate">
                        {stats?.featureUsage?.totalCallMinutes || 0} streamed minutes
                    </p>
                </div>

                {/* Client Queries */}
                <div
                    onClick={() => onNavigateTab('queries')}
                    className="p-5 rounded-3xl bg-white/80 dark:bg-neutral-900/80 backdrop-blur-xl border border-neutral-200/80 dark:border-neutral-800 shadow-xs hover:shadow-md transition-all cursor-pointer group"
                >
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">Open Queries</span>
                        <div className="w-8 h-8 rounded-xl bg-sky-50 dark:bg-sky-900/30 text-sky-600 dark:text-sky-400 flex items-center justify-center">
                            <LifeBuoy className="w-4 h-4" />
                        </div>
                    </div>
                    <p className="text-3xl font-extrabold tracking-tight text-neutral-900 dark:text-neutral-100">
                        {stats?.openQueries ?? 0}
                    </p>
                    <p className="mt-2 text-[11px] text-neutral-500 truncate">Real user helpdesk inquiries</p>
                </div>

                {/* Safety Reports */}
                <div
                    onClick={() => onNavigateTab('reports')}
                    className="p-5 rounded-3xl bg-white/80 dark:bg-neutral-900/80 backdrop-blur-xl border border-neutral-200/80 dark:border-neutral-800 shadow-xs hover:shadow-md transition-all cursor-pointer group"
                >
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">Pending Reports</span>
                        <div className="w-8 h-8 rounded-xl bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                            <AlertTriangle className="w-4 h-4" />
                        </div>
                    </div>
                    <p className="text-3xl font-extrabold tracking-tight text-neutral-900 dark:text-neutral-100">
                        {stats?.pendingReports ?? 0}
                    </p>
                    <p className="mt-2 text-[11px] text-neutral-500 truncate">Moderation queue</p>
                </div>
            </div>

            {/* 3. Full Real-Time Demographics: Gender + Age + Country + City */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Gender Distribution */}
                <div className="p-6 rounded-3xl bg-white/80 dark:bg-neutral-900/80 backdrop-blur-xl border border-neutral-200/80 dark:border-neutral-800 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <h3 className="text-sm font-bold tracking-tight text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                                <PieChart className="w-4 h-4 text-blue-500" />
                                Gender Analytics
                            </h3>
                            <p className="text-xs text-neutral-500">Live count from registered users</p>
                        </div>
                        <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300">
                            {stats?.totalUsers || 0} users
                        </span>
                    </div>

                    <div className="w-full h-3 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden flex mb-5">
                        <div className="h-full bg-blue-500 transition-all duration-700" style={{ width: `${gender.male.percent}%` }} />
                        <div className="h-full bg-rose-500 transition-all duration-700" style={{ width: `${gender.female.percent}%` }} />
                        <div className="h-full bg-purple-500 transition-all duration-700" style={{ width: `${gender.other.percent}%` }} />
                        <div className="h-full bg-neutral-400 transition-all duration-700" style={{ width: `${gender.unspecified?.percent || 0}%` }} />
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div className="p-3.5 rounded-2xl bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200/60 dark:border-blue-900/40">
                            <span className="text-[11px] font-bold text-blue-600 dark:text-blue-400 block mb-1">Male</span>
                            <p className="text-xl font-extrabold text-neutral-900 dark:text-neutral-100">{gender.male.count}</p>
                            <p className="text-[10px] text-blue-600 dark:text-blue-400 font-bold mt-0.5">{gender.male.percent}%</p>
                        </div>
                        <div className="p-3.5 rounded-2xl bg-rose-50/60 dark:bg-rose-950/20 border border-rose-200/60 dark:border-rose-900/40">
                            <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400 block mb-1">Female</span>
                            <p className="text-xl font-extrabold text-neutral-900 dark:text-neutral-100">{gender.female.count}</p>
                            <p className="text-[10px] text-rose-600 dark:text-rose-400 font-bold mt-0.5">{gender.female.percent}%</p>
                        </div>
                        <div className="p-3.5 rounded-2xl bg-purple-50/60 dark:bg-purple-950/20 border border-purple-200/60 dark:border-purple-900/40">
                            <span className="text-[11px] font-bold text-purple-600 dark:text-purple-400 block mb-1">Other</span>
                            <p className="text-xl font-extrabold text-neutral-900 dark:text-neutral-100">{gender.other.count}</p>
                            <p className="text-[10px] text-purple-600 dark:text-purple-400 font-bold mt-0.5">{gender.other.percent}%</p>
                        </div>
                        <div className="p-3.5 rounded-2xl bg-neutral-100 dark:bg-neutral-800/60 border border-neutral-200/60 dark:border-neutral-700/60">
                            <span className="text-[11px] font-bold text-neutral-500 block mb-1">Not Set</span>
                            <p className="text-xl font-extrabold text-neutral-900 dark:text-neutral-100">{gender.unspecified?.count || 0}</p>
                            <p className="text-[10px] text-neutral-500 font-bold mt-0.5">{gender.unspecified?.percent || 0}%</p>
                        </div>
                    </div>
                </div>

                {/* Age Cohorts */}
                <div className="p-6 rounded-3xl bg-white/80 dark:bg-neutral-900/80 backdrop-blur-xl border border-neutral-200/80 dark:border-neutral-800 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <h3 className="text-sm font-bold tracking-tight text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                                <Calendar className="w-4 h-4 text-emerald-500" />
                                Age Cohorts
                            </h3>
                            <p className="text-xs text-neutral-500">Calculated from user dates of birth</p>
                        </div>
                    </div>

                    <div className="space-y-3">
                        {ageList.map((item, idx) => (
                            <div key={idx} className="flex items-center gap-3">
                                <span className="text-xs font-semibold text-neutral-600 dark:text-neutral-300 w-24 shrink-0">
                                    {item.group}
                                </span>
                                <div className="flex-1 h-2 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                                    <div
                                        className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-700"
                                        style={{ width: `${Math.max(item.percent, item.count > 0 ? 4 : 0)}%` }}
                                    />
                                </div>
                                <div className="w-16 text-right shrink-0">
                                    <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100">{item.count}</span>
                                    <span className="text-[10px] text-neutral-400 ml-1">({item.percent}%)</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Country Analytics */}
                <div className="p-6 rounded-3xl bg-white/80 dark:bg-neutral-900/80 backdrop-blur-xl border border-neutral-200/80 dark:border-neutral-800 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <h3 className="text-sm font-bold tracking-tight text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                                <Globe className="w-4 h-4 text-blue-500" />
                                Country Traffic Breakdown
                            </h3>
                            <p className="text-xs text-neutral-500">Real user counts by country</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => onNavigateTab('locations')}
                            className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                        >
                            Details →
                        </button>
                    </div>

                    {countryList.length === 0 ? (
                        <p className="text-xs text-neutral-500 py-8 text-center">No country data recorded yet.</p>
                    ) : (
                        <div className="space-y-2.5">
                            {countryList.slice(0, 6).map((c, idx) => (
                                <div key={c.country || idx} className="flex items-center justify-between p-2.5 rounded-xl bg-neutral-50/60 dark:bg-neutral-800/30 border border-neutral-100 dark:border-neutral-800 text-xs">
                                    <span className="font-semibold text-neutral-800 dark:text-neutral-200">{c.country}</span>
                                    <div className="flex items-center gap-2.5">
                                        <span className="font-bold text-neutral-900 dark:text-neutral-100">{c.count} users</span>
                                        <span className="px-2 py-0.5 rounded-md bg-neutral-200 dark:bg-neutral-700 text-[10px] font-bold">
                                            {c.percent}%
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* City & Live Network Traffic */}
                <div className="p-6 rounded-3xl bg-white/80 dark:bg-neutral-900/80 backdrop-blur-xl border border-neutral-200/80 dark:border-neutral-800 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <h3 className="text-sm font-bold tracking-tight text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                                <MapPin className="w-4 h-4 text-emerald-500" />
                                City &amp; Live Location Traffic
                            </h3>
                            <p className="text-xs text-neutral-500">Top user cities &amp; active session hotspots</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => onNavigateTab('locations')}
                            className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                        >
                            Live Sessions →
                        </button>
                    </div>

                    {cityList.length === 0 && liveLocations.length === 0 ? (
                        <p className="text-xs text-neutral-500 py-8 text-center">No city or active session locations yet.</p>
                    ) : (
                        <div className="space-y-2.5">
                            {cityList.slice(0, 5).map((geo, idx) => (
                                <div key={`city-${idx}`} className="flex items-center justify-between p-2.5 rounded-xl bg-neutral-50/60 dark:bg-neutral-800/30 border border-neutral-100 dark:border-neutral-800 text-xs">
                                    <div className="flex items-center gap-2">
                                        <span className="w-5 h-5 rounded-lg bg-neutral-200 dark:bg-neutral-700 flex items-center justify-center text-[10px] font-bold">
                                            {idx + 1}
                                        </span>
                                        <span className="font-semibold text-neutral-800 dark:text-neutral-200">{geo.location}</span>
                                    </div>
                                    <span className="font-bold text-neutral-900 dark:text-neutral-100">{geo.count} ({geo.percent}%)</span>
                                </div>
                            ))}
                            {liveLocations.slice(0, 3).map((loc, idx) => (
                                <div key={`live-${idx}`} className="flex items-center justify-between p-2.5 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/40 text-xs">
                                    <span className="font-semibold text-emerald-900 dark:text-emerald-200">Live · {loc.location}</span>
                                    <span className="font-bold text-emerald-700 dark:text-emerald-400">{loc.count} online</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* 4. Platform Feature Usage */}
            <div className="p-6 rounded-3xl bg-white/80 dark:bg-neutral-900/80 backdrop-blur-xl border border-neutral-200/80 dark:border-neutral-800 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                    <div>
                        <h3 className="text-sm font-bold tracking-tight text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                            <Activity className="w-4 h-4 text-indigo-500" />
                            Platform Feature Consumption
                        </h3>
                        <p className="text-xs text-neutral-500">Real call, group room, and chat activity from database</p>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 text-[10px] font-bold flex items-center gap-1">
                        <Zap className="w-3 h-3" />
                        Top: {mostUsedFeatureName}
                    </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {features.map((feat, idx) => (
                        <div
                            key={idx}
                            className="p-4 rounded-2xl bg-neutral-50/80 dark:bg-neutral-800/40 border border-neutral-200/60 dark:border-neutral-700/60"
                        >
                            <div className="flex items-center justify-between mb-1">
                                <h4 className="text-xs font-bold text-neutral-900 dark:text-neutral-100 truncate">{feat.name}</h4>
                                <span className="text-xs font-extrabold text-blue-600 dark:text-blue-400">{feat.sharePercent}%</span>
                            </div>
                            <p className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
                                {feat.totalEvents?.toLocaleString()}
                            </p>
                            <p className="text-[10px] text-neutral-500 mt-0.5 truncate">{feat.metricLabel}</p>
                            <div className="w-full h-1.5 rounded-full bg-neutral-200 dark:bg-neutral-700 overflow-hidden mt-2.5">
                                <div className="h-full bg-blue-500 rounded-full" style={{ width: `${Math.max(4, feat.sharePercent)}%` }} />
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* 5. Rapid Triage: Real Client Queries + Safety Reports */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Real Client Queries */}
                <div className="p-6 rounded-3xl bg-white/80 dark:bg-neutral-900/80 backdrop-blur-xl border border-neutral-200/80 dark:border-neutral-800 shadow-sm flex flex-col justify-between">
                    <div>
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                                    <LifeBuoy className="w-4 h-4" />
                                </div>
                                <div>
                                    <h3 className="text-sm font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
                                        Client Queries (User Submitted)
                                    </h3>
                                    <p className="text-xs text-neutral-500">Live helpdesk queue</p>
                                </div>
                            </div>
                            <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 text-xs font-bold font-mono">
                                {stats?.openQueries || 0} Open
                            </span>
                        </div>

                        {tickets.length === 0 ? (
                            <div className="p-8 rounded-2xl border border-dashed border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-800/20 text-center my-3">
                                <CheckCircle2 className="w-7 h-7 text-emerald-500 mx-auto mb-2" />
                                <p className="text-xs font-bold text-neutral-800 dark:text-neutral-200">No Open Client Queries</p>
                                <p className="text-[11px] text-neutral-500 mt-0.5">All genuine user tickets are resolved.</p>
                            </div>
                        ) : (
                            <div className="space-y-2.5 my-2">
                                {tickets.map((ticket) => (
                                    <div
                                        key={ticket._id}
                                        className="p-3.5 rounded-2xl bg-neutral-50/80 dark:bg-neutral-800/40 border border-neutral-200/60 dark:border-neutral-700/60 flex items-center justify-between gap-3"
                                    >
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100 truncate">
                                                    {ticket.userId?.name || 'User'}
                                                </span>
                                                <span className="text-[10px] text-neutral-400">• {ticket.category || 'general'}</span>
                                            </div>
                                            <p className="text-xs text-neutral-600 dark:text-neutral-400 truncate max-w-[280px]">
                                                {ticket.subject || ticket.message}
                                            </p>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => setResolvingTicket(ticket)}
                                            className="px-3 py-1.5 rounded-xl bg-black text-white dark:bg-white dark:text-black text-xs font-bold shrink-0 hover:opacity-90 cursor-pointer"
                                        >
                                            Resolve
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between text-xs">
                        <span className="text-neutral-500">Real tickets from users</span>
                        <button
                            type="button"
                            onClick={() => onNavigateTab('queries')}
                            className="font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-1 hover:underline cursor-pointer"
                        >
                            Open Client Queries <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                    </div>
                </div>

                {/* Pending Abuse Reports */}
                <div className="p-6 rounded-3xl bg-white/80 dark:bg-neutral-900/80 backdrop-blur-xl border border-neutral-200/80 dark:border-neutral-800 shadow-sm flex flex-col justify-between">
                    <div>
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded-xl bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                                    <AlertTriangle className="w-4 h-4" />
                                </div>
                                <div>
                                    <h3 className="text-sm font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
                                        Safety &amp; Moderation Queue
                                    </h3>
                                    <p className="text-xs text-neutral-500">Pending user abuse reports</p>
                                </div>
                            </div>
                            <span className="px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 text-xs font-bold font-mono">
                                {stats?.pendingReports || 0} Pending
                            </span>
                        </div>

                        {reports.length === 0 ? (
                            <div className="p-8 rounded-2xl border border-dashed border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-800/20 text-center my-3">
                                <ShieldCheck className="w-7 h-7 text-emerald-500 mx-auto mb-2" />
                                <p className="text-xs font-bold text-neutral-800 dark:text-neutral-200">Zero Pending Reports</p>
                                <p className="text-[11px] text-neutral-500 mt-0.5">All safety reports have been handled.</p>
                            </div>
                        ) : (
                            <div className="space-y-2.5 my-2">
                                {reports.map((rep) => (
                                    <div
                                        key={rep._id}
                                        className="p-3.5 rounded-2xl bg-neutral-50/80 dark:bg-neutral-800/40 border border-neutral-200/60 dark:border-neutral-700/60 flex items-center justify-between gap-3"
                                    >
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
                                                    @{rep.reportedUser?.username || 'Reported User'}
                                                </span>
                                                <span className="px-1.5 py-0.2 rounded-md bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 text-[9px] font-bold uppercase">
                                                    {rep.reason || 'Violation'}
                                                </span>
                                            </div>
                                            <p className="text-[11px] text-neutral-500 truncate max-w-[280px]">
                                                Flagged by @{rep.reporter?.username || 'user'}
                                            </p>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => handleQuickBan(rep.reportedUser)}
                                            className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold shrink-0 hover:bg-rose-700 cursor-pointer"
                                        >
                                            Ban User
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between text-xs">
                        <span className="text-neutral-500">18+ moderation &amp; CSAE escalation</span>
                        <button
                            type="button"
                            onClick={() => onNavigateTab('reports')}
                            className="font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-1 hover:underline cursor-pointer"
                        >
                            Open Safety Queue <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Quick Resolve Modal */}
            {resolvingTicket && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-md animate-fade-in">
                    <div className="w-full max-w-lg bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 shadow-2xl text-neutral-900 dark:text-neutral-100">
                        <div className="flex items-center justify-between mb-4">
                            <div>
                                <h3 className="text-base font-bold">Resolve Client Query</h3>
                                <p className="text-xs text-neutral-500">Ticket from @{resolvingTicket.userId?.username || 'user'}</p>
                            </div>
                            <span className="px-2 py-0.5 rounded-full text-xs font-bold uppercase bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                                {resolvingTicket.category || 'ticket'}
                            </span>
                        </div>

                        <div className="p-3.5 rounded-2xl bg-neutral-100 dark:bg-neutral-800/60 mb-4 text-xs">
                            <p className="font-semibold text-neutral-900 dark:text-neutral-100 mb-1">{resolvingTicket.subject}</p>
                            <p className="text-neutral-600 dark:text-neutral-400">{resolvingTicket.message}</p>
                        </div>

                        <div className="mb-4">
                            <label className="block text-xs font-bold mb-1.5">Resolution Response to Client</label>
                            <textarea
                                rows={4}
                                value={quickResolveReply}
                                onChange={(e) => setQuickResolveReply(e.target.value)}
                                placeholder="Write the resolution answer to send back to this user..."
                                className="w-full p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-xs focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white"
                            />
                        </div>

                        <div className="flex justify-end gap-2.5">
                            <button
                                type="button"
                                onClick={() => setResolvingTicket(null)}
                                className="px-4 py-2 rounded-xl text-xs font-bold border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={() => handleQuickResolveSubmit(resolvingTicket._id)}
                                disabled={actionLoading}
                                className="px-4 py-2 rounded-xl bg-black text-white dark:bg-white dark:text-black text-xs font-bold hover:opacity-90 cursor-pointer disabled:opacity-50"
                            >
                                {actionLoading ? 'Resolving...' : 'Send Resolution & Mark Resolved'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default OverviewTab;
