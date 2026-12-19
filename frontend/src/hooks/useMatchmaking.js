import { useEffect, useState, useCallback } from 'react';
import { toast } from 'sonner';
import { getSocket, connectSocket } from '../services/socket.service';
import { bufferEarlySignaling, resetEarlySignaling } from './useWebRTC';

/**
 * Custom Matchmaking Hook — Realtime Socket Queue & Match Found State
 */
export const useMatchmaking = () => {
    const [queueState, setQueueState] = useState('idle'); // 'idle' | 'waiting' | 'matched'
    const [matchedPeer, setMatchedPeer] = useState(null);
    const [callRoomId, setCallRoomId] = useState(null);
    const [isCaller, setIsCaller] = useState(false);
    const [matchScore, setMatchScore] = useState(0);

    useEffect(() => {
        connectSocket();
        const socket = getSocket();

        const handleStatus = (data) => {
            setQueueState(data.status);
        };

        const handleMatchFound = (data) => {
            console.log("Realtime Match Found!", data);
            resetEarlySignaling(data.roomId);
            setQueueState('matched');
            setCallRoomId(data.roomId);
            setIsCaller(data.isCaller);
            setMatchedPeer(data.peer);
            setMatchScore(data.matchScore);
        };

        const handleEarlyOffer = (data) => bufferEarlySignaling('offer', data);
        const handleEarlyAnswer = (data) => bufferEarlySignaling('answer', data);
        const handleEarlyIce = (data) => bufferEarlySignaling('ice', data);

        const handleQueueError = (err) => {
            if (err?.message) toast.error(err.message);
            setQueueState('idle');
        };

        socket.on('queue:status', handleStatus);
        socket.on('match:found', handleMatchFound);
        socket.on('queue:error', handleQueueError);
        socket.on('webrtc:offer', handleEarlyOffer);
        socket.on('webrtc:answer', handleEarlyAnswer);
        socket.on('webrtc:ice', handleEarlyIce);

        return () => {
            socket.off('queue:status', handleStatus);
            socket.off('match:found', handleMatchFound);
            socket.off('queue:error', handleQueueError);
            socket.off('webrtc:offer', handleEarlyOffer);
            socket.off('webrtc:answer', handleEarlyAnswer);
            socket.off('webrtc:ice', handleEarlyIce);
        };
    }, []);

    const joinQueue = useCallback(() => {
        const socket = getSocket();
        setQueueState('waiting');
        setMatchedPeer(null);
        socket.emit('queue:join');
    }, []);

    const leaveQueue = useCallback(() => {
        const socket = getSocket();
        setQueueState('idle');
        setMatchedPeer(null);
        socket.emit('queue:leave');
    }, []);

    return {
        queueState,
        matchedPeer,
        callRoomId,
        isCaller,
        matchScore,
        joinQueue,
        leaveQueue
    };
};
