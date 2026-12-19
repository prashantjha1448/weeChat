import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useWebRTC } from '../hooks/useWebRTC';
import { Mic, MicOff, Video, VideoOff, FastForward, PhoneOff, ShieldAlert, Ban, MessageSquare, Minimize2, Maximize2 } from 'lucide-react';
import InCallChat from './InCallChat';

const formatCallTime = (secs) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
};

/**
 * VideoCallScreen — 1-on-1 Live Call matching Figma D04 (Light Apple Glass palette + preserved WebRTC)
 */
const VideoCallScreen = ({
    roomId,
    isCaller,
    matchedPeer,
    matchScore,
    matchLanguage = 'English',
    onSkip,
    onEnd,
    onReport,
    onBlock
}) => {
    const localVideoRef = useRef(null);
    const remoteVideoRef = useRef(null);
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);
    const [elapsedSeconds, setElapsedSeconds] = useState(0);
    const [selfPipMinimized, setSelfPipMinimized] = useState(false);

    const {
        localStream,
        remoteStream,
        audioMuted,
        videoOff,
        connectionState,
        toggleAudio,
        toggleVideo,
        skipCall,
        stopAllTracks
    } = useWebRTC(roomId, isCaller, onSkip);

    useEffect(() => {
        setElapsedSeconds(0);
        const timer = setInterval(() => {
            setElapsedSeconds((prev) => prev + 1);
        }, 1000);
        return () => clearInterval(timer);
    }, [roomId]);

    useEffect(() => {
        if (localVideoRef.current && localStream) {
            localVideoRef.current.srcObject = localStream;
            localVideoRef.current.play?.().catch(() => {});
        }
    }, [localStream]);

    useEffect(() => {
        if (remoteVideoRef.current && remoteStream) {
            remoteVideoRef.current.srcObject = remoteStream;
            remoteVideoRef.current.play?.().catch(() => {});
        }
    }, [remoteStream]);

    // Keyboard Shortcuts: Space = Next match, Esc = End call
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
            if (e.code === 'Space') {
                e.preventDefault();
                handleSkip();
            } else if (e.code === 'Escape') {
                e.preventDefault();
                handleEnd();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [roomId]);

    const handleSkip = () => {
        skipCall();
        if (onSkip) onSkip();
    };

    const handleEnd = () => {
        stopAllTracks();
        if (onEnd) onEnd();
    };

    // Safety Rule: Immediately disconnect call as soon as Report or Block is pressed
    const handleReportClick = () => {
        stopAllTracks();
        if (onReport) onReport(matchedPeer, roomId);
    };

    const handleBlockClick = () => {
        stopAllTracks();
        if (onBlock) onBlock(matchedPeer);
    };

    const handleNewMessage = useCallback(() => {
        setIsChatOpen((open) => {
            if (!open) {
                setUnreadCount((prev) => prev + 1);
            }
            return open;
        });
    }, []);

    const handleToggleChat = () => {
        setIsChatOpen((prev) => {
            if (!prev) setUnreadCount(0);
            return !prev;
        });
    };

    const peerName = matchedPeer?.name || 'Stranger';
    const timeLabel = formatCallTime(elapsedSeconds);

    return (
        <div className="w-full flex flex-col gap-4 text-left">
            {/* Screen Heading matching D04 */}
            <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="space-y-1">
                    <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#0071E3]">
                        ● CONNECTED / {timeLabel}
                    </p>
                    <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#1D1D1F]">
                        You&apos;re chatting with {peerName}
                    </h1>
                    <p className="text-xs sm:text-sm text-[#52525B]">
                        Random match • {matchLanguage} • {matchScore || 92}% match
                    </p>
                </div>
            </div>

            {/* Video Stage Container */}
            <div className="w-full h-[380px] sm:h-[480px] lg:h-[540px] rounded-[18px] bg-neutral-900 border border-neutral-200/80 shadow-sm relative overflow-hidden flex items-center justify-center">
                {remoteStream ? (
                    <video
                        ref={remoteVideoRef}
                        autoPlay
                        playsInline
                        className="w-full h-full object-cover"
                    />
                ) : (
                    <div className="flex flex-col items-center gap-3 text-neutral-300 px-6 text-center">
                        <div className="w-11 h-11 rounded-full border-2 border-neutral-600 border-t-white animate-spin" />
                        <p className="text-sm font-medium text-white">
                            {connectionState === 'connecting' ? 'Connecting video stream with stranger...' : 'Connecting...'}
                        </p>
                        <p className="text-xs text-neutral-400">Encrypted peer-to-peer WebRTC session</p>
                    </div>
                )}

                {/* Top-Left LIVE Pill */}
                <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-[#1D1D1F]/85 backdrop-blur-md text-white text-[11px] font-bold">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    LIVE / {timeLabel}
                </span>

                {/* Bottom-Left Peer Badge */}
                <span className="absolute bottom-3 left-3 inline-flex items-center h-7 px-3 rounded-full bg-[#1D1D1F]/85 backdrop-blur-md text-white text-[11px] font-bold">
                    {peerName}
                </span>

                {/* Floating Bottom-Right Self PiP (Minimize / Maximize) */}
                {selfPipMinimized ? (
                    <button
                        type="button"
                        onClick={() => setSelfPipMinimized(false)}
                        className="absolute bottom-3 right-3 z-10 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1D1D1F]/85 backdrop-blur-md text-white text-xs font-semibold border border-white/20 hover:bg-black transition-all cursor-pointer shadow-lg"
                        title="Maximize your video preview"
                    >
                        <Maximize2 className="w-3.5 h-3.5" />
                        <span>Show You</span>
                    </button>
                ) : (
                    <div className="absolute bottom-3 right-3 w-28 sm:w-44 h-36 sm:h-32 bg-neutral-950 rounded-2xl border-2 border-white/25 shadow-xl overflow-hidden z-10">
                        <button
                            type="button"
                            onClick={() => setSelfPipMinimized(true)}
                            aria-label="Minimize your video preview"
                            title="Minimize self preview"
                            className="absolute top-1.5 right-1.5 z-20 p-1 rounded-full bg-black/60 hover:bg-black/80 text-white border border-white/15 cursor-pointer"
                        >
                            <Minimize2 className="w-3 h-3" />
                        </button>
                        {localStream && !videoOff ? (
                            <video
                                ref={localVideoRef}
                                autoPlay
                                playsInline
                                muted
                                className="w-full h-full object-cover scale-x-[-1]"
                            />
                        ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center text-[11px] text-neutral-300 font-semibold bg-neutral-900 gap-1">
                                <VideoOff className="w-4 h-4 text-neutral-400" />
                                <span>Camera Off</span>
                            </div>
                        )}
                        <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-full bg-black/65 text-[10px] text-white font-semibold">
                            You
                        </span>
                    </div>
                )}

                {/* In-Call Text Chat Drawer */}
                <InCallChat
                    roomId={roomId}
                    isOpen={isChatOpen}
                    onClose={() => setIsChatOpen(false)}
                    onNewMessage={handleNewMessage}
                />
            </div>

            {/* Bottom Call Control Dock matching D04 */}
            <div className="w-full rounded-[16px] bg-white border border-neutral-200/80 shadow-xs p-3 sm:px-5 flex flex-wrap items-center justify-between gap-2.5">
                {/* Left Utility Controls */}
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={toggleAudio}
                        className={`min-h-[44px] px-3.5 rounded-[12px] text-xs font-bold flex items-center gap-1.5 border transition-colors cursor-pointer ${
                            audioMuted
                                ? 'bg-red-50 border-red-200 text-red-700'
                                : 'bg-[#F5F5F7] hover:bg-neutral-200/70 border-neutral-200 text-[#1D1D1F]'
                        }`}
                    >
                        {audioMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                        <span>{audioMuted ? 'Mic off' : 'Mic'}</span>
                    </button>

                    <button
                        type="button"
                        onClick={toggleVideo}
                        className={`min-h-[44px] px-3.5 rounded-[12px] text-xs font-bold flex items-center gap-1.5 border transition-colors cursor-pointer ${
                            videoOff
                                ? 'bg-red-50 border-red-200 text-red-700'
                                : 'bg-[#F5F5F7] hover:bg-neutral-200/70 border-neutral-200 text-[#1D1D1F]'
                        }`}
                    >
                        {videoOff ? <VideoOff className="w-4 h-4" /> : <Video className="w-4 h-4" />}
                        <span>{videoOff ? 'Cam off' : 'Camera'}</span>
                    </button>

                    <button
                        type="button"
                        onClick={handleToggleChat}
                        className={`relative min-h-[44px] px-3.5 rounded-[12px] text-xs font-bold flex items-center gap-1.5 border transition-colors cursor-pointer ${
                            isChatOpen
                                ? 'bg-[#0071E3] border-[#0071E3] text-white'
                                : 'bg-[#F5F5F7] hover:bg-neutral-200/70 border-neutral-200 text-[#1D1D1F]'
                        }`}
                    >
                        <MessageSquare className="w-4 h-4" />
                        <span>Chat</span>
                        {unreadCount > 0 && !isChatOpen && (
                            <span className="ml-1 inline-flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold text-white">
                                {unreadCount > 9 ? '9+' : unreadCount}
                            </span>
                        )}
                    </button>

                    <button
                        type="button"
                        onClick={handleReportClick}
                        className="min-h-[44px] px-3.5 rounded-[12px] text-xs font-bold flex items-center gap-1.5 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 transition-colors cursor-pointer"
                    >
                        <ShieldAlert className="w-4 h-4" />
                        <span>Report</span>
                    </button>

                    <button
                        type="button"
                        onClick={handleBlockClick}
                        className="min-h-[44px] px-3.5 rounded-[12px] text-xs font-bold flex items-center gap-1.5 bg-[#F5F5F7] hover:bg-neutral-200/70 border border-neutral-200 text-[#52525B] transition-colors cursor-pointer"
                    >
                        <Ban className="w-4 h-4" />
                        <span>Block</span>
                    </button>
                </div>

                {/* Right Primary Actions */}
                <div className="flex items-center gap-2 ml-auto">
                    <button
                        type="button"
                        onClick={handleSkip}
                        className="min-h-[44px] px-4 rounded-[12px] bg-[#1D1D1F] hover:bg-black text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
                    >
                        <span>Next match</span>
                        <FastForward className="w-4 h-4" />
                    </button>

                    <button
                        type="button"
                        onClick={handleEnd}
                        className="min-h-[44px] px-4 rounded-[12px] bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                        <PhoneOff className="w-4 h-4" />
                        <span>End call</span>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default VideoCallScreen;
