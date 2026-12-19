import React, { useState } from 'react';
import { Lock, Shield, Download, CheckCircle2, Trash2, Database, Cpu, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';

/**
 * SecurityAuditTab — Dedicated Admin Security & Audit Console
 * Shows isolated `admins` accounts, real MongoDB & Node process health, and immutable `admin_logs`.
 */
const SecurityAuditTab = ({ stats, loading, onTriggerFlush, onRefresh }) => {
    const [actionFilter, setActionFilter] = useState('all');
    const [auditSearch, setAuditSearch] = useState('');

    if (loading && !stats) {
        return (
            <div className="py-24 flex flex-col items-center justify-center gap-3">
                <div className="w-8 h-8 rounded-full border-2 border-neutral-300 dark:border-neutral-700 border-t-black dark:border-t-white animate-spin" />
                <p className="text-xs text-neutral-500">Loading Admin Security &amp; Audit Console...</p>
            </div>
        );
    }

    const recentLogs = stats?.recentAdminLogs || [];
    const adminsList = stats?.adminsList || [];
    const health = stats?.systemHealth || {};

    const filteredLogs = recentLogs.filter((log) => {
        if (actionFilter !== 'all' && !log.action?.toLowerCase().includes(actionFilter)) return false;
        if (auditSearch.trim()) {
            const q = auditSearch.toLowerCase();
            return (
                log.action?.toLowerCase().includes(q) ||
                log.adminEmail?.toLowerCase().includes(q) ||
                log.adminName?.toLowerCase().includes(q) ||
                log.ip?.toLowerCase().includes(q)
            );
        }
        return true;
    });

    const handleExportAuditJSON = () => {
        try {
            const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(recentLogs, null, 2));
            const downloadAnchor = document.createElement('a');
            downloadAnchor.setAttribute('href', dataStr);
            downloadAnchor.setAttribute('download', `wizz-me-admin-audit-${new Date().toISOString().slice(0, 10)}.json`);
            document.body.appendChild(downloadAnchor);
            downloadAnchor.click();
            downloadAnchor.remove();
            toast.success('Audit log exported successfully');
        } catch (e) {
            toast.error('Export failed: ' + e.message);
        }
    };

    return (
        <div className="space-y-6 text-left">
            {/* System Infrastructure & Session Maintenance Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-5 rounded-3xl bg-white/80 dark:bg-neutral-900/80 border border-neutral-200/80 dark:border-neutral-800 shadow-xs">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">Database Ping</span>
                        <Database className="w-4 h-4 text-emerald-500" />
                    </div>
                    <p className="text-2xl font-extrabold text-neutral-900 dark:text-neutral-100">
                        {health.database?.pingMs != null ? `${health.database.pingMs} ms` : 'Unavailable'}
                    </p>
                    <p className="text-xs text-neutral-500 mt-1 truncate">
                        {health.database?.host || 'localhost'} ({health.database?.name || 'chat-app'})
                    </p>
                </div>

                <div className="p-5 rounded-3xl bg-white/80 dark:bg-neutral-900/80 border border-neutral-200/80 dark:border-neutral-800 shadow-xs">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">Backend Memory</span>
                        <Cpu className="w-4 h-4 text-amber-500" />
                    </div>
                    <p className="text-2xl font-extrabold text-neutral-900 dark:text-neutral-100">
                        {health.server?.heapUsedMB ?? 0} MB / {health.server?.heapTotalMB ?? 0} MB
                    </p>
                    <p className="text-xs text-neutral-500 mt-1">
                        RSS: {health.server?.rssMB ?? 0} MB · Node {health.server?.nodeVersion || ''}
                    </p>
                </div>

                <div className="p-5 rounded-3xl bg-white/80 dark:bg-neutral-900/80 border border-purple-200/80 dark:border-purple-900/40 shadow-xs flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">Isolated Admins</span>
                        <Shield className="w-4 h-4 text-purple-500" />
                    </div>
                    <div className="flex items-end justify-between gap-2">
                        <div>
                            <p className="text-2xl font-extrabold text-neutral-900 dark:text-neutral-100">
                                {stats?.totalAdmins ?? adminsList.length}
                            </p>
                            <p className="text-xs text-neutral-500 mt-0.5">Stored in admins collection</p>
                        </div>
                        <button
                            type="button"
                            onClick={onTriggerFlush}
                            className="px-3 py-1.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                            title="Purge expired and revoked user sessions"
                        >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Purge Sessions</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* Isolated Administrators Roster */}
            <div className="p-6 rounded-3xl bg-white/80 dark:bg-neutral-900/80 border border-neutral-200/80 dark:border-neutral-800 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                    <div>
                        <h3 className="text-sm font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                            <Shield className="w-4 h-4 text-purple-500" />
                            Isolated Administrator Accounts
                        </h3>
                        <p className="text-xs text-neutral-500">Strict separation from client users collection</p>
                    </div>
                    <button
                        type="button"
                        onClick={onRefresh}
                        className="px-3 py-1.5 rounded-xl border border-neutral-200 dark:border-neutral-700 text-xs font-semibold flex items-center gap-1.5 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
                    >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Refresh</span>
                    </button>
                </div>

                {adminsList.length === 0 ? (
                    <p className="text-xs text-neutral-500 py-4">No administrator records found.</p>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {adminsList.map((adm) => (
                            <div
                                key={adm._id}
                                className="p-4 rounded-2xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200/70 dark:border-neutral-800 flex flex-col gap-1.5"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100 truncate">
                                        {(adm.name || 'Wizz-Me Admin').replace(/weechat/gi, 'Wizz-Me')}
                                    </span>
                                    <span className="px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 text-[10px] font-bold uppercase">
                                        {adm.role}
                                    </span>
                                </div>
                                <p className="text-[11px] font-mono text-neutral-500 truncate">{adm.email}</p>
                                <div className="flex items-center justify-between text-[10px] text-neutral-400 pt-1 border-t border-neutral-200/60 dark:border-neutral-700/60">
                                    <span>{adm.isActive ? 'Active' : 'Disabled'}</span>
                                    <span>{adm.lastLoginAt ? `Last: ${new Date(adm.lastLoginAt).toLocaleDateString()}` : 'Never logged in'}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Immutable Admin Audit Trail */}
            <div className="p-6 rounded-3xl bg-white/80 dark:bg-neutral-900/80 border border-neutral-200/80 dark:border-neutral-800 shadow-sm">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
                    <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-300 flex items-center justify-center">
                            <Lock className="w-4 h-4" />
                        </div>
                        <div>
                            <h3 className="text-sm font-bold tracking-tight text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                                Admin Security &amp; Audit Console
                                <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 text-[9px] font-bold uppercase">
                                    admin_logs
                                </span>
                            </h3>
                            <p className="text-xs text-neutral-500 mt-0.5">
                                Audit log tracking administrator sign-ins, user moderation, and query resolutions
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                        <input
                            type="text"
                            placeholder="Search email, IP, action..."
                            value={auditSearch}
                            onChange={(e) => setAuditSearch(e.target.value)}
                            className="px-3 py-1.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs outline-none focus:ring-2 focus:ring-black dark:focus:ring-white"
                        />

                        <div className="flex items-center p-1 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-[11px] font-bold">
                            {['all', 'login', 'ban', 'resolve', 'delete'].map((filterKey) => (
                                <button
                                    key={filterKey}
                                    type="button"
                                    onClick={() => setActionFilter(filterKey)}
                                    className={`px-2.5 py-1 rounded-lg capitalize transition-colors cursor-pointer ${
                                        actionFilter === filterKey
                                            ? 'bg-white dark:bg-neutral-900 text-black dark:text-white shadow-xs'
                                            : 'text-neutral-500 hover:text-black dark:hover:text-white'
                                    }`}
                                >
                                    {filterKey}
                                </button>
                            ))}
                        </div>

                        <button
                            type="button"
                            onClick={handleExportAuditJSON}
                            className="px-3 py-1.5 rounded-xl border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 text-xs font-bold flex items-center gap-1.5 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer shadow-xs"
                        >
                            <Download className="w-3.5 h-3.5" />
                            <span>Export JSON</span>
                        </button>
                    </div>
                </div>

                {filteredLogs.length === 0 ? (
                    <div className="p-8 rounded-2xl border border-dashed border-neutral-200 dark:border-neutral-800 text-center">
                        <Lock className="w-6 h-6 text-neutral-400 mx-auto mb-2" />
                        <p className="text-xs font-bold text-neutral-800 dark:text-neutral-200">No matching audit events</p>
                        <p className="text-[11px] text-neutral-500 mt-0.5">Admin security actions will appear here automatically.</p>
                    </div>
                ) : (
                    <div className="border border-neutral-200/80 dark:border-neutral-800 rounded-2xl overflow-hidden bg-white dark:bg-neutral-900 shadow-xs">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead className="bg-neutral-50 dark:bg-neutral-800/80 text-neutral-500 font-bold uppercase tracking-wider text-[10px] border-b border-neutral-200/80 dark:border-neutral-800">
                                    <tr>
                                        <th className="py-3 px-4">Action</th>
                                        <th className="py-3 px-4">Administrator</th>
                                        <th className="py-3 px-4">Status</th>
                                        <th className="py-3 px-4">IP Address</th>
                                        <th className="py-3 px-4">Client / Device</th>
                                        <th className="py-3 px-4 text-right">Timestamp</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800 font-medium">
                                    {filteredLogs.map((log, idx) => (
                                        <tr key={log._id || idx} className="hover:bg-neutral-50/60 dark:hover:bg-neutral-800/40 transition-colors">
                                            <td className="py-3 px-4">
                                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                                    log.action?.includes('LOGIN')
                                                        ? 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                                                        : log.action?.includes('BAN') || log.action?.includes('DELETE')
                                                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                                                        : log.action?.includes('RESOLVE')
                                                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                                        : 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300'
                                                }`}>
                                                    {log.action}
                                                </span>
                                            </td>
                                            <td className="py-3 px-4">
                                                <div className="flex items-center gap-1.5">
                                                    <span className="font-semibold text-neutral-900 dark:text-neutral-100">{log.adminName || 'Admin'}</span>
                                                    <span className="text-[11px] text-neutral-400 font-mono">({log.adminEmail})</span>
                                                </div>
                                            </td>
                                            <td className="py-3 px-4">
                                                {log.status === 'failed' ? (
                                                    <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 text-[10px] font-bold">
                                                        FAILED
                                                    </span>
                                                ) : (
                                                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 text-[10px] font-bold flex items-center gap-1 w-fit">
                                                        <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                                                        Success
                                                    </span>
                                                )}
                                            </td>
                                            <td className="py-3 px-4 font-mono text-[11px] text-neutral-600 dark:text-neutral-400">
                                                {log.ip || '—'}
                                            </td>
                                            <td className="py-3 px-4 text-neutral-600 dark:text-neutral-400 text-[11px] max-w-[200px] truncate" title={log.device}>
                                                {log.device || 'Admin Web Console'}
                                            </td>
                                            <td className="py-3 px-4 text-right text-neutral-500 text-[11px] whitespace-nowrap">
                                                {log.createdAt
                                                    ? new Date(log.createdAt).toLocaleString('en-US', {
                                                          month: 'short',
                                                          day: 'numeric',
                                                          hour: '2-digit',
                                                          minute: '2-digit',
                                                          second: '2-digit'
                                                      })
                                                    : '—'}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default SecurityAuditTab;
