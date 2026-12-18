import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
    ShieldCheck,
    ArrowRight,
    Video,
    VideoOff,
    Mic,
    MicOff,
    Minimize2,
    Maximize2
} from 'lucide-react';
import { toast } from 'sonner';
import VideoCallScreen from '../components/VideoCallScreen';
import ReportModal from '../components/ReportModal';
import api from '../api/axios';
import { useMatchmaking } from '../hooks/useMatchmaking';
import { prewarmMedia, releasePrewarmMedia } from '../hooks/useWebRTC';
import { fetchPreferenceApi } from '../services/profile.services';

/**
 * MatchPage — 1:1 Random Video Flow (Google Meet-style wide preview + circular Mic/Video controls + Dark Green CTA)
 */
const MatchPage = () => {
    const [previewStream, setPreviewStream] = useState(null);
    const [isCameraOn, setIsCameraOn] = useState(true);
    const [isMicOn, setIsMicOn] = useState(true);
    const [isPreviewMinimized, setIsPreviewMinimized] = useState(false);
    const [matchLanguages, setMatchLanguages] = useState(() => {
        const stored = localStorage.getItem('nexus_match_lang');
        return stored ? stored.split(',').map((s) => s.trim()).filter(Boolean) : ['English'];
    });
    const [reportTarget, setReportTarget] = useState(null);
    const previewVideoRef = useRef(null);

    const {
        queueState,
        matchedPeer,
        callRoomId,
        isCaller,
        matchScore,
        joinQueue,
        leaveQueue
    } = useMatchmaking();

    const queueStateRef = useRef(queueState);
    const leaveQueueRef = useRef(leaveQueue);
    useEffect(() => {
        queueStateRef.current = queueState;
    }, [queueState]);
    useEffect(() => {
        leaveQueueRef.current = leaveQueue;
    }, [leaveQueue]);

    useEffect(() => {
        let active = true;

        const initPreview = async () => {
            const stream = await prewarmMedia();
            if (!active) {
                if (queueStateRef.current !== 'matched') {
                    releasePrewarmMedia();
                }
                return;
            }
            if (stream) {
                setPreviewStream(stream);
                const videoTrack = stream.getVideoTracks?.()[0];
                const audioTrack = stream.getAudioTracks?.()[0];
                setIsCameraOn(Boolean(videoTrack && videoTrack.enabled && videoTrack.readyState === 'live'));
                setIsMicOn(Boolean(audioTrack && audioTrack.enabled && audioTrack.readyState === 'live'));
                if (previewVideoRef.current) {
                    previewVideoRef.current.srcObject = stream;
                    previewVideoRef.current.play?.().catch(() => {});
                }
            } else {
                setIsCameraOn(false);
                setIsMicOn(false);
            }
        };

        const loadPreferences = async () => {
            try {
                const res = await fetchPreferenceApi();
                const pref = res?.data || res;
                if (active && Array.isArray(pref?.languages) && pref.languages.length > 0) {
                    setMatchLanguages(pref.languages);
                    localStorage.setItem('nexus_match_lang', pref.languages.join(', '));
                }
            } catch {
                // Keep local default
            }
        };

        initPreview();
        loadPreferences();

        return () => {
            active = false;
            // Release camera & mic hardware ONLY on page unmount when outside an active call
            if (queueStateRef.current !== 'matched') {
                leaveQueueRef.current?.();
                releasePrewarmMedia();
            }
        };
    }, []);

    useEffect(() => {
        const videoEl = previewVideoRef.current;
        if (!videoEl || !previewStream || isPreviewMinimized || !isCameraOn) return;
        if (videoEl.srcObject !== previewStream) {
            videoEl.srcObject = previewStream;
        }
        videoEl.play?.().catch(() => {});
    }, [previewStream, queueState, isPreviewMinimized, isCameraOn]);

    const attachPreviewVideoRef = useCallback((el) => {
        previewVideoRef.current = el;
        if (el && previewStream && isCameraOn && !isPreviewMinimized) {
            if (el.srcObject !== previewStream) {
                el.srcObject = previewStream;
            }
            el.play?.().catch(() => {});
        }
    }, [previewStream, isCameraOn, isPreviewMinimized]);

    const handleToggleCamera = async () => {
        if (isCameraOn) {
            // Stop camera hardware LED immediately when turned off during setup
            if (previewStream) {
                previewStream.getVideoTracks?.().forEach((track) => {
                    track.stop();
                    previewStream.removeTrack(track);
                });
            }
            setIsCameraOn(false);
            return;
        }

        const stream = await prewarmMedia({ video: true, audio: false });
        if (stream && stream.getVideoTracks?.().length > 0) {
            setPreviewStream(stream);
            setIsCameraOn(true);
            if (previewVideoRef.current) {
                previewVideoRef.current.srcObject = stream;
            }
            return;
        }
        toast.error('Camera permission not available yet.');
    };

    const handleToggleMic = async () => {
        if (isMicOn) {
            if (previewStream) {
                previewStream.getAudioTracks?.().forEach((track) => {
                    track.stop();
                    previewStream.removeTrack(track);
                });
            }
            setIsMicOn(false);
            return;
        }

        const stream = await prewarmMedia({ video: false, audio: true });
        if (stream && stream.getAudioTracks?.().length > 0) {
            setPreviewStream(stream);
            setIsMicOn(true);
            return;
        }
        toast.error('Microphone permission not available yet.');
    };

    const handleStartClick = () => {
        joinQueue();
    };

    const handleNextSkip = useCallback(() => {
        joinQueue();
    }, [joinQueue]);

    const handleReportFromCall = (peer, roomId) => {
        leaveQueue();
        setReportTarget({ peer, roomId });
    };

    const handleBlockFromCall = async (peer) => {
        leaveQueue();
        if (!peer?.userId) {
            toast.error('Unable to identify user to block.');
            return;
        }
        try {
            await api.post('blocks/', { blockedUserId: peer.userId });
            toast.success("This user has been blocked. You won't be matched with them again.");
        } catch (err) {
            toast.error(err?.response?.data?.message || 'Failed to block user.');
        }
    };

    return (
        <div className="w-full pt-3 pb-8 text-left">
            {/* STATE 3 (1:1 Live Call) */}
            {queueState === 'matched' && callRoomId ? (
                <VideoCallScreen
                    roomId={callRoomId}
                    isCaller={isCaller}
                    matchedPeer={matchedPeer}
                    matchScore={matchScore}
                    matchLanguage={matchLanguages.join(', ')}
                    onSkip={handleNextSkip}
                    onEnd={leaveQueue}
                    onReport={handleReportFromCall}
                    onBlock={handleBlockFromCall}
                />
            ) : queueState === 'waiting' ? (
                /* STATE 2 (Matching Queue) */
                <div className="flex flex-col gap-5">
                    <div className="space-y-1">
                        <h1 className="text-3xl sm:text-[38px] font-bold tracking-tight text-[#1D1D1F]">
                            Looking for someone...
                        </h1>
                        <p className="text-sm text-[#52525B]">
                            Your camera preview stays private while you wait.
                        </p>
                    </div>

                    <div className="w-full min-h-[420px] sm:min-h-[500px] rounded-[20px] bg-white border border-neutral-200/80 shadow-xs flex flex-col items-center justify-center p-6 text-center gap-4">
                        <div className="w-16 h-16 rounded-2xl bg-[#EEF2FF] border border-indigo-200/70 text-[#0071E3] flex items-center justify-center animate-pulse">
                            <Video className="w-7 h-7" />
                        </div>

                        <span className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-emerald-50 border border-emerald-200/80 text-[11px] font-bold text-emerald-700 uppercase">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-ping" />
                            IN QUEUE
                        </span>

                        <h2 className="text-xl sm:text-2xl font-bold text-[#1D1D1F]">
                            Finding your next chat
                        </h2>
                        <p className="text-xs sm:text-sm text-[#52525B] max-w-sm">
                            Connecting you to the next available 1-on-1 video partner.
                        </p>

                        <button
                            type="button"
                            onClick={leaveQueue}
                            className="mt-2 px-5 py-2.5 rounded-xl bg-neutral-100 hover:bg-neutral-200 border border-neutral-200 text-xs font-bold text-[#1D1D1F] transition-colors cursor-pointer"
                        >
                            Cancel search
                        </button>
                    </div>
                </div>
            ) : (
                /* STATE 1 (Wide Google Meet-style Pre-call Stage + Bottom Control Bar) */
                <div className="flex flex-col gap-5">
                    <div className="space-y-1">
                        <h1 className="text-3xl sm:text-[38px] font-bold tracking-tight text-[#1D1D1F]">
                            Ready to meet someone?
                        </h1>
                        <p className="text-sm text-[#52525B]">
                            Check your video and mic below before entering the live 1:1 queue.
                        </p>
                    </div>

                    {/* Wide Full-Width Video Preview Stage (Double width layout) */}
                    <div
                        className={`w-full relative rounded-[22px] bg-[#1D1D1F] border border-black/[0.08] overflow-hidden flex items-center justify-center shadow-[0_12px_36px_rgba(0,0,0,0.08)] transition-all duration-200 ${
                            isPreviewMinimized
                                ? 'h-[150px] sm:h-[170px]'
                                : 'h-[320px] sm:h-[460px] lg:h-[520px]'
                        }`}
                    >
                        {isPreviewMinimized ? (
                            <div className="w-full h-full bg-white text-[#1D1D1F] flex flex-col sm:flex-row items-center justify-between gap-3 px-6 py-5">
                                <div className="flex items-center gap-3.5">
                                    <div className="w-11 h-11 rounded-2xl bg-[#F2F2F7] border border-black/[0.08] flex items-center justify-center">
                                        {isCameraOn ? (
                                            <Video className="w-5 h-5 text-emerald-700" />
                                        ) : (
                                            <VideoOff className="w-5 h-5 text-rose-600" />
                                        )}
                                    </div>
                                    <div>
                                        <p className="text-sm font-bold text-[#1D1D1F]">Self preview minimized</p>
                                        <p className="text-xs text-[#52525B]">
                                            Camera {isCameraOn ? 'on' : 'off'} · Mic {isMicOn ? 'on' : 'off'}
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setIsPreviewMinimized(false)}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1D1D1F] hover:bg-black text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
                                >
                                    <Maximize2 className="w-3.5 h-3.5" />
                                    <span>Maximize preview</span>
                                </button>
                            </div>
                        ) : !isCameraOn ? (
                            <div className="w-full h-full flex flex-col items-center justify-center bg-[#1D1D1F] text-white px-6 text-center gap-3">
                                <div className="w-16 h-16 rounded-full bg-white/10 border border-white/15 flex items-center justify-center">
                                    <VideoOff className="w-7 h-7 text-rose-400" />
                                </div>
                                <p className="text-base font-semibold text-white">Camera is off</p>
                                <p className="text-xs text-neutral-300 max-w-xs">
                                    Click the camera button below anytime to turn your video back on.
                                </p>
                            </div>
                        ) : previewStream ? (
                            <video
                                ref={attachPreviewVideoRef}
                                autoPlay
                                playsInline
                                muted
                                className="w-full h-full object-cover scale-x-[-1]"
                            />
                        ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center gap-2.5 bg-[#1D1D1F] px-6 text-center">
                                <div className="w-14 h-14 rounded-full bg-white/10 border border-white/15 flex items-center justify-center">
                                    <VideoOff className="w-6 h-6 text-white/90" />
                                </div>
                                <p className="text-sm font-semibold text-white">Camera preview initializing</p>
                                <p className="text-xs text-neutral-300 max-w-xs">
                                    Allow camera and microphone permissions to verify your feed before connecting.
                                </p>
                            </div>
                        )}

                        {!isPreviewMinimized && (
                            <>
                                <span className="absolute top-4 left-4 inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-[#1D1D1F]/80 backdrop-blur-md text-white text-[11px] font-bold border border-white/10">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                                    PREVIEW ONLY
                                </span>

                                <button
                                    type="button"
                                    onClick={() => setIsPreviewMinimized(true)}
                                    aria-label="Minimize self video preview"
                                    className="absolute top-4 right-4 inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-[#1D1D1F]/80 hover:bg-black backdrop-blur-md text-white text-xs font-semibold border border-white/15 transition-colors cursor-pointer"
                                >
                                    <Minimize2 className="w-3.5 h-3.5" />
                                    <span>Minimize</span>
                                </button>

                                <span className="absolute bottom-4 left-4 inline-flex items-center h-7 px-3 rounded-full bg-[#1D1D1F]/80 backdrop-blur-md text-white text-xs font-semibold border border-white/10">
                                    You · local preview
                                </span>
                            </>
                        )}
                    </div>

                    {/* Google Meet-style Bottom Control Row Below Preview (Mic, Camera, Start Matching in Dark Green) */}
                    <div className="w-full rounded-[20px] bg-white border border-black/[0.08] shadow-[0_6px_24px_rgba(0,0,0,0.04)] px-4 sm:px-6 py-4 flex flex-wrap items-center justify-center sm:justify-between gap-4">
                        {/* Left circular Meet-style Mic & Camera controls */}
                        <div className="flex items-center gap-3">
                            <button
                                type="button"
                                onClick={handleToggleMic}
                                aria-pressed={isMicOn}
                                aria-label={isMicOn ? 'Turn microphone off' : 'Turn microphone on'}
                                title={isMicOn ? 'Turn off microphone' : 'Turn on microphone'}
                                className={`w-12 h-12 rounded-full flex items-center justify-center transition-all cursor-pointer border active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black ${
                                    isMicOn
                                        ? 'bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[#1D1D1F] border-black/[0.1]'
                                        : 'bg-[#EA4335] hover:bg-[#D93025] text-white border-[#EA4335] shadow-sm'
                                }`}
                            >
                                {isMicOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
                            </button>

                            <button
                                type="button"
                                onClick={handleToggleCamera}
                                aria-pressed={isCameraOn}
                                aria-label={isCameraOn ? 'Turn camera off' : 'Turn camera on'}
                                title={isCameraOn ? 'Turn off camera' : 'Turn on camera'}
                                className={`w-12 h-12 rounded-full flex items-center justify-center transition-all cursor-pointer border active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black ${
                                    isCameraOn
                                        ? 'bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[#1D1D1F] border-black/[0.1]'
                                        : 'bg-[#EA4335] hover:bg-[#D93025] text-white border-[#EA4335] shadow-sm'
                                }`}
                            >
                                {isCameraOn ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
                            </button>

                            <span className="hidden md:inline-block text-xs font-medium text-[#52525B] ml-1">
                                Mic {isMicOn ? 'on' : 'muted'} · Camera {isCameraOn ? 'on' : 'off'}
                            </span>
                        </div>

                        {/* Dark Green Start Matching CTA */}
                        <button
                            type="button"
                            onClick={handleStartClick}
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-12 px-7 rounded-full bg-emerald-800 hover:bg-emerald-900 active:scale-95 text-white text-sm font-bold transition-all cursor-pointer shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-900"
                        >
                            <span>Start matching</span>
                            <ArrowRight className="w-4 h-4" />
                        </button>
                    </div>

                    {/* Setup note */}
                    <div className="rounded-[14px] bg-white border border-neutral-200/80 px-4 py-3.5 flex items-center gap-3 text-xs text-[#52525B]">
                        <ShieldCheck className="w-4 h-4 text-[#0071E3] shrink-0" />
                        <span>
                            18+ community. Keep personal details private while matching.
                        </span>
                    </div>
                </div>
            )}

            {/* Safety Report Modal — Mounted ONLY when user clicks Report on an active peer */}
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

export default MatchPage;
