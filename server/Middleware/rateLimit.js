import redisClient from "../configs/redis.js";

/**
 * Redis-backed sliding/fixed window rate limiter.
 * Fails open if Redis is unavailable so the API remains operational.
 */
export const rateLimit = ({ windowSeconds = 60, maxRequests = 30 } = {}) => {
  return async (req, res, next) => {
    try {
      if (!redisClient.isReady) {
        return next();
      }

      const identifier =
        req.demoUserId ||
        (req.headers["x-demo-mode"] === "true" ? "demo_user" : null) ||
        req.auth?.()?.userId ||
        req.ip ||
        "anonymous";
      const key = `ratelimit:ai:${identifier}`;

      const count = await redisClient.incr(key);
      if (count === 1) {
        await redisClient.expire(key, windowSeconds);
      }

      res.setHeader("X-RateLimit-Limit", String(maxRequests));
      res.setHeader("X-RateLimit-Remaining", String(Math.max(0, maxRequests - count)));

      if (count > maxRequests) {
        return res.status(429).json({
          success: false,
          message: "Too many requests. Please wait a minute and try again.",
        });
      }

      return next();
    } catch {
      return next();
    }
  };
};
