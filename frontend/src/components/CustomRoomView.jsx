import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router';
import { useSelector } from 'react-redux';
import {
    Mic, MicOff, Video, VideoOff, Monitor, MessageSquare,
    Users, LogOut, Copy, Trash2, Send, X, Radio, Share2, ArrowLeft
} from 'lucide-react';
import { useCustomRoom } from '../hooks/useCustomRoom';
import { getRoomDetailsApi, endRoomApi } from '../services/customRoom.services';
import { toast } from 'sonner';

const CustomRoomView = () => {
    const { roomId } = useParams();
    const navigate = useNavigate();
    const { user } = useSelector((state) => state.auth);

    const [roomInfo, setRoomInfo] = useState(null);
    const [chatOpen, setChatOpen] = useState(() => (typeof window !== 'undefined' ? window.innerWidth >= 1024 : true));
    const [rosterOpen, setRosterOpen] = useState(false);
    const [messageInput, setMessageInput] = useState('');

    const {
        localStream,
        remoteStreams,
        participants,
        messages,
        isMuted,
        isCameraOff,
        isSharingScreen,
        hostId,
        roomEnded,
        toggleMic,
        toggleCamera,
        toggleScreenShare,
        sendMessage,
        kickUser,
        endRoom
    } = useCustomRoom(roomId, user);

    useEffect(() => {
        const fetchDetails = async () => {
            try {
                const resData = await getRoomDetailsApi(roomId);
                setRoomInfo(resData.data);
            } catch {
                toast.error('Room not found or has ended');
                navigate('/home/rooms');
            }
        };

        if (roomId) fetchDetails();
    }, [roomId, navigate]);

    useEffect(() => {
        if (roomEnded) {
            setTimeout(() => {
                navigate('/home/rooms');
            }, 1500);
        }
    }, [roomEnded, navigate]);

    const isHost = String(hostId || roomInfo?.hostId?._id) === String(user?._id);

    const handleCopyCode = () => {
        navigator.clipboard.writeText(roomId.toUpperCase());
        toast.success('Room code copied to clipboard!');
    };

    const handleCopyShareLink = () => {
        const shareUrl = `${window.location.origin}/join/${roomId}`;
        navigator.clipboard.writeText(shareUrl);
        toast.success('Room share link copied!', {
            description: shareUrl
        });
    };

    const handleSendMsg = (e) => {
        e.preventDefault();
        if (!messageInput.trim()) return;
        sendMessage(messageInput);
        setMessageInput('');
    };

    const handleLeaveOrEnd = async () => {
        if (isHost) {
            if (window.confirm('Are you sure you want to end this room for all participants?')) {
                endRoom();
                try {
                    await endRoomApi(roomId);
                } catch (e) {
                    console.error(e);
                }
                navigate('/home/rooms');
            }
        } else {
            navigate('/home/rooms');
        }
    };

    return (
        <div className="w-full min-h-[calc(100vh-5.5rem)] flex flex-col gap-4 pb-20 sm:pb-6 font-sans">
            {/* D08 Top Room Header */}
            <header className="px-4 sm:px-6 py-3.5 rounded-3xl bg-white border border-black/[0.08] shadow-[0_4px_18px_rgba(0,0,0,0.03)] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                    <button
                        type="button"
                        onClick={() => navigate('/home/rooms')}
                        className="p-2 rounded-full bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[#1D1D1F] transition-colors cursor-pointer shrink-0"
                        aria-label="Back to rooms"
                    >
                        <ArrowLeft className="w-4 h-4" />
                    </button>

                    <div className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 border border-emerald-200 rounded-full text-[11px] font-bold text-emerald-700 shrink-0">
                        <Radio className="w-3 h-3 animate-pulse" />
                        <span>LIVE ROOM</span>
                    </div>

                    <h1 className="text-base sm:text-lg font-bold text-[#1D1D1F] tracking-tight truncate max-w-[180px] sm:max-w-xs">
                        {roomInfo?.title || 'Group Room'}
                    </h1>

                    <button
                        type="button"
                        onClick={handleCopyCode}
                        className="hidden md:inline-flex items-center gap-1.5 px-3 py-1 bg-[#F2F2F7] hover:bg-[#E5E5EA] rounded-full text-xs font-mono font-semibold text-[#1D1D1F] border border-black/[0.06] transition-colors cursor-pointer"
                        title="Copy room code"
                    >
                        <span>{roomId?.toUpperCase()}</span>
                        <Copy className="w-3 h-3 text-[#52525B]" />
                    </button>

                    <button
                        type="button"
                        onClick={handleCopyShareLink}
                        className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 bg-[#1D1D1F] text-white hover:bg-black rounded-full text-xs font-semibold transition-colors cursor-pointer"
                        title="Copy shareable invite link"
                    >
                        <Share2 className="w-3 h-3" />
                        <span>Invite</span>
                    </button>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                    <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-[#F2F2F7] rounded-full text-xs font-semibold text-[#1D1D1F] border border-black/[0.06]">
                        <Users className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{participants.length} in room</span>
                        <span className="text-[#A1A1AA]">·</span>
                        <span className="text-[#52525B]">{Math.max(0, (roomInfo?.maxParticipants || 100) - participants.length)} open</span>
                    </div>

                    <button
                        type="button"
                        onClick={handleLeaveOrEnd}
                        className="px-4 py-2 bg-rose-600 hover:bg-rose-700 active:scale-95 text-white text-xs font-semibold rounded-full transition-all cursor-pointer min-h-[38px]"
                    >
                        {isHost ? 'End room' : 'Leave room'}
                    </button>
                </div>
            </header>

            {/* D08 Two-Column Stage (Video Grid + Side Panel) */}
            <div className="flex-1 flex flex-col lg:flex-row gap-4 min-h-0 relative">
                {/* Main Video Grid Area */}
                <div className="flex-1 flex flex-col gap-4 min-w-0">
                    <div className="flex-1 rounded-3xl bg-white border border-black/[0.08] p-3 sm:p-4 shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex items-center justify-center min-h-[360px]">
                        <div
                            className={`w-full grid gap-3 sm:gap-4 ${
                                participants.length <= 1
                                    ? 'grid-cols-1 max-w-2xl'
                                    : participants.length <= 4
                                    ? 'grid-cols-1 sm:grid-cols-2'
                                    : participants.length <= 9
                                    ? 'grid-cols-2 md:grid-cols-3'
                                    : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'
                            }`}
                        >
                            {/* Local User Tile */}
                            <div className="relative aspect-video rounded-2xl bg-[#1D1D1F] border border-black/[0.08] overflow-hidden flex items-center justify-center">
                                {!isCameraOff && localStream ? (
                                    <video
                                        ref={(el) => {
                                            if (el) el.srcObject = localStream;
                                        }}
                                        autoPlay
                                        playsInline
                                        muted
                                        className="w-full h-full object-cover transform -scale-x-100"
                                    />
                                ) : (
                                    <div className="flex flex-col items-center justify-center gap-2">
                                        <div className="w-14 h-14 rounded-full bg-white/15 border border-white/20 flex items-center justify-center text-lg font-bold text-white uppercase overflow-hidden">
                                            {user?.avatar ? (
                                                <img
                                                    src={user.avatar}
                                                    alt={user?.name ? `${user.name}'s avatar` : 'User avatar'}
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                user?.name?.charAt(0) || 'U'
                                            )}
                                        </div>
                                        <span className="text-xs text-white/75 font-medium">Camera is off</span>
                                    </div>
                                )}

                                <div className="absolute bottom-2.5 left-2.5 px-3 py-1 bg-black/65 backdrop-blur-md rounded-full text-xs font-semibold text-white flex items-center gap-2 border border-white/10">
                                    <span>You {isHost ? '(Host)' : ''}</span>
                                    {isMuted ? (
                                        <MicOff className="w-3 h-3 text-rose-400" />
                                    ) : (
                                        <Mic className="w-3 h-3 text-emerald-400" />
                                    )}
                                </div>
                            </div>

                            {/* Remote Participants */}
                            {participants
                                .filter((p) => String(p.userId) !== String(user?._id))
                                .map((peer) => {
                                    const stream = remoteStreams.get(peer.socketId);
                                    return (
                                        <div
                                            key={peer.socketId || peer.userId}
                                            className="relative aspect-video rounded-2xl bg-[#1D1D1F] border border-black/[0.08] overflow-hidden flex items-center justify-center"
                                        >
                                            {stream && !peer.isCameraOff ? (
                                                <video
                                                    ref={(el) => {
                                                        if (el) el.srcObject = stream;
                                                    }}
                                                    autoPlay
                                                    playsInline
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <div className="flex flex-col items-center justify-center gap-2">
                                                    <div className="w-14 h-14 rounded-full bg-white/15 border border-white/20 flex items-center justify-center text-lg font-bold text-white uppercase overflow-hidden">
                                                        {peer.avatar ? (
                                                            <img
                                                                src={peer.avatar}
                                                                alt={peer?.name ? `${peer.name}'s avatar` : 'Participant avatar'}
                                                                className="w-full h-full object-cover"
                                                            />
                                                        ) : (
                                                            peer.name?.charAt(0) || 'P'
                                                        )}
                                                    </div>
                                                    <span className="text-xs text-white/75 font-medium">{peer.name}</span>
                                                </div>
                                            )}

                                            <div className="absolute bottom-2.5 left-2.5 px-3 py-1 bg-black/65 backdrop-blur-md rounded-full text-xs font-semibold text-white flex items-center gap-2 border border-white/10">
                                                <span>
                                                    {peer.name} {peer.role === 'host' ? '(Host)' : ''}
                                                </span>
                                                {peer.isMuted ? (
                                                    <MicOff className="w-3 h-3 text-rose-400" />
                                                ) : (
                                                    <Mic className="w-3 h-3 text-emerald-400" />
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                        </div>
                    </div>

                    {/* Light Apple Glass Control Dock */}
                    <div className="flex flex-wrap items-center justify-center gap-2.5 px-4 py-3 bg-white border border-black/[0.08] rounded-full shadow-[0_6px_24px_rgba(0,0,0,0.04)] mx-auto">
                        <button
                            type="button"
                            onClick={toggleMic}
                            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold border transition-all cursor-pointer min-h-[42px] ${
                                isMuted
                                    ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                                    : 'bg-[#F2F2F7] text-[#1D1D1F] border-black/[0.08] hover:bg-[#E5E5EA]'
                            }`}
                            title={isMuted ? 'Unmute mic' : 'Mute mic'}
                        >
                            {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                            <span className="hidden sm:inline">{isMuted ? 'Mic off' : 'Mic on'}</span>
                        </button>

                        <button
                            type="button"
                            onClick={toggleCamera}
                            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold border transition-all cursor-pointer min-h-[42px] ${
                                isCameraOff
                                    ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                                    : 'bg-[#F2F2F7] text-[#1D1D1F] border-black/[0.08] hover:bg-[#E5E5EA]'
                            }`}
                            title={isCameraOff ? 'Turn camera on' : 'Turn camera off'}
                        >
                            {isCameraOff ? <VideoOff className="w-4 h-4" /> : <Video className="w-4 h-4" />}
                            <span className="hidden sm:inline">{isCameraOff ? 'Camera off' : 'Camera on'}</span>
                        </button>

                        <button
                            type="button"
                            onClick={toggleScreenShare}
                            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold border transition-all cursor-pointer min-h-[42px] ${
                                isSharingScreen
                                    ? 'bg-[#0071E3] text-white border-[#0071E3]'
                                    : 'bg-[#F2F2F7] text-[#1D1D1F] border-black/[0.08] hover:bg-[#E5E5EA]'
                            }`}
                            title={isSharingScreen ? 'Stop screen share' : 'Share screen'}
                        >
                            <Monitor className="w-4 h-4" />
                            <span className="hidden sm:inline">{isSharingScreen ? 'Sharing' : 'Share screen'}</span>
                        </button>

                        <div className="w-px h-5 bg-black/10 mx-0.5 hidden sm:block" />

                        <button
                            type="button"
                            onClick={() => {
                                setChatOpen((prev) => !prev);
                                setRosterOpen(false);
                            }}
                            className={`relative inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold border transition-all cursor-pointer min-h-[42px] ${
                                chatOpen
                                    ? 'bg-[#1D1D1F] text-white border-[#1D1D1F]'
                                    : 'bg-[#F2F2F7] text-[#1D1D1F] border-black/[0.08] hover:bg-[#E5E5EA]'
                            }`}
                            title="Room chat"
                        >
                            <MessageSquare className="w-4 h-4" />
                            <span className="hidden sm:inline">Chat</span>
                            {messages.length > 0 && !chatOpen && (
                                <span className="w-2 h-2 rounded-full bg-[#0071E3]" />
                            )}
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                setRosterOpen((prev) => !prev);
                                setChatOpen(false);
                            }}
                            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold border transition-all cursor-pointer min-h-[42px] ${
                                rosterOpen
                                    ? 'bg-[#1D1D1F] text-white border-[#1D1D1F]'
                                    : 'bg-[#F2F2F7] text-[#1D1D1F] border-black/[0.08] hover:bg-[#E5E5EA]'
                            }`}
                            title="People in room"
                        >
                            <Users className="w-4 h-4" />
                            <span className="hidden sm:inline">People ({participants.length})</span>
                        </button>

                        <button
                            type="button"
                            onClick={handleLeaveOrEnd}
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-all cursor-pointer min-h-[42px]"
                            title={isHost ? 'End room' : 'Leave room'}
                        >
                            <LogOut className="w-4 h-4" />
                            <span className="hidden sm:inline">{isHost ? 'End' : 'Leave'}</span>
                        </button>
                    </div>
                </div>

                {/* Right Side Panel: Room Chat (D08 Split Panel on Desktop / Drawer on Mobile) */}
                {chatOpen && (
                    <aside className="w-full lg:w-80 xl:w-96 h-80 lg:h-auto rounded-3xl bg-white border border-black/[0.08] shadow-[0_4px_20px_rgba(0,0,0,0.04)] flex flex-col overflow-hidden shrink-0">
                        <div className="flex items-center justify-between px-5 py-3.5 border-b border-black/[0.06]">
                            <div className="flex items-center gap-2">
                                <MessageSquare className="w-4 h-4 text-[#1D1D1F]" />
                                <h2 className="text-sm font-bold text-[#1D1D1F]">Room chat</h2>
                            </div>
                            <button
                                type="button"
                                onClick={() => setChatOpen(false)}
                                className="p-1.5 rounded-full text-[#52525B] hover:text-[#1D1D1F] hover:bg-[#F2F2F7] cursor-pointer"
                                aria-label="Close room chat"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="flex-1 p-4 overflow-y-auto flex flex-col gap-3">
                            {messages.length === 0 ? (
                                <div className="text-center my-auto text-xs text-[#52525B]">
                                    No messages yet. Say hello to everyone in the room.
                                </div>
                            ) : (
                                messages.map((msg) => (
                                    <div key={msg.id} className="flex flex-col gap-1">
                                        <div className="flex items-center gap-1.5 text-[11px] text-[#52525B] font-medium">
                                            <span className="font-semibold text-[#1D1D1F]">{msg.senderName}</span>
                                            <span>·</span>
                                            <span>
                                                {new Date(msg.timestamp).toLocaleTimeString([], {
                                                    hour: '2-digit',
                                                    minute: '2-digit'
                                                })}
                                            </span>
                                        </div>
                                        <div className="px-3.5 py-2.5 rounded-2xl bg-[#F2F2F7] text-xs text-[#1D1D1F] leading-relaxed">
                                            {msg.text}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>

                        <form onSubmit={handleSendMsg} className="p-3 border-t border-black/[0.06] flex gap-2 bg-white">
                            <input
                                type="text"
                                placeholder="Write a message..."
                                value={messageInput}
                                onChange={(e) => setMessageInput(e.target.value)}
                                className="flex-1 px-4 py-2.5 bg-[#F2F2F7] border border-black/[0.08] rounded-full text-xs text-[#1D1D1F] placeholder-[#6E6E73] focus:outline-none focus:bg-white focus:border-[#0071E3] transition-all"
                            />
                            <button
                                type="submit"
                                disabled={!messageInput.trim()}
                                aria-label="Send message"
                                className="p-2.5 rounded-full bg-[#1D1D1F] text-white hover:bg-black transition-all cursor-pointer shrink-0 disabled:opacity-40"
                            >
                                <Send className="w-3.5 h-3.5" />
                            </button>
                        </form>
                    </aside>
                )}

                {/* Right Side Panel: Participants Roster */}
                {rosterOpen && (
                    <aside className="w-full lg:w-80 xl:w-96 h-80 lg:h-auto rounded-3xl bg-white border border-black/[0.08] shadow-[0_4px_20px_rgba(0,0,0,0.04)] flex flex-col overflow-hidden shrink-0">
                        <div className="flex items-center justify-between px-5 py-3.5 border-b border-black/[0.06]">
                            <div className="flex items-center gap-2">
                                <Users className="w-4 h-4 text-[#1D1D1F]" />
                                <h2 className="text-sm font-bold text-[#1D1D1F]">
                                    People ({participants.length})
                                </h2>
                            </div>
                            <button
                                type="button"
                                onClick={() => setRosterOpen(false)}
                                className="p-1.5 rounded-full text-[#52525B] hover:text-[#1D1D1F] hover:bg-[#F2F2F7] cursor-pointer"
                                aria-label="Close people panel"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="flex-1 p-3 overflow-y-auto flex flex-col gap-2">
                            {participants.map((peer) => (
                                <div
                                    key={peer.socketId || peer.userId}
                                    className="p-3 bg-[#F2F2F7] border border-black/[0.05] rounded-2xl flex items-center justify-between gap-3"
                                >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                        <div className="w-8 h-8 rounded-full bg-white border border-black/[0.08] flex items-center justify-center font-bold text-xs text-[#1D1D1F] uppercase shrink-0 overflow-hidden">
                                            {peer.avatar ? (
                                                <img
                                                    src={peer.avatar}
                                                    alt={peer?.name ? `${peer.name}'s avatar` : 'Participant avatar'}
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                peer.name?.charAt(0) || 'P'
                                            )}
                                        </div>
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-1.5">
                                                <p className="text-xs font-bold text-[#1D1D1F] truncate">{peer.name}</p>
                                                {peer.role === 'host' && (
                                                    <span className="px-1.5 py-0.5 bg-amber-100 border border-amber-200 rounded text-[9px] font-bold text-amber-800">
                                                        HOST
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-[11px] text-[#52525B] truncate">@{peer.username}</p>
                                        </div>
                                    </div>

                                    {isHost && String(peer.userId) !== String(user?._id) && (
                                        <button
                                            type="button"
                                            onClick={() => kickUser(peer.socketId, peer.userId)}
                                            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition-all cursor-pointer"
                                            title="Remove participant"
                                            aria-label="Remove participant"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    </aside>
                )}
            </div>
        </div>
    );
};

export default CustomRoomView;
