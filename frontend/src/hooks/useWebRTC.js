import { useEffect, useRef, useState, useCallback } from 'react';
import { getSocket } from '../services/socket.service';
import { getIceServers } from '../services/iceServers.service';

const ICE_SERVERS = {
    iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' },
        { urls: 'stun:stun3.l.google.com:19302' },
        { urls: 'stun:stun4.l.google.com:19302' }
    ]
};

// Global persistent stream to prevent camera reload flicker on "Next"
let persistentLocalStream = null;
let prewarmEpoch = 0;

// Buffer early signaling packets that arrive between match:found and VideoCallScreen mount
const earlySignalingState = {
    roomId: null,
    activeHandlerRoomId: null,
    offer: null,
    answer: null,
    candidates: []
};

export const resetEarlySignaling = (roomId = null) => {
    earlySignalingState.roomId = roomId || null;
    earlySignalingState.offer = null;
    earlySignalingState.answer = null;
    earlySignalingState.candidates = [];
};

export const bufferEarlySignaling = (kind, payload) => {
    if (!payload) return;
    // If VideoCallScreen is already mounted for this room, its own handler processes packets directly
    if (
        earlySignalingState.activeHandlerRoomId &&
        (!payload.roomId || payload.roomId === earlySignalingState.activeHandlerRoomId)
    ) {
        return;
    }
    if (payload.roomId && earlySignalingState.roomId && payload.roomId !== earlySignalingState.roomId) {
        return;
    }
    if (kind === 'offer' && payload.offer) {
        earlySignalingState.offer = payload.offer;
    } else if (kind === 'answer' && payload.answer) {
        earlySignalingState.answer = payload.answer;
    } else if (kind === 'ice' && payload.candidate) {
        earlySignalingState.candidates.push(payload.candidate);
    }
};

/**
 * Pre-warm Camera & Mic so connection is instant (0ms delay)
 */
export const prewarmMedia = async ({ video = true, audio = true } = {}) => {
    const startEpoch = prewarmEpoch;

    if (persistentLocalStream && persistentLocalStream.active) {
        const hasVideo = !video || persistentLocalStream.getVideoTracks().some((t) => t.readyState === 'live');
        const hasAudio = !audio || persistentLocalStream.getAudioTracks().some((t) => t.readyState === 'live');
        if (hasVideo && hasAudio) {
            return persistentLocalStream;
        }
    }
    try {
        if (!video && !audio) return persistentLocalStream;
        const stream = await navigator.mediaDevices.getUserMedia({
            video: video
                ? {
                      width: { ideal: 640 },
                      height: { ideal: 360 },
                      frameRate: { ideal: 24 }
                  }
                : false,
            audio
        });

        // If releasePrewarmMedia() ran while getUserMedia prompt/device was opening, release immediately
        if (startEpoch !== prewarmEpoch) {
            stream.getTracks().forEach((track) => track.stop());
            return null;
        }

        if (persistentLocalStream && persistentLocalStream.active) {
            stream.getTracks().forEach((track) => {
                if (track.kind === 'video') {
                    persistentLocalStream.getVideoTracks().forEach((oldT) => {
                        oldT.stop();
                        persistentLocalStream.removeTrack(oldT);
                    });
                } else if (track.kind === 'audio') {
                    persistentLocalStream.getAudioTracks().forEach((oldT) => {
                        oldT.stop();
                        persistentLocalStream.removeTrack(oldT);
                    });
                }
                persistentLocalStream.addTrack(track);
            });
            return persistentLocalStream;
        }
        persistentLocalStream = stream;
        return stream;
    } catch (err) {
        console.warn('[PREWARM MEDIA ERROR]', err);
        return null;
    }
};

/**
 * Release pre-warmed Camera & Mic hardware completely when outside an active call
 */
export const releasePrewarmMedia = () => {
    prewarmEpoch += 1;
    if (persistentLocalStream) {
        persistentLocalStream.getTracks().forEach((track) => track.stop());
        persistentLocalStream = null;
    }
};

/**
 * Custom WebRTC Hook — 1-on-1 Instant P2P Video Call Engine
 */
export const useWebRTC = (roomId, isCaller, onPeerLeft) => {
    const [localStream, setLocalStream] = useState(persistentLocalStream);
    const [remoteStream, setRemoteStream] = useState(null);
    const [audioMuted, setAudioMuted] = useState(() => {
        const track = persistentLocalStream?.getAudioTracks?.()[0];
        return track ? !track.enabled : false;
    });
    const [videoOff, setVideoOff] = useState(() => {
        const track = persistentLocalStream?.getVideoTracks?.()[0];
        return track ? !track.enabled : false;
    });
    const [connectionState, setConnectionState] = useState('connecting'); // 'connecting' | 'connected' | 'disconnected'

    const peerConnectionRef = useRef(null);
    const pendingCandidatesRef = useRef([]);
    const pendingOfferRef = useRef(null);

    // Drain queued ICE candidates once remoteDescription is set
    const drainPendingCandidates = async (pc) => {
        if (!pc || !pc.remoteDescription) return;
        while (pendingCandidatesRef.current.length > 0) {
            const cand = pendingCandidatesRef.current.shift();
            try {
                await pc.addIceCandidate(new RTCIceCandidate(cand));
            } catch (err) {
                console.warn('[WEBRTC ICE DRAIN ERROR]', err.message);
            }
        }
    };

    // Close and clean up RTCPeerConnection cleanly (leaves camera alive)
    const closePeerConnection = useCallback(() => {
        if (peerConnectionRef.current) {
            peerConnectionRef.current.onicecandidate = null;
            peerConnectionRef.current.ontrack = null;
            peerConnectionRef.current.oniceconnectionstatechange = null;
            peerConnectionRef.current.close();
            peerConnectionRef.current = null;
        }
        pendingCandidatesRef.current = [];
        pendingOfferRef.current = null;
        setRemoteStream(null);
        setConnectionState('connecting');
    }, []);

    useEffect(() => {
        if (!roomId) return;

        const socket = getSocket();
        earlySignalingState.activeHandlerRoomId = roomId;
        pendingCandidatesRef.current =
            earlySignalingState.roomId === roomId && earlySignalingState.candidates.length > 0
                ? [...earlySignalingState.candidates]
                : [];
        pendingOfferRef.current =
            earlySignalingState.roomId === roomId ? earlySignalingState.offer : null;
        const earlyAnswer = earlySignalingState.roomId === roomId ? earlySignalingState.answer : null;
        earlySignalingState.offer = null;
        earlySignalingState.answer = null;
        earlySignalingState.candidates = [];

        const startWebRTCFlow = async () => {
            try {
                // 1. Reuse persistent local stream if active, or request camera
                let stream = persistentLocalStream;
                if (!stream || !stream.active || stream.getVideoTracks().length === 0) {
                    stream = await prewarmMedia();
                }
                setLocalStream(stream);

                // 2. Fetch authenticated STUN/TURN ICE config (with fallback to default STUN)
                let iceConfig = ICE_SERVERS;
                try {
                    const dynamicIce = await getIceServers();
                    if (dynamicIce && Array.isArray(dynamicIce.iceServers) && dynamicIce.iceServers.length > 0) {
                        iceConfig = dynamicIce;
                    }
                } catch (iceErr) {
                    console.warn('[WEBRTC] Using default STUN fallback:', iceErr?.message);
                }

                const pc = new RTCPeerConnection(iceConfig);
                peerConnectionRef.current = pc;

                // Monitor ICE Connection State
                pc.oniceconnectionstatechange = () => {
                    console.log(`[WEBRTC ICE STATE] ${pc.iceConnectionState}`);
                    if (pc.iceConnectionState === 'connected' || pc.iceConnectionState === 'completed') {
                        setConnectionState('connected');
                    } else if (pc.iceConnectionState === 'failed') {
                        setConnectionState('disconnected');
                        if (isCaller && typeof pc.restartIce === 'function') {
                            pc.restartIce();
                        }
                    } else if (pc.iceConnectionState === 'disconnected') {
                        setConnectionState('disconnected');
                    }
                };

                // Add local stream tracks to Peer Connection (or recvonly transceivers if local media unavailable)
                if (stream && stream.getTracks().length > 0) {
                    stream.getTracks().forEach((track) => pc.addTrack(track, stream));
                    if (stream.getVideoTracks().length === 0) {
                        pc.addTransceiver('video', { direction: 'recvonly' });
                    }
                    if (stream.getAudioTracks().length === 0) {
                        pc.addTransceiver('audio', { direction: 'recvonly' });
                    }
                } else {
                    pc.addTransceiver('audio', { direction: 'recvonly' });
                    pc.addTransceiver('video', { direction: 'recvonly' });
                }

                // Handle incoming remote media track (merge into fresh MediaStream so <video> updates when video follows audio)
                const inboundStream = new MediaStream();
                pc.ontrack = (event) => {
                    if (event.track) {
                        if (!inboundStream.getTracks().some((t) => t.id === event.track.id)) {
                            inboundStream.addTrack(event.track);
                        }
                        if (event.streams && event.streams[0]) {
                            event.streams[0].getTracks().forEach((t) => {
                                if (!inboundStream.getTracks().some((x) => x.id === t.id)) {
                                    inboundStream.addTrack(t);
                                }
                            });
                        }
                        setRemoteStream(new MediaStream(inboundStream.getTracks()));
                        setConnectionState('connected');
                    }
                };

                // Handle local ICE candidates
                pc.onicecandidate = (event) => {
                    if (event.candidate && event.candidate.candidate) {
                        socket.emit('webrtc:ice', {
                            roomId,
                            candidate: event.candidate
                        });
                    }
                };

                // Check if an offer arrived while camera / pc was initializing
                if (pendingOfferRef.current) {
                    const earlyOffer = pendingOfferRef.current;
                    pendingOfferRef.current = null;
                    console.log(`📥 [WEBRTC] Processing buffered early SDP Offer in room ${roomId}`);
                    await pc.setRemoteDescription(new RTCSessionDescription(earlyOffer));
                    await drainPendingCandidates(pc);

                    const answer = await pc.createAnswer();
                    await pc.setLocalDescription(answer);
                    socket.emit('webrtc:answer', { roomId, answer });
                } else if (isCaller) {
                    // Caller creates & sends SDP Offer
                    console.log(`📤 [WEBRTC] Caller creating offer for room: ${roomId}`);
                    const offer = await pc.createOffer();
                    await pc.setLocalDescription(offer);
                    socket.emit('webrtc:offer', { roomId, offer });
                    if (earlyAnswer) {
                        await pc.setRemoteDescription(new RTCSessionDescription(earlyAnswer));
                        await drainPendingCandidates(pc);
                    }
                }
            } catch (err) {
                console.error('[WEBRTC UserMedia Error]:', err);
            }
        };

        // Handshake Event Listeners (NEVER DROP OFFERS OR CANDIDATES)
        const handleOffer = async ({ offer }) => {
            const pc = peerConnectionRef.current;
            if (!pc) {
                console.log(`📥 [WEBRTC] Buffering incoming offer (PeerConnection not ready yet)`);
                pendingOfferRef.current = offer;
                return;
            }

            try {
                console.log(`📥 [WEBRTC] Handling SDP Offer in room ${roomId}`);
                await pc.setRemoteDescription(new RTCSessionDescription(offer));
                await drainPendingCandidates(pc);

                const answer = await pc.createAnswer();
                await pc.setLocalDescription(answer);
                socket.emit('webrtc:answer', { roomId, answer });
            } catch (err) {
                console.error('[WEBRTC Offer Error]:', err);
            }
        };

        const handleAnswer = async ({ answer }) => {
            const pc = peerConnectionRef.current;
            if (!pc) return;
            try {
                console.log(`📥 [WEBRTC] Handling SDP Answer in room ${roomId}`);
                await pc.setRemoteDescription(new RTCSessionDescription(answer));
                await drainPendingCandidates(pc);
            } catch (err) {
                console.error('[WEBRTC Answer Error]:', err);
            }
        };

        const handleIceCandidate = async ({ candidate }) => {
            if (!candidate) return;
            const pc = peerConnectionRef.current;
            if (!pc || !pc.remoteDescription) {
                pendingCandidatesRef.current.push(candidate);
                return;
            }

            try {
                await pc.addIceCandidate(new RTCIceCandidate(candidate));
            } catch (err) {
                console.warn('[WEBRTC ICE ERROR]', err.message);
            }
        };

        const handlePeerSkipped = () => {
            console.log(`👋 [WEBRTC] Stranger skipped or disconnected`);
            closePeerConnection();
            if (onPeerLeft) onPeerLeft();
        };

        socket.on('webrtc:offer', handleOffer);
        socket.on('webrtc:answer', handleAnswer);
        socket.on('webrtc:ice', handleIceCandidate);
        socket.on('call:peer_skipped', handlePeerSkipped);
        socket.on('call:ended', handlePeerSkipped);

        startWebRTCFlow();

        return () => {
            if (earlySignalingState.activeHandlerRoomId === roomId) {
                earlySignalingState.activeHandlerRoomId = null;
            }
            resetEarlySignaling(null);
            socket.off('webrtc:offer', handleOffer);
            socket.off('webrtc:answer', handleAnswer);
            socket.off('webrtc:ice', handleIceCandidate);
            socket.off('call:peer_skipped', handlePeerSkipped);
            socket.off('call:ended', handlePeerSkipped);
            closePeerConnection();
        };
    }, [roomId, isCaller, closePeerConnection, onPeerLeft]);

    // Mute / Unmute Audio Track
    const toggleAudio = () => {
        if (localStream) {
            const audioTrack = localStream.getAudioTracks()[0];
            if (audioTrack) {
                audioTrack.enabled = !audioTrack.enabled;
                setAudioMuted(!audioTrack.enabled);
            }
        }
    };

    // Video On / Off Track
    const toggleVideo = () => {
        if (localStream) {
            const videoTrack = localStream.getVideoTracks()[0];
            if (videoTrack) {
                videoTrack.enabled = !videoTrack.enabled;
                setIsVideoOff(!videoTrack.enabled);
            }
        }
    };

    const setIsVideoOff = (val) => setVideoOff(val);

    // Skip to next stranger (notifies peer via socket before tear down)
    const skipCall = () => {
        const socket = getSocket();
        if (roomId) {
            socket.emit('call:skip', { roomId });
        }
        closePeerConnection();
    };

    // End call completely and release hardware
    const stopAllTracks = () => {
        const socket = getSocket();
        if (roomId) {
            socket.emit('call:end', { roomId });
        }
        if (persistentLocalStream) {
            persistentLocalStream.getTracks().forEach((track) => track.stop());
            persistentLocalStream = null;
        }
        closePeerConnection();
    };

    return {
        localStream,
        remoteStream,
        audioMuted,
        videoOff,
        connectionState,
        toggleAudio,
        toggleVideo,
        skipCall,
        stopAllTracks
    };
};
