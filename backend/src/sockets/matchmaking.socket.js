import {
    addToMatchQueue,
    removeFromMatchQueue,
    tryImmediateMatch,
    getMatchQueueSize,
    syncUserBlocksToCache
} from '../services/matchmaking.service.js';

// Per-user rapid-fire skip/queue cooldown tracker (anti-spam / abuse prevention)
const userQueueThrottle = new Map();
const SKIP_COOLDOWN_MS = 1500;
const SKIP_WINDOW_MS = 60 * 1000;
const MAX_JOINS_PER_WINDOW = 20;

const checkMatchmakingRateLimit = (userId) => {
    const key = String(userId);
    const now = Date.now();
    const record = userQueueThrottle.get(key) || { lastJoinAt: 0, timestamps: [] };

    if (now - record.lastJoinAt < SKIP_COOLDOWN_MS) {
        return { allowed: false, message: 'Slow down — please wait a moment before skipping or rejoining.' };
    }

    const recent = record.timestamps.filter((ts) => now - ts < SKIP_WINDOW_MS);
    if (recent.length >= MAX_JOINS_PER_WINDOW) {
        return { allowed: false, message: 'Too many matchmaking requests in a short time. Please wait a minute.' };
    }

    recent.push(now);
    userQueueThrottle.set(key, { lastJoinAt: now, timestamps: recent });
    return { allowed: true };
};

/**
 * Matchmaking Socket Handler — High-Speed Instant Shuffle (<100ms) with Skip Rate-Limiting
 * Events: queue:join, queue:leave, match:found
 */
export const registerMatchmakingHandlers = (io, socket) => {
    const user = socket.user;

    // 1. Join Queue Event (Start / Skip Random Video Chat)
    socket.on('queue:join', async () => {
        try {
            const rateCheck = checkMatchmakingRateLimit(user._id);
            if (!rateCheck.allowed) {
                return socket.emit('queue:error', { message: rateCheck.message });
            }

            console.log(`📡 [QUEUE:JOIN] ${user.name} (@${user.username}) joined matchmaking (Socket: ${socket.id})`);
            await syncUserBlocksToCache(user?._id);
            addToMatchQueue(user, socket.id);

            socket.emit('queue:status', {
                status: 'waiting',
                message: 'Looking for someone online to match with...'
            });

            // Attempt instant 0ms match with any currently waiting candidate
            const matched = tryImmediateMatch(io, socket.id);
            if (!matched) {
                console.log(`⏳ [QUEUE:WAITING] User ${user.name} waiting in pool (Pool size: ${getMatchQueueSize()})`);
            }
        } catch (err) {
            console.error("Queue Join Error:", err);
            socket.emit('queue:error', { message: err.message });
        }
    });

    // 2. Leave Queue Event
    socket.on('queue:leave', () => {
        console.log(`🚪 [QUEUE:LEAVE] User ${user.name} left queue (Socket: ${socket.id})`);
        removeFromMatchQueue(socket.id);
        socket.emit('queue:status', { status: 'idle', message: 'Left queue' });
    });

    // 3. Socket Disconnect Clean-up
    socket.on('disconnect', () => {
        removeFromMatchQueue(socket.id);
    });
};
