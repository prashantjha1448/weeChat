import React, { useEffect, useState, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router';
import { Search, MessageSquare, Clock, ShieldAlert, Ban, ArrowLeft, RefreshCw, Tv } from 'lucide-react';
import api from '../api/axios';
import ReportModal from '../components/ReportModal';

/**
 * HistoryPage (D09 · Messages & Chats)
 * Two-panel chat conversation & recent partner log powered by /api/calls/history (with persisted chat messages).
 */
const HistoryPage = () => {
    const navigate = useNavigate();
    const { user } = useSelector((state) => state.auth);

    const [threads, setThreads] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [threadFilter, setThreadFilter] = useState('all'); // 'all' | 'with_chats' | 'completed'
    const [selectedId, setSelectedId] = useState(null);
    const [reportTarget, setReportTarget] = useState(null);

    const fetchThreads = useCallback(async () => {
        setLoading(true);
        setError(false);
        try {
            const response = await api.get('/calls/history');
            const data = response.data?.data || response.data || [];
            const list = Array.isArray(data) ? data : [];
            setThreads(list);
            if (list.length > 0) {
                setSelectedId((prev) => prev || list[0]._id || list[0].id);
            }
        } catch (err) {
            console.warn('Messages fetch error:', err);
            setError(true);
            setThreads([]);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchThreads();
    }, [fetchThreads]);

    const formatDuration = (seconds) => {
        if (!seconds || seconds <= 0) return '< 1m';
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        if (mins === 0) return `${secs}s`;
        return `${mins}m ${secs}s`;
    };

    const formatDate = (dateStr) => {
        if (!dateStr) return 'Recent';
        try {
            const date = new Date(dateStr);
            return new Intl.DateTimeFormat('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
                hour: 'numeric',
                minute: 'numeric',
                hour12: true
            }).format(date);
        } catch {
            return dateStr;
        }
    };

    const currentUserId = user?._id || user?.id;

    const normalizedItems = threads.map((item) => {
        const sid = item._id || item.id;
        const isUserA = String(item.userA?._id || item.userA?.id || item.userA) === String(currentUserId);
        const peerUser = isUserA ? item.userB : item.userA;
        const peerId = typeof peerUser === 'object' ? (peerUser?._id || peerUser?.id) : peerUser;
        const peerName = typeof peerUser === 'object' ? (peerUser?.name || 'Chat Partner') : 'Chat Partner';
        const username = typeof peerUser === 'object' ? (peerUser?.username || 'user') : 'user';
        const avatar = typeof peerUser === 'object' ? peerUser?.avatar : null;
        const isSkipped = item.endReason === 'user_skipped' || item.endReason === 'peer_skipped';
        const chatMessages = Array.isArray(item.messages) ? item.messages : [];
        const lastMessage = chatMessages.length > 0 ? chatMessages[chatMessages.length - 1] : null;
        return {
            raw: item,
            sid,
            peerId,
            peerName,
            username,
            avatar,
            isSkipped,
            chatMessages,
            lastMessageText: lastMessage?.text || `Call chat (${formatDuration(item.duration)})`,
            statusText: isSkipped ? 'Skipped' : 'Completed'
        };
    });

    const filteredItems = normalizedItems.filter((entry) => {
        const matchesSearch =
            entry.peerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
            entry.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
            entry.lastMessageText.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesFilter =
            threadFilter === 'all' ||
            (threadFilter === 'with_chats' && entry.chatMessages.length > 0) ||
            (threadFilter === 'completed' && !entry.isSkipped);
        return matchesSearch && matchesFilter;
    });

    const activeEntry =
        filteredItems.find((e) => e.sid === selectedId) ||
        filteredItems[0] ||
        null;

    return (
        <div className="w-full py-2 sm:py-4 pb-20 sm:pb-8 flex flex-col gap-6 text-left selection:bg-[#1D1D1F] selection:text-white">
            {/* Header */}
            <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#52525B]">
                        04 / CHATS &amp; MESSAGES
                    </p>
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1D1D1F] mt-1">
                        Messages
                    </h1>
                    <p className="text-sm text-[#52525B] mt-1.5 max-w-2xl">
                        View recent chat conversations with people you connected with and manage user safety if needed.
                    </p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                    <button
                        type="button"
                        onClick={fetchThreads}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-black/[0.08] hover:bg-[#F2F2F7] text-xs font-semibold text-[#1D1D1F] transition-colors cursor-pointer min-h-[38px]"
                    >
                        <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                        <span>Refresh</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => navigate('/home/rooms')}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#1D1D1F] hover:bg-black text-white text-xs font-semibold transition-colors cursor-pointer min-h-[38px]"
                    >
                        <Tv className="w-3.5 h-3.5" />
                        <span>Open Rooms</span>
                    </button>
                </div>
            </header>

            {/* 1. Loading Skeleton */}
            {loading && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 animate-pulse">
                    <div className="lg:col-span-5 bg-white border border-black/[0.08] rounded-3xl p-5 flex flex-col gap-3">
                        {[1, 2, 3].map((n) => (
                            <div key={n} className="p-4 rounded-2xl bg-[#F2F2F7] flex items-center gap-3">
                                <div className="w-11 h-11 rounded-full bg-black/10 shrink-0" />
                                <div className="flex-1 space-y-2">
                                    <div className="h-3.5 bg-black/10 rounded w-1/2" />
                                    <div className="h-3 bg-black/10 rounded w-1/3" />
                                </div>
                            </div>
                        ))}
                    </div>
                    <div className="lg:col-span-7 bg-white border border-black/[0.08] rounded-3xl p-8 h-72" />
                </div>
            )}

            {/* 2. Error State */}
            {!loading && error && (
                <div className="bg-white border border-black/[0.08] rounded-3xl p-12 text-center flex flex-col items-center gap-3">
                    <p className="text-sm font-medium text-[#52525B]">Unable to load conversations from the server.</p>
                    <button
                        type="button"
                        onClick={fetchThreads}
                        className="px-5 py-2.5 rounded-full bg-[#1D1D1F] text-white text-xs font-semibold hover:bg-black transition-all cursor-pointer"
                    >
                        Try again
                    </button>
                </div>
            )}

            {/* 3. Real Empty State (Chats) */}
            {!loading && !error && threads.length === 0 && (
                <div className="bg-white border border-black/[0.08] rounded-3xl p-12 text-center flex flex-col items-center gap-3 shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
                    <div className="w-12 h-12 rounded-2xl bg-[#F2F2F7] flex items-center justify-center text-[#1D1D1F]">
                        <MessageSquare className="w-5 h-5" />
                    </div>
                    <h2 className="text-lg font-bold text-[#1D1D1F]">No Chats Yet</h2>
                    <p className="text-xs text-[#52525B] max-w-sm">
                        Your recent chat messages and conversation threads will appear here once you talk with someone in a call or room.
                    </p>
                    <button
                        type="button"
                        onClick={() => navigate('/home/rooms')}
                        className="mt-2 px-6 py-2.5 rounded-full bg-[#1D1D1F] text-white text-xs font-semibold hover:bg-black transition-all cursor-pointer"
                    >
                        Explore Rooms
                    </button>
                </div>
            )}

            {/* 4. Two-Panel Chats & Thread View */}
            {!loading && !error && threads.length > 0 && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    {/* Left Panel: Conversations List */}
                    <section className="lg:col-span-5 bg-white border border-black/[0.08] rounded-3xl p-4 sm:p-5 shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex flex-col gap-4">
                        <div className="relative">
                            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#52525B]" />
                            <input
                                type="text"
                                placeholder="Search chats or people..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-10 pr-4 py-2.5 bg-[#F2F2F7] border border-black/[0.06] rounded-2xl text-xs sm:text-sm text-[#1D1D1F] placeholder-[#6E6E73] focus:outline-none focus:bg-white focus:border-[#0071E3] transition-all"
                            />
                        </div>

                        <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1 p-1 bg-[#F2F2F7] rounded-full text-xs font-semibold">
                                {[
                                    { id: 'all', label: 'All' },
                                    { id: 'with_chats', label: 'With chats' },
                                    { id: 'completed', label: 'Completed' }
                                ].map((tab) => (
                                    <button
                                        key={tab.id}
                                        type="button"
                                        onClick={() => setThreadFilter(tab.id)}
                                        className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                                            threadFilter === tab.id
                                                ? 'bg-[#1D1D1F] text-white'
                                                : 'text-[#52525B] hover:text-[#1D1D1F]'
                                        }`}
                                    >
                                        {tab.label}
                                    </button>
                                ))}
                            </div>

                            <span className="text-[11px] font-semibold text-[#52525B]">
                                {filteredItems.length} threads
                            </span>
                        </div>

                        <div className="flex flex-col gap-2 max-h-[520px] overflow-y-auto pr-0.5">
                            {filteredItems.length === 0 ? (
                                <p className="text-xs text-[#52525B] text-center py-8">
                                    No matching chats found.
                                </p>
                            ) : (
                                filteredItems.map((entry) => {
                                    const isSelected = activeEntry?.sid === entry.sid;
                                    return (
                                        <button
                                            key={entry.sid}
                                            type="button"
                                            onClick={() => setSelectedId(entry.sid)}
                                            className={`w-full text-left p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                                                isSelected
                                                    ? 'bg-[#F2F2F7] border-[#1D1D1F]/25 shadow-xs'
                                                    : 'bg-white border-black/[0.06] hover:bg-[#F5F5F7]'
                                            }`}
                                        >
                                            <div className="flex items-center gap-3 min-w-0">
                                                <div className="w-10 h-10 rounded-full bg-[#1D1D1F] text-white font-bold text-xs flex items-center justify-center uppercase overflow-hidden shrink-0">
                                                    {entry.avatar ? (
                                                        <img
                                                            src={entry.avatar}
                                                            alt={`${entry.peerName}'s avatar`}
                                                            className="w-full h-full object-cover"
                                                        />
                                                    ) : (
                                                        <span>{entry.peerName.charAt(0)}</span>
                                                    )}
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-sm font-semibold text-[#1D1D1F] truncate">
                                                        {entry.peerName}
                                                    </p>
                                                    <p className="text-xs text-[#52525B] truncate">
                                                        {entry.lastMessageText}
                                                    </p>
                                                </div>
                                            </div>

                                            <span
                                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${
                                                    entry.chatMessages.length > 0
                                                        ? 'bg-[#0071E3]/10 text-[#0071E3]'
                                                        : entry.isSkipped
                                                        ? 'bg-[#E5E5EA] text-[#52525B]'
                                                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                }`}
                                            >
                                                {entry.chatMessages.length > 0
                                                    ? `${entry.chatMessages.length} msg`
                                                    : entry.statusText}
                                            </span>
                                        </button>
                                    );
                                })
                            )}
                        </div>
                    </section>

                    {/* Right Panel: Chat Transcript + Report specific user */}
                    <section className="lg:col-span-7 bg-white border border-black/[0.08] rounded-3xl p-6 sm:p-8 shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
                        {activeEntry ? (
                            <div className="flex flex-col gap-5">
                                {/* Thread Header */}
                                <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-black/[0.06]">
                                    <div className="flex items-center gap-3.5">
                                        <div className="w-12 h-12 rounded-full bg-[#1D1D1F] text-white font-bold text-base flex items-center justify-center uppercase overflow-hidden border border-black/10 shrink-0">
                                            {activeEntry.avatar ? (
                                                <img
                                                    src={activeEntry.avatar}
                                                    alt={`${activeEntry.peerName}'s avatar`}
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <span>{activeEntry.peerName.charAt(0)}</span>
                                            )}
                                        </div>
                                        <div>
                                            <h2 className="text-lg font-bold text-[#1D1D1F]">
                                                {activeEntry.peerName}
                                            </h2>
                                            <p className="text-xs text-[#52525B] mt-0.5">
                                                @{activeEntry.username} · {formatDate(activeEntry.raw.startedAt || activeEntry.raw.createdAt)}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#F2F2F7] text-xs font-semibold text-[#52525B]">
                                            <Clock className="w-3.5 h-3.5" />
                                            <span>{formatDuration(activeEntry.raw.duration)}</span>
                                        </span>

                                        {activeEntry.peerId && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setReportTarget({
                                                        peer: {
                                                            userId: activeEntry.peerId,
                                                            username: activeEntry.username,
                                                            name: activeEntry.peerName
                                                        },
                                                        roomId: activeEntry.sid
                                                    })
                                                }
                                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold transition-all cursor-pointer"
                                            >
                                                <ShieldAlert className="w-3.5 h-3.5" />
                                                <span>Report user</span>
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {/* Chat Messages Transcript */}
                                <div className="rounded-2xl bg-[#F5F5F7] border border-black/[0.06] p-4 min-h-[220px] max-h-[340px] overflow-y-auto flex flex-col gap-2.5">
                                    {activeEntry.chatMessages.length === 0 ? (
                                        <div className="my-auto text-center py-8">
                                            <p className="text-xs font-semibold text-[#1D1D1F]">
                                                No text messages exchanged in this session
                                            </p>
                                            <p className="text-xs text-[#52525B] mt-1">
                                                In-call text messages are retained for 24 hours for active threads.
                                            </p>
                                        </div>
                                    ) : (
                                        activeEntry.chatMessages.map((msg) => {
                                            const isMine = String(msg.sender) === String(currentUserId);
                                            return (
                                                <div
                                                    key={msg._id}
                                                    className={`flex flex-col max-w-[82%] ${
                                                        isMine ? 'self-end items-end' : 'self-start items-start'
                                                    }`}
                                                >
                                                    <div
                                                        className={`px-3.5 py-2 rounded-2xl text-xs leading-relaxed ${
                                                            isMine
                                                                ? 'bg-[#1D1D1F] text-white'
                                                                : 'bg-white border border-black/[0.08] text-[#1D1D1F]'
                                                        }`}
                                                    >
                                                        {msg.text}
                                                    </div>
                                                    <span className="text-[10px] text-[#52525B] mt-1 px-1">
                                                        {isMine ? 'You' : activeEntry.peerName} ·{' '}
                                                        {new Date(msg.createdAt).toLocaleTimeString([], {
                                                            hour: '2-digit',
                                                            minute: '2-digit'
                                                        })}
                                                    </span>
                                                </div>
                                            );
                                        })
                                    )}
                                </div>

                                {/* Safety Quick Links */}
                                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                                    <p className="text-xs text-[#52525B]">
                                        Need to review submitted reports or blocked users?
                                    </p>
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => navigate('/home/settings/privacy/reports')}
                                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-black/[0.08] text-[#1D1D1F] text-xs font-semibold hover:bg-[#F2F2F7] transition-all cursor-pointer"
                                        >
                                            <span>My reports</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => navigate('/home/settings/privacy/blocked')}
                                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-black/[0.08] text-[#1D1D1F] text-xs font-semibold hover:bg-[#F2F2F7] transition-all cursor-pointer"
                                        >
                                            <Ban className="w-3.5 h-3.5 text-rose-600" />
                                            <span>Blocked accounts</span>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="py-12 text-center text-xs text-[#52525B]">
                                Select a conversation on the left to view messages.
                            </div>
                        )}
                    </section>
                </div>
            )}

            <div className="pt-2">
                <button
                    type="button"
                    onClick={() => navigate('/home')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#52525B] hover:text-[#1D1D1F] transition-colors cursor-pointer"
                >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to Home</span>
                </button>
            </div>

            {/* Report Specific User Modal */}
            {reportTarget && (
                <ReportModal
                    reportedUser={reportTarget.peer}
                    callSessionId={reportTarget.roomId}
                    onClose={() => setReportTarget(null)}
                />
            )}
        </div>
    );
};

export default HistoryPage;
