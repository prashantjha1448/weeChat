import { useEffect, useState, useCallback } from 'react';
import { toast } from 'sonner';
import { getSocket, connectSocket } from '../services/socket.service';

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
            setQueueState('matched');
            setCallRoomId(data.roomId);
            setIsCaller(data.isCaller);
            setMatchedPeer(data.peer);
            setMatchScore(data.matchScore);
        };

        const handleQueueError = (err) => {
            if (err?.message) toast.error(err.message);
            setQueueState('idle');
        };

        socket.on('queue:status', handleStatus);
        socket.on('match:found', handleMatchFound);
        socket.on('queue:error', handleQueueError);

        return () => {
            socket.off('queue:status', handleStatus);
            socket.off('match:found', handleMatchFound);
            socket.off('queue:error', handleQueueError);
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
