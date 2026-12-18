import Redis from 'ioredis';

const redisUrl = process.env.REDIS_URL || 'redis://127.0.0.1:6379';

// Standalone Redis Client
export const redis = new Redis(redisUrl, {
    maxRetriesPerRequest: null,
    enableReadyCheck: true,
    lazyConnect: false,
    retryStrategy(times) {
        return Math.min(times * 150, 2000);
    }
});

redis.on('connect', () => {
    console.log('✅ Standalone Redis Connected');
});

redis.on('error', (err) => {
    console.error('❌ Redis Error:', err.message);
});

export const initRedis = async () => {
    try {
        await redis.del('matchmaking_queue');
        console.log('🧹 Matchmaking Redis Pool Cleared');
    } catch (err) {
        console.warn('⚠️ Failed to clear matchmaking_queue on boot:', err.message);
    }
};
