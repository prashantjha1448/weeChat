import UserModel from '../models/user.model.js';
import CustomRoomModel from '../models/customRoom.model.js';
import CallSessionModel from '../models/callSession.model.js';
import ChatMessageModel from '../models/chatMessage.model.js';
import { getMatchQueueSize } from '../services/matchmaking.service.js';
import { redis } from '../config/redis.js';

const STATS_CACHE_KEY = 'weechat:public_stats:v1';
const STATS_CACHE_TTL_SEC = 30;
let memoryStatsCache = { data: null, expiresAt: 0 };

/**
 * Public Platform Statistics Controller (Redis + In-Memory 30s Cache)
 */
export const getPublicStats = async (req, res) => {
    try {
        const now = Date.now();
        const activeQueue = getMatchQueueSize();

        // 1. Try Redis cache first if connected
        if (redis && redis.status === 'ready') {
            try {
                const cachedRaw = await redis.get(STATS_CACHE_KEY);
                if (cachedRaw) {
                    const parsed = JSON.parse(cachedRaw);
                    return res.status(200).json({
                        success: true,
                        data: { ...parsed, activeQueue, cached: true, timestamp: now }
                    });
                }
            } catch (redisErr) {
                console.warn('[PUBLIC STATS REDIS WARN]', redisErr.message);
            }
        }

        // 2. Fallback to fast in-memory 30s TTL cache
        if (memoryStatsCache.data && memoryStatsCache.expiresAt > now) {
            return res.status(200).json({
                success: true,
                data: { ...memoryStatsCache.data, activeQueue, cached: true, timestamp: now }
            });
        }

        // 3. Query database counts and warm caches
        const [totalUsers, totalRooms, totalCalls, totalMessages] = await Promise.all([
            UserModel.countDocuments({ deletedAt: null, isDeleted: { $ne: true }, role: { $nin: ['admin', 'superadmin'] } }),
            CustomRoomModel.countDocuments(),
            CallSessionModel.countDocuments(),
            ChatMessageModel.countDocuments()
        ]);

        const basePayload = {
            totalUsers,
            totalRooms,
            totalCalls,
            totalMessages
        };

        memoryStatsCache = {
            data: basePayload,
            expiresAt: now + STATS_CACHE_TTL_SEC * 1000
        };

        if (redis && redis.status === 'ready') {
            redis.set(STATS_CACHE_KEY, JSON.stringify(basePayload), 'EX', STATS_CACHE_TTL_SEC).catch(() => {});
        }

        return res.status(200).json({
            success: true,
            data: {
                ...basePayload,
                activeQueue,
                timestamp: now
            }
        });
    } catch (err) {
        console.error('[PUBLIC STATS ERROR]', err);
        return res.status(200).json({
            success: true,
            data: {
                totalUsers: 0,
                totalRooms: 0,
                totalCalls: 0,
                totalMessages: 0,
                activeQueue: 0,
                timestamp: Date.now()
            }
        });
    }
};
