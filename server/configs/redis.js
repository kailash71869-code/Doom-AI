import { createClient } from 'redis';

const redisClient = createClient({
    url: process.env.REDIS_URL || 'redis://127.0.0.1:6379',
    socket: {
        reconnectStrategy: (retries) => (retries > 3 ? false : Math.min(retries * 200, 1000)),
    },
});

redisClient.on('error', (err) => {
    console.warn('Redis warning:', err.message);
});

export const connectRedis = async () => {
    try {
        if (!redisClient.isOpen) {
            await redisClient.connect();
            console.log('Redis connected');
        }
    } catch (error) {
        console.warn('Redis unavailable, running without cache:', error.message);
    }
};

export const getCache = async (key) => {
    try {
        if (!redisClient.isReady) return null;
        const val = await redisClient.get(key);
        return val ? JSON.parse(val) : null;
    } catch {
        return null;
    }
};

export const setCache = async (key, data, ttlSeconds = 60) => {
    try {
        if (!redisClient.isReady) return;
        await redisClient.setEx(key, ttlSeconds, JSON.stringify(data));
    } catch {
        // Ignore cache write errors
    }
};

export const deleteCache = async (...keys) => {
    try {
        if (!redisClient.isReady || keys.length === 0) return;
        await redisClient.del(keys);
    } catch {
        // Ignore cache invalidation errors
    }
};

export default redisClient;
