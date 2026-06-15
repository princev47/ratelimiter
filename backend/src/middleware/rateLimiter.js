const redis = require('../redis');
const { getRateLimitConfigByUserId, getDefaultRateLimit } = require('../db');

const CONFIG_CACHE_TTL = 60; // seconds

async function cacheSet(key, obj) {
  try {
    await redis.set(key, JSON.stringify(obj), 'EX', CONFIG_CACHE_TTL);
  } catch (err) {
    console.warn('cacheSet failed', err);
  }
}

async function cacheGet(key) {
  try {
    const raw = await redis.get(key);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (err) {
    console.warn('cacheGet failed', err);
    return null;
  }
}

async function getCachedConfigForUser(userId) {
  if (!userId) return null;
  const cacheKey = `rl_cfg:user:${userId}`;
  const cached = await cacheGet(cacheKey);
  if (cached) return cached;
  const cfg = await getRateLimitConfigByUserId(userId);
  if (cfg) await cacheSet(cacheKey, cfg);
  return cfg;
}

async function getCachedDefaultConfig() {
  const cacheKey = `rl_cfg:default`;
  const cached = await cacheGet(cacheKey);
  if (cached) return cached;
  const cfg = await getDefaultRateLimit();
  if (cfg) await cacheSet(cacheKey, cfg);
  return cfg;
}

// Fixed window rate limiter
async function fixedWindow(key, limit, windowSec) {
  try {
    const rkey = `rl:fixed:${key}`;
    const val = await redis.incr(rkey);
    
    // Set expiry on first request
    if (val === 1) {
      await redis.expire(rkey, windowSec);
    }
    
    const allowed = val <= limit;
    const remaining = Math.max(0, limit - val);
    
    console.log(`[RateLimit] key=${key}, val=${val}, limit=${limit}, allowed=${allowed}`);
    
    return { allowed, remaining };
  } catch (err) {
    console.error('[RateLimit] fixedWindow error:', err.message);
    // Fail open on error
    return { allowed: true, remaining: limit };
  }
}

// Sliding window rate limiter
async function slidingWindow(key, limit, windowSec) {
  const rkey = `rl:sliding:${key}`;
  const now = Date.now();
  const windowMs = windowSec * 1000;
  const min = now - windowMs;
  const member = `${now}-${Math.random().toString(36).slice(2, 8)}`;
  
  const pipeline = redis.pipeline();
  pipeline.zadd(rkey, now, member);
  pipeline.zremrangebyscore(rkey, 0, min);
  pipeline.zcard(rkey);
  pipeline.expire(rkey, windowSec + 1);
  
  const results = await pipeline.exec();
  const count = results[2][1];
  const allowed = count <= limit;
  
  return { allowed, remaining: Math.max(0, limit - count) };
}

// Rate limiter middleware
async function rateLimiterMiddleware(req, res, next) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      console.log('[RateLimit] No user ID in request');
      return res.status(401).json({ error: 'unauthenticated' });
    }

    // Get rate limit config (user-specific or default)
    let cfg = await getCachedConfigForUser(userId);
    if (!cfg) cfg = await getCachedDefaultConfig();
    if (!cfg) cfg = { algorithm: 'fixed', limit: 100, window: 60 };

    const algorithm = cfg.algorithm || 'fixed';
    const limit = cfg.limit || 100;
    const windowSec = cfg.window || 60;
    const key = `user:${userId}`;

    console.log(`[RateLimit] userId=${userId}, algorithm=${algorithm}, limit=${limit}, window=${windowSec}s`);

    let result;
    if (algorithm === 'sliding') {
      result = await slidingWindow(key, limit, windowSec);
    } else {
      // default to fixed window
      result = await fixedWindow(key, limit, windowSec);
    }

    console.log(`[RateLimit] Result: allowed=${result.allowed}, remaining=${result.remaining}`);

    // Add rate limit info to response headers
    res.set('X-RateLimit-Limit', limit.toString());
    res.set('X-RateLimit-Remaining', result.remaining.toString());
    res.set('X-RateLimit-Reset', Math.ceil(Date.now() / 1000 + windowSec).toString());

    if (!result.allowed) {
      console.log(`[RateLimit] BLOCKED! User ${userId} exceeded limit`);
      return res.status(429).json({
        error: 'rate_limit_exceeded',
        limit,
        window_seconds: windowSec,
        reset_in_seconds: windowSec
      });
    }

    console.log(`[RateLimit] ALLOWED! User ${userId} has ${result.remaining} requests remaining`);
    next();
  } catch (err) {
    console.error('[RateLimit] Middleware error:', err.message, err.stack);
    // Fail open on error
    next();
  }
}

// API Key-based rate limiter middleware
async function apiKeyRateLimiterMiddleware(req, res, next) {
  try {
    const apiKey = req.apiKey;
    const userId = req.user?.id;
    
    if (!apiKey || !userId) {
      console.log('[RateLimit API Key] Missing API key or user ID');
      return res.status(401).json({ error: 'unauthenticated' });
    }

    // Get rate limit config (user-specific or default)
    let cfg = await getCachedConfigForUser(userId);
    if (!cfg) cfg = await getCachedDefaultConfig();
    if (!cfg) cfg = { algorithm: 'fixed', limit: 50, window: 60 }; // Lower default for API keys

    const algorithm = cfg.algorithm || 'fixed';
    const limit = cfg.limit || 50;
    const windowSec = cfg.window || 60;
    const key = `apikey:${apiKey}`;

    console.log(`[RateLimit API Key] apiKey=${apiKey.substring(0, 8)}..., userId=${userId}, algorithm=${algorithm}, limit=${limit}, window=${windowSec}s`);

    let result;
    if (algorithm === 'sliding') {
      result = await slidingWindow(key, limit, windowSec);
    } else {
      // default to fixed window
      result = await fixedWindow(key, limit, windowSec);
    }

    console.log(`[RateLimit API Key] Result: allowed=${result.allowed}, remaining=${result.remaining}`);

    // Add rate limit info to response headers
    res.set('X-RateLimit-Limit', limit.toString());
    res.set('X-RateLimit-Remaining', result.remaining.toString());
    res.set('X-RateLimit-Reset', Math.ceil(Date.now() / 1000 + windowSec).toString());

    if (!result.allowed) {
      console.log(`[RateLimit API Key] BLOCKED! API Key exceeded limit`);
      return res.status(429).json({
        error: 'rate_limit_exceeded',
        limit,
        window_seconds: windowSec,
        reset_in_seconds: windowSec,
        type: 'apikey'
      });
    }

    console.log(`[RateLimit API Key] ALLOWED! API Key has ${result.remaining} requests remaining`);
    next();
  } catch (err) {
    console.error('[RateLimit API Key] Middleware error:', err.message, err.stack);
    // Fail open on error
    next();
  }
}

module.exports = { rateLimiterMiddleware, apiKeyRateLimiterMiddleware };
