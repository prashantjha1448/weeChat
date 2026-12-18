import React from 'react';
import { Globe, MapPin, Zap, Monitor, Users } from 'lucide-react';

/**
 * LocationTrafficTab — Real-Time Geographic Traffic & Active Online Sessions Breakdown
 */
const LocationTrafficTab = ({ stats, loading }) => {
    if (loading && !stats) {
        return (
            <div className="py-24 flex flex-col items-center justify-center gap-3">
                <div className="w-8 h-8 rounded-full border-2 border-neutral-300 dark:border-neutral-700 border-t-black dark:border-t-white animate-spin" />
                <p className="text-xs text-neutral-500">Loading real-time location telemetry...</p>
            </div>
        );
    }

    const countryList = stats?.countryDistribution || [];
    const cityList = stats?.cityDistribution || [];
    const liveLocations = stats?.liveLocationTraffic || [];
    const activeSessions = stats?.activeSessionsList || [];

    return (
        <div className="space-y-6 text-left">
            {/* Header Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-5 rounded-3xl bg-white/80 dark:bg-neutral-900/80 border border-neutral-200/80 dark:border-neutral-800 shadow-xs">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">Live Online Users</span>
                        <Zap className="w-4 h-4 text-emerald-500" />
                    </div>
                    <p className="text-3xl font-extrabold text-neutral-900 dark:text-neutral-100">
                        {stats?.activeUsersNow ?? 0}
                    </p>
                    <p className="text-xs text-neutral-500 mt-1">
                        {stats?.activeSessionsCount ?? 0} active sessions in last 15m
                    </p>
                </div>

                <div className="p-5 rounded-3xl bg-white/80 dark:bg-neutral-900/80 border border-neutral-200/80 dark:border-neutral-800 shadow-xs">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">Countries Represented</span>
                        <Globe className="w-4 h-4 text-blue-500" />
                    </div>
                    <p className="text-3xl font-extrabold text-neutral-900 dark:text-neutral-100">
                        {countryList.filter((c) => c.country !== 'Unspecified').length}
                    </p>
                    <p className="text-xs text-neutral-500 mt-1">From verified user profiles</p>
                </div>

                <div className="p-5 rounded-3xl bg-white/80 dark:bg-neutral-900/80 border border-neutral-200/80 dark:border-neutral-800 shadow-xs">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">Cities Tracked</span>
                        <MapPin className="w-4 h-4 text-rose-500" />
                    </div>
                    <p className="text-3xl font-extrabold text-neutral-900 dark:text-neutral-100">
                        {cityList.length}
                    </p>
                    <p className="text-xs text-neutral-500 mt-1">Across user profile locations</p>
                </div>
            </div>

            {/* Country & City Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Country Traffic */}
                <div className="p-6 rounded-3xl bg-white/80 dark:bg-neutral-900/80 border border-neutral-200/80 dark:border-neutral-800 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <h3 className="text-sm font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                                <Globe className="w-4 h-4 text-blue-500" />
                                Users by Country
                            </h3>
                            <p className="text-xs text-neutral-500">Real counts from registered user profiles</p>
                        </div>
                    </div>

                    {countryList.length === 0 ? (
                        <p className="text-xs text-neutral-500 py-8 text-center">No country records in database yet.</p>
                    ) : (
                        <div className="space-y-3">
                            {countryList.map((item, idx) => (
                                <div key={item.country || idx} className="space-y-1">
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="font-semibold text-neutral-800 dark:text-neutral-200">{item.country}</span>
                                        <span className="font-mono text-neutral-600 dark:text-neutral-300">
                                            {item.count} users ({item.percent}%)
                                        </span>
                                    </div>
                                    <div className="w-full h-2 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                                        <div
                                            className="h-full bg-blue-500 rounded-full"
                                            style={{ width: `${Math.max(4, item.percent)}%` }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* City Traffic */}
                <div className="p-6 rounded-3xl bg-white/80 dark:bg-neutral-900/80 border border-neutral-200/80 dark:border-neutral-800 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <h3 className="text-sm font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                                <MapPin className="w-4 h-4 text-emerald-500" />
                                Top Cities &amp; Active Session Locations
                            </h3>
                            <p className="text-xs text-neutral-500">Live traffic by city and IP-derived location</p>
                        </div>
                    </div>

                    {cityList.length === 0 && liveLocations.length === 0 ? (
                        <p className="text-xs text-neutral-500 py-8 text-center">No city or active location data available yet.</p>
                    ) : (
                        <div className="space-y-2.5">
                            {cityList.map((geo, idx) => (
                                <div key={`city-${idx}`} className="flex items-center justify-between p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200/60 dark:border-neutral-800 text-xs">
                                    <div className="flex items-center gap-2">
                                        <span className="w-5 h-5 rounded-md bg-neutral-200 dark:bg-neutral-700 flex items-center justify-center text-[10px] font-bold">
                                            {idx + 1}
                                        </span>
                                        <span className="font-semibold text-neutral-900 dark:text-neutral-100">{geo.location}</span>
                                    </div>
                                    <span className="font-bold text-neutral-700 dark:text-neutral-300">
                                        {geo.count} ({geo.percent}%)
                                    </span>
                                </div>
                            ))}

                            {liveLocations.length > 0 && (
                                <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800">
                                    <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-2">
                                        Live Online Traffic by Network Location
                                    </p>
                                    <div className="space-y-2">
                                        {liveLocations.map((loc, idx) => (
                                            <div key={`live-${idx}`} className="flex items-center justify-between p-2.5 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/40 text-xs">
                                                <span className="font-semibold text-emerald-900 dark:text-emerald-200">{loc.location}</span>
                                                <span className="font-bold text-emerald-700 dark:text-emerald-400">
                                                    {loc.count} online ({loc.percent}%)
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Active Online User Sessions Table */}
            <div className="p-6 rounded-3xl bg-white/80 dark:bg-neutral-900/80 border border-neutral-200/80 dark:border-neutral-800 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                    <div>
                        <h3 className="text-sm font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                            <Users className="w-4 h-4 text-indigo-500" />
                            Active Online Sessions (Last 15 Minutes)
                        </h3>
                        <p className="text-xs text-neutral-500">Real user sessions currently authenticated</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
                        {activeSessions.length} active
                    </span>
                </div>

                {activeSessions.length === 0 ? (
                    <p className="text-xs text-neutral-500 py-8 text-center">No active user sessions in the last 15 minutes.</p>
                ) : (
                    <div className="overflow-x-auto border border-neutral-200/80 dark:border-neutral-800 rounded-2xl">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-neutral-50 dark:bg-neutral-800/80 text-neutral-500 font-bold uppercase text-[10px] tracking-wider border-b border-neutral-200/80 dark:border-neutral-800">
                                <tr>
                                    <th className="py-3 px-4">User</th>
                                    <th className="py-3 px-4">Location</th>
                                    <th className="py-3 px-4">IP Address</th>
                                    <th className="py-3 px-4">Device</th>
                                    <th className="py-3 px-4 text-right">Last Seen</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                                {activeSessions.map((sess) => (
                                    <tr key={sess._id} className="hover:bg-neutral-50/60 dark:hover:bg-neutral-800/40">
                                        <td className="py-3 px-4">
                                            <div className="font-semibold text-neutral-900 dark:text-neutral-100">
                                                {sess.user?.name || 'User'}
                                            </div>
                                            <div className="text-[11px] text-neutral-400">
                                                @{sess.user?.username || 'user'} · {sess.user?.email}
                                            </div>
                                        </td>
                                        <td className="py-3 px-4 font-medium text-neutral-700 dark:text-neutral-300">
                                            {sess.location || 'Unknown Location'}
                                        </td>
                                        <td className="py-3 px-4 font-mono text-[11px] text-neutral-500">
                                            {sess.ip || '—'}
                                        </td>
                                        <td className="py-3 px-4 text-neutral-600 dark:text-neutral-400 flex items-center gap-1.5">
                                            <Monitor className="w-3.5 h-3.5 shrink-0 text-neutral-400" />
                                            <span className="truncate max-w-[180px]">{sess.device || 'Browser'}</span>
                                        </td>
                                        <td className="py-3 px-4 text-right text-neutral-500 whitespace-nowrap">
                                            {sess.updatedAt ? new Date(sess.updatedAt).toLocaleTimeString() : 'Active'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};

export default LocationTrafficTab;
