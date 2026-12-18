import CallSessionModel from '../models/callSession.model.js';
import ChatMessageModel from '../models/chatMessage.model.js';
import ApiError from '../utils/ApiError.js';

/**
 * CallSession Service — Business Logic for 1-on-1 Video Call Sessions
 */

// Start a new Call Session between User A and User B
export const startCallSessionService = async (userAId, userBId) => {
    const session = await CallSessionModel.create({
        userA: userAId,
        userB: userBId,
        startedAt: new Date()
    });

    return session;
};

// End a Call Session with duration and end reason (IDOR Protected)
export const endCallSessionService = async (sessionId, userId = null, endReason = "user_skipped") => {
    const session = await CallSessionModel.findById(sessionId);
    if (!session) {
        throw new ApiError(404, "Call session not found");
    }

    if (userId) {
        const isParticipant = String(session.userA) === String(userId) || String(session.userB) === String(userId);
        if (!isParticipant) {
            throw new ApiError(403, "Access Denied: You are not an authorized participant in this call session");
        }
    }

    const endedAt = new Date();
    const duration = Math.max(0, Math.floor((endedAt.getTime() - new Date(session.startedAt).getTime()) / 1000));

    session.endedAt = endedAt;
    session.duration = duration;
    session.endReason = endReason;
    await session.save();

    return session;
};

// Get User Call & Chat Thread History Logs
export const getUserCallHistoryService = async (userId, limit = 20) => {
    const history = await CallSessionModel.find({
        $or: [{ userA: userId }, { userB: userId }]
    })
        .sort({ startedAt: -1 })
        .limit(limit)
        .populate('userA', 'name username avatar')
        .populate('userB', 'name username avatar')
        .lean();

    if (history.length === 0) return [];

    const sessionIds = history.map((item) => item._id);
    const messages = await ChatMessageModel.find({
        callSessionId: { $in: sessionIds }
    })
        .sort({ createdAt: 1 })
        .select('callSessionId sender text createdAt')
        .lean();

    const messagesBySession = new Map();
    for (const msg of messages) {
        const key = String(msg.callSessionId);
        if (!messagesBySession.has(key)) messagesBySession.set(key, []);
        messagesBySession.get(key).push(msg);
    }

    return history.map((session) => ({
        ...session,
        messages: messagesBySession.get(String(session._id)) || []
    }));
};
