import { clerkClient } from "@clerk/express";
import redisClient, { getCache, setCache } from "../configs/redis.js";

const DEMO_USAGE_KEY = "demo:free_usage";
let demoFreeUsage = 0;

export const auth = async (req, res, next)=>{
    try {
        if (req.headers['x-demo-mode'] === 'true') {
            req.demoUserId = 'demo_user';
            req.plan = req.headers['x-demo-plan'] === 'premium' ? 'premium' : 'free';
            if (redisClient.isReady) {
                const cachedUsage = await redisClient.get(DEMO_USAGE_KEY);
                req.free_usage = cachedUsage !== null ? Number(cachedUsage) : demoFreeUsage;
            } else {
                req.free_usage = demoFreeUsage;
            }
            return next();
        }

        const { userId, has } = req.auth();
        const hasPremiumPlan = (await has({plan: 'fees'})) || (await has({plan: 'premium'}));

        req.plan = hasPremiumPlan ? 'premium' : 'free';

        const usageCacheKey = `user_free_usage:${userId}`;
        const cachedUserUsage = await getCache(usageCacheKey);
        if (cachedUserUsage !== null && cachedUserUsage !== undefined) {
            req.free_usage = Number(cachedUserUsage);
        } else {
            const user = await clerkClient.users.getUser(userId);
            const usage = user.privateMetadata?.free_usage ?? 0;
            req.free_usage = usage;
            await setCache(usageCacheKey, usage, 60);
        }

        next()
    } catch(error) {
        res.json({ success: false, message: error.message})
    }
}

export const incrementDemoUsage = async () => {
    demoFreeUsage += 1;
    try {
        if (redisClient.isReady) {
            await redisClient.incr(DEMO_USAGE_KEY);
        }
    } catch {
        // Fallback to in-memory counter if Redis write fails
    }
}