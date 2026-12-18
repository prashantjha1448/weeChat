import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import {
    Users, Plus, Search, Video, Mic, MessageSquare,
    RefreshCw, Lock, ArrowRight, Calendar, Clock, Share2, X
} from 'lucide-react';
import CreateRoomModal from '../components/CreateRoomModal';
import { getActiveRoomsApi, joinRoomApi } from '../services/customRoom.services';
import { toast } from 'sonner';

const RoomsDashboardPage = () => {
    const navigate = useNavigate();

    const [rooms, setRooms] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedType, setSelectedType] = useState('all');
    const [scheduleFilter, setScheduleFilter] = useState('all'); // 'all', 'live', 'scheduled'
    const [quickCodeInput, setQuickCodeInput] = useState('');
    const [createModalOpen, setCreateModalOpen] = useState(false);
    const [passcodeModalOpen, setPasscodeModalOpen] = useState(false);
    const [inviteModalOpen, setInviteModalOpen] = useState(false);
    const [targetRoomId, setTargetRoomId] = useState(null);
    const [passcodeInput, setPasscodeInput] = useState('');

    const fetchRooms = async () => {
        setLoading(true);
        try {
            const resData = await getActiveRoomsApi();
            setRooms(resData.data || []);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRooms();
    }, []);

    const handleJoinClick = async (roomId, isPrivate = false) => {
        if (isPrivate) {
            setTargetRoomId(roomId);
            setPasscodeModalOpen(true);
            return;
        }

        try {
            await joinRoomApi(roomId);
            navigate(`/home/rooms/${roomId}`);
        } catch (err) {
            const msg = err.response?.data?.message || 'Failed to join room';
            toast.error(msg);
        }
    };

    const handlePasscodeSubmit = async (e) => {
        e.preventDefault();
        if (!targetRoomId || !passcodeInput.trim()) return;

        try {
            await joinRoomApi(targetRoomId, passcodeInput.trim());
            sessionStorage.setItem(`room_passcode_${targetRoomId.toUpperCase()}`, passcodeInput.trim());
            setPasscodeModalOpen(false);
            setPasscodeInput('');
            navigate(`/home/rooms/${targetRoomId}`);
        } catch (err) {
            const msg = err.response?.data?.message || 'Invalid passcode';
            toast.error(msg);
        }
    };

    const handleQuickJoinSubmit = (e) => {
        e.preventDefault();
        if (!quickCodeInput.trim()) return;
        const code = quickCodeInput.trim().toUpperCase();
        setInviteModalOpen(false);
        handleJoinClick(code);
    };

    const handleCopyShareLink = (e, roomId) => {
        e.stopPropagation();
        const shareUrl = `${window.location.origin}/join/${roomId}`;
        navigator.clipboard.writeText(shareUrl);
        toast.success('Room share link copied!', {
            description: shareUrl
        });
    };

    const filteredRooms = rooms.filter((room) => {
        const matchesSearch =
            room.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            room.roomId?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            room.host?.name?.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesType = selectedType === 'all' || room.roomType === selectedType;
        const matchesSchedule =
            scheduleFilter === 'all'
                ? true
                : scheduleFilter === 'scheduled'
                ? Boolean(room.isScheduled)
                : !room.isScheduled;

        return matchesSearch && matchesType && matchesSchedule;
    });

    return (
        <div className="w-full py-2 sm:py-4 pb-20 sm:pb-8 flex flex-col gap-6">
            {/* D06 Header Section */}
            <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#52525B]">
                        03 / GROUP VIDEO
                    </p>
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1D1D1F] mt-1">
                        Find your room
                    </h1>
                    <p className="text-sm text-[#52525B] mt-1.5 max-w-xl">
                        Join live group audio, video, or screen-share lounges — or start a room for up to 100 people.
                    </p>
                </div>

                <div className="flex items-center gap-2.5 w-full md:w-auto">
                    <button
                        type="button"
                        onClick={() => setInviteModalOpen(true)}
                        className="px-4 py-2.5 bg-white hover:bg-[#F2F2F7] border border-black/[0.08] rounded-full text-xs font-semibold text-[#1D1D1F] transition-all cursor-pointer min-h-[42px]"
                    >
                        Join with invite
                    </button>

                    <button
                        type="button"
                        onClick={fetchRooms}
                        className="p-2.5 bg-white border border-black/[0.08] hover:bg-[#F2F2F7] rounded-full text-[#1D1D1F] transition-all cursor-pointer min-w-[42px] min-h-[42px] flex items-center justify-center"
                        title="Refresh rooms list"
                        aria-label="Refresh rooms list"
                    >
                        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                    </button>

                    <button
                        type="button"
                        onClick={() => setCreateModalOpen(true)}
                        className="flex-1 md:flex-initial px-5 py-2.5 bg-[#1D1D1F] hover:bg-black active:scale-95 text-white text-xs sm:text-sm font-semibold rounded-full transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm min-h-[42px]"
                    >
                        <Plus className="w-4 h-4" />
                        <span>Create room</span>
                    </button>
                </div>
            </header>

            {/* Search + Quick Join Bar */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                <div className="md:col-span-2 relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#52525B]" />
                    <input
                        type="text"
                        placeholder="Search rooms by name or topic..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-11 pr-4 py-3 bg-white border border-black/[0.08] rounded-2xl text-sm text-[#1D1D1F] placeholder-[#6E6E73] focus:outline-none focus:border-[#0071E3] focus:ring-2 focus:ring-[#0071E3]/15 transition-all"
                    />
                </div>

                <form onSubmit={handleQuickJoinSubmit} className="relative flex items-center">
                    <input
                        type="text"
                        placeholder="Room code (e.g. WEECHAT-X7K9)"
                        value={quickCodeInput}
                        onChange={(e) => setQuickCodeInput(e.target.value)}
                        className="w-full pl-4 pr-12 py-3 bg-white border border-black/[0.08] rounded-2xl text-sm font-mono text-[#1D1D1F] placeholder-[#6E6E73] focus:outline-none focus:border-[#0071E3] focus:ring-2 focus:ring-[#0071E3]/15 transition-all"
                    />
                    <button
                        type="submit"
                        disabled={!quickCodeInput.trim()}
                        aria-label="Join with room code"
                        className="absolute right-2 p-2 rounded-xl bg-[#1D1D1F] text-white hover:bg-black disabled:opacity-30 transition-all cursor-pointer"
                    >
                        <ArrowRight className="w-4 h-4" />
                    </button>
                </form>
            </div>

            {/* Filter Chips */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-center gap-1 p-1 bg-white border border-black/[0.08] rounded-full text-xs font-semibold">
                    <button
                        type="button"
                        onClick={() => setScheduleFilter('all')}
                        className={`px-4 py-1.5 rounded-full transition-all cursor-pointer ${
                            scheduleFilter === 'all' ? 'bg-[#1D1D1F] text-white' : 'text-[#52525B] hover:text-[#1D1D1F]'
                        }`}
                    >
                        All rooms
                    </button>
                    <button
                        type="button"
                        onClick={() => setScheduleFilter('live')}
                        className={`px-4 py-1.5 rounded-full transition-all cursor-pointer flex items-center gap-1.5 ${
                            scheduleFilter === 'live' ? 'bg-[#1D1D1F] text-white' : 'text-[#52525B] hover:text-[#1D1D1F]'
                        }`}
                    >
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        Live now
                    </button>
                    <button
                        type="button"
                        onClick={() => setScheduleFilter('scheduled')}
                        className={`px-4 py-1.5 rounded-full transition-all cursor-pointer flex items-center gap-1.5 ${
                            scheduleFilter === 'scheduled' ? 'bg-[#1D1D1F] text-white' : 'text-[#52525B] hover:text-[#1D1D1F]'
                        }`}
                    >
                        <Calendar className="w-3.5 h-3.5" />
                        Scheduled
                    </button>
                </div>

                <div className="flex items-center gap-2 overflow-x-auto pb-1 max-w-full">
                    {[
                        { id: 'all', label: 'All formats' },
                        { id: 'video', label: 'Video', icon: Video },
                        { id: 'audio', label: 'Audio', icon: Mic },
                        { id: 'chat', label: 'Text chat', icon: MessageSquare }
                    ].map((tag) => {
                        const Icon = tag.icon;
                        const isSelected = selectedType === tag.id;
                        return (
                            <button
                                key={tag.id}
                                type="button"
                                onClick={() => setSelectedType(tag.id)}
                                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer shrink-0 border ${
                                    isSelected
                                        ? 'bg-[#1D1D1F] text-white border-[#1D1D1F]'
                                        : 'bg-white border-black/[0.08] text-[#52525B] hover:bg-[#F2F2F7] hover:text-[#1D1D1F]'
                                }`}
                            >
                                {Icon && <Icon className="w-3.5 h-3.5" />}
                                <span>{tag.label}</span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Rooms Grid */}
            <div>
                {loading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        {[1, 2, 3].map((n) => (
                            <div key={n} className="h-52 bg-white border border-black/[0.08] rounded-3xl animate-pulse p-6" />
                        ))}
                    </div>
                ) : filteredRooms.length === 0 ? (
                    <div className="bg-white border border-black/[0.08] rounded-3xl p-12 text-center max-w-md mx-auto shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex flex-col items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-[#F2F2F7] flex items-center justify-center text-[#1D1D1F]">
                            <Users className="w-5 h-5" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-[#1D1D1F]">No matching rooms</h2>
                            <p className="text-xs text-[#52525B] mt-1">
                                Be the first host to start a live video lounge for up to 100 participants.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setCreateModalOpen(true)}
                            className="px-6 py-2.5 bg-[#1D1D1F] text-white text-xs font-semibold rounded-full hover:bg-black transition-all cursor-pointer"
                        >
                            Create room
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        {filteredRooms.map((room) => (
                            <article
                                key={room._id}
                                className="bg-white border border-black/[0.08] hover:border-black/20 rounded-3xl p-5 shadow-[0_4px_20px_rgba(0,0,0,0.03)] hover:shadow-[0_12px_32px_rgba(0,0,0,0.06)] transition-all duration-200 flex flex-col justify-between group"
                            >
                                <div>
                                    {/* Badges Row */}
                                    <div className="flex items-center justify-between gap-2 mb-3.5">
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                            <span className="px-2.5 py-1 bg-[#F2F2F7] border border-black/[0.06] rounded-full text-[11px] font-semibold text-[#1D1D1F] uppercase tracking-wider">
                                                {room.roomType === 'all' ? 'Video & Chat' : room.roomType}
                                            </span>
                                            {room.isPrivate && (
                                                <span className="px-2 py-1 bg-amber-50 border border-amber-200 rounded-full text-[10px] font-semibold text-amber-800 inline-flex items-center gap-1">
                                                    <Lock className="w-3 h-3" />
                                                    Private
                                                </span>
                                            )}
                                            {room.isScheduled && (
                                                <span className="px-2 py-1 bg-[#0071E3]/10 border border-[#0071E3]/20 rounded-full text-[10px] font-semibold text-[#0071E3] inline-flex items-center gap-1">
                                                    <Clock className="w-3 h-3" />
                                                    Scheduled
                                                </span>
                                            )}
                                        </div>

                                        <div className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 border border-emerald-200 rounded-full text-xs font-semibold text-emerald-700 shrink-0">
                                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                            <span>{room.participantCount || 0} / {room.maxParticipants || 100} in room</span>
                                        </div>
                                    </div>

                                    {room.isScheduled && room.scheduledAt && (
                                        <div className="mb-2.5 px-3 py-1.5 bg-[#F2F2F7] rounded-xl text-[11px] text-[#52525B] flex items-center gap-1.5">
                                            <Calendar className="w-3.5 h-3.5 text-[#1D1D1F]" />
                                            <span>
                                                {new Date(room.scheduledAt).toLocaleString(undefined, {
                                                    dateStyle: 'medium',
                                                    timeStyle: 'short'
                                                })}
                                            </span>
                                        </div>
                                    )}

                                    <h3 className="text-base sm:text-lg font-bold text-[#1D1D1F] line-clamp-1">
                                        {room.title}
                                    </h3>
                                    <p className="text-xs text-[#52525B] mt-1 line-clamp-2 leading-relaxed">
                                        {room.description || 'Open live room — drop in cleanly to talk or listen.'}
                                    </p>
                                </div>

                                <div className="mt-5 pt-4 border-t border-black/[0.06] flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2 min-w-0">
                                        <div className="w-7 h-7 rounded-full bg-[#F2F2F7] border border-black/[0.08] text-[#1D1D1F] font-bold text-xs flex items-center justify-center uppercase overflow-hidden shrink-0">
                                            {room.host?.avatar ? (
                                                <img
                                                    src={room.host.avatar}
                                                    alt={room.host?.name ? `${room.host.name}'s avatar` : 'Host avatar'}
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                room.host?.name?.charAt(0) || 'H'
                                            )}
                                        </div>
                                        <span className="text-xs font-medium text-[#52525B] truncate">
                                            {room.host?.name || 'Host'}
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-2 shrink-0">
                                        <button
                                            type="button"
                                            onClick={(e) => handleCopyShareLink(e, room.roomId)}
                                            className="p-2.5 bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[#1D1D1F] rounded-full transition-all cursor-pointer"
                                            title="Copy invite link"
                                            aria-label="Copy invite link"
                                        >
                                            <Share2 className="w-3.5 h-3.5" />
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => handleJoinClick(room.roomId, room.isPrivate)}
                                            className="px-4 py-2 bg-[#1D1D1F] hover:bg-black active:scale-95 text-white text-xs font-semibold rounded-full transition-all cursor-pointer flex items-center gap-1 min-h-[38px]"
                                        >
                                            <span>Join room</span>
                                            <ArrowRight className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </div>

            {/* Create Room Modal */}
            <CreateRoomModal
                isOpen={createModalOpen}
                onClose={() => setCreateModalOpen(false)}
                onRoomCreated={(newRoom) => {
                    if (newRoom.isScheduled) {
                        fetchRooms();
                    } else {
                        navigate(`/home/rooms/${newRoom.roomId}`);
                    }
                }}
            />

            {/* Join with Invite Code Modal */}
            {inviteModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
                    <div className="w-full max-w-sm bg-white rounded-3xl p-6 border border-black/[0.08] shadow-2xl flex flex-col gap-4">
                        <div className="flex items-center justify-between">
                            <h3 className="text-base font-bold text-[#1D1D1F]">Join with invite code</h3>
                            <button
                                type="button"
                                onClick={() => setInviteModalOpen(false)}
                                className="p-1.5 rounded-full text-[#52525B] hover:text-[#1D1D1F] hover:bg-[#F2F2F7] cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <p className="text-xs text-[#52525B]">
                            Paste a room code or invite ID shared by a host.
                        </p>
                        <form onSubmit={handleQuickJoinSubmit} className="flex flex-col gap-3">
                            <input
                                type="text"
                                placeholder="e.g. WEECHAT-X7K9"
                                value={quickCodeInput}
                                onChange={(e) => setQuickCodeInput(e.target.value)}
                                className="w-full px-4 py-3 bg-[#F2F2F7] border border-black/[0.08] rounded-2xl text-sm font-mono text-[#1D1D1F] focus:outline-none focus:bg-white focus:border-[#0071E3]"
                                autoFocus
                            />
                            <button
                                type="submit"
                                disabled={!quickCodeInput.trim()}
                                className="w-full py-3 bg-[#1D1D1F] text-white text-xs font-semibold rounded-full hover:bg-black disabled:opacity-40 transition-all cursor-pointer"
                            >
                                Continue to room
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* Private Room Passcode Modal */}
            {passcodeModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
                    <div className="w-full max-w-sm bg-white rounded-3xl p-6 border border-black/[0.08] shadow-2xl flex flex-col gap-4">
                        <div className="flex items-center justify-between">
                            <h3 className="text-base font-bold text-[#1D1D1F] flex items-center gap-2">
                                <Lock className="w-4 h-4 text-[#1D1D1F]" />
                                Private Room Passcode
                            </h3>
                            <button
                                type="button"
                                onClick={() => setPasscodeModalOpen(false)}
                                className="p-1.5 rounded-full text-[#52525B] hover:text-[#1D1D1F] hover:bg-[#F2F2F7] cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <form onSubmit={handlePasscodeSubmit} className="flex flex-col gap-4">
                            <input
                                type="password"
                                placeholder="Enter room passcode"
                                value={passcodeInput}
                                onChange={(e) => setPasscodeInput(e.target.value)}
                                className="w-full px-4 py-3 bg-[#F2F2F7] border border-black/[0.08] rounded-2xl text-sm font-mono text-[#1D1D1F] focus:outline-none focus:bg-white focus:border-[#0071E3] transition-all"
                            />
                            <button
                                type="submit"
                                className="w-full py-3 bg-[#1D1D1F] text-white text-xs font-semibold rounded-full hover:bg-black transition-all cursor-pointer"
                            >
                                Unlock & Join Room
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default RoomsDashboardPage;
