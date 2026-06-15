const redis = require('../redis');
const { getRateLimitConfigByApiKey, getRateLimitConfigByUserId, getDefaultRateLimit } = require('../db');
const { send } = require('../kafka/producer');
const CONFIG_CACHE_TTL = Number(process.env.RL_CONFIG_CACHE_TTL || 60); // seconds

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

async function getCachedConfigForApiKey(apiKey) {
  if (!apiKey) return null;
  const cacheKey = `rl_cfg:api:${apiKey}`;
  const cached = await cacheGet(cacheKey);
  if (cached) return cached;
  const cfg = await getRateLimitConfigByApiKey(apiKey);
  if (cfg) await cacheSet(cacheKey, cfg);
  return cfg;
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

// Factory: options: { type: 'fixed'|'sliding'|'token', limit, window (seconds), keyPrefix }
function rateLimiter(options = {}) {
  const type = options.type || 'fixed';
  const limit = options.limit || 100;
  const windowSec = options.window || 60;
  const keyPrefix = options.keyPrefix || 'rl';

  async function fixedWindow(key) {
    const rkey = `${keyPrefix}:fixed:${key}`;
    const val = await redis.incr(rkey);
    if (val === 1) {
      await redis.expire(rkey, windowSec);
    }
    const allowed = val <= limit;
    const ttl = await redis.ttl(rkey);
    return { allowed, remaining: Math.max(0, limit - val), ttl };
  }

  async function slidingWindow(key) {
    const rkey = `${keyPrefix}:sliding:${key}`;
    const now = Date.now();
    const windowMs = windowSec * 1000;
    const min = now - windowMs;
    // member uses timestamp+random to avoid collisions
    const member = `${now}-${Math.random().toString(36).slice(2,8)}`;
    const pipeline = redis.pipeline();
    pipeline.zadd(rkey, now, member);
    pipeline.zremrangebyscore(rkey, 0, min);
    pipeline.zcard(rkey);
    pipeline.expire(rkey, windowSec + 1);
    const results = await pipeline.exec();
    const count = results[2][1];
    const allowed = count <= limit;
    return { allowed, remaining: Math.max(0, limit - count), ttl: await redis.ttl(rkey) };
  }

  // Token bucket uses Lua for atomic refill+consume
  const tokenBucketLua = `
    local key = KEYS[1]
    local rate = tonumber(ARGV[1])
    local capacity = tonumber(ARGV[2])
    local now = tonumber(ARGV[3])
    local cost = tonumber(ARGV[4])
    local expire = tonumber(ARGV[5])
    local data = redis.call('HMGET', key, 'tokens', 'timestamp')
    local tokens = tonumber(data[1])
    local timestamp = tonumber(data[2])
    if tokens == nil then tokens = capacity end
    if timestamp == nil then timestamp = now end
    local elapsed = now - timestamp
    local refill = (elapsed/1000.0) * rate
    tokens = math.min(capacity, tokens + refill)
    if tokens < cost then
      redis.call('HMSET', key, 'tokens', tokens, 'timestamp', now)
      redis.call('EXPIRE', key, expire)
      return {0, tokens}
    else
      tokens = tokens - cost
      redis.call('HMSET', key, 'tokens', tokens, 'timestamp', now)
      redis.call('EXPIRE', key, expire)
      return {1, tokens}
    end
  `;

  async function tokenBucket(key) {
    const rkey = `${keyPrefix}:bucket:${key}`;
    const capacity = limit;
    const rate = limit / windowSec; // tokens per second
    const now = Date.now();
    const cost = 1;
    const expire = Math.max(windowSec, 10);
    try {
      const res = await redis.eval(tokenBucketLua, 1, rkey, rate, capacity, now, cost, expire);
      const allowed = Number(res[0]) === 1;
      const tokensLeft = tonumberSafe(res[1]);
      return { allowed, remaining: tokensLeft, ttl: await redis.ttl(rkey) };
    } catch (err) {
      console.error('tokenBucket eval error', err);
      // Fail-open on error
      return { allowed: true, remaining: limit, ttl: -1 };
    }
  }

  function tonumberSafe(v) {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  }

  return async function (req, res, next) {
    try {
      // Determine per-subject rate-limit config (api key -> user -> default -> provided options)
      let cfg = null;
      if (req.apiKey) cfg = await getCachedConfigForApiKey(req.apiKey);
      if (!cfg && req.user) cfg = await getCachedConfigForUser(req.user.id);
      if (!cfg) cfg = await getCachedDefaultConfig();

      const effectiveType = cfg && cfg.algorithm ? cfg.algorithm : type;
      const effectiveLimit = cfg && cfg.limit ? Number(cfg.limit) : limit;
      const effectiveWindow = cfg && cfg.window ? Number(cfg.window) : windowSec;

      const identifier = req.apiKey ? `api:${req.apiKey}` : (req.user ? `user:${req.user.id}` : `ip:${req.ip || req.connection.remoteAddress}`);
      const routeKey = `${req.method}:${req.baseUrl || ''}${req.path}`.replace(/\s+/g, '');
      const key = `${identifier}:${routeKey}`;
      let result;
      if (effectiveType === 'sliding') result = await slidingWindowWithParams(key, effectiveLimit, effectiveWindow);
      else if (effectiveType === 'token') result = await tokenBucketWithParams(key, effectiveLimit, effectiveWindow);
      else result = await fixedWindowWithParams(key, effectiveLimit, effectiveWindow);

      // Set rate-limit headers
      if (result) {
        res.setHeader('X-RateLimit-Limit', effectiveLimit);
        res.setHeader('X-RateLimit-Remaining', Math.max(0, result.remaining));
        if (result.ttl >= 0) res.setHeader('X-RateLimit-Reset', result.ttl);
      }

      if (!result.allowed) {
        res.setHeader('Retry-After', result.ttl || effectiveWindow);
        const payload = {
          path: req.originalUrl,
          method: req.method,
          status: 429,
          latency_ms: 0,
          api_key: req.apiKey || null,
          user_id: req.user ? req.user.id : (req.userId || null),
          ip: req.ip || req.connection.remoteAddress,
          blocked: true,
          timestamp: new Date().toISOString()
        };
        send(process.env.KAFKA_TOPIC || 'request-logs', payload).catch((err) => console.error('failed to send blocked request to kafka', err));
        return res.status(429).json({ error: 'rate_limited' });
      }

      return next();
    } catch (err) {
      console.error('rateLimiter error', err);
      // Fail-open on errors - do not block traffic due to rate limiter failures
      return next();
    }
  };
}

// Helper wrappers that accept dynamic params
async function fixedWindowWithParams(key, limitParam, windowSecParam) {
  const rkey = `rl:fixed:${key}`;
  const val = await redis.incr(rkey);
  if (val === 1) {
    await redis.expire(rkey, windowSecParam);
  }
  const allowed = val <= limitParam;
  const ttl = await redis.ttl(rkey);
  return { allowed, remaining: Math.max(0, limitParam - val), ttl };
}

async function slidingWindowWithParams(key, limitParam, windowSecParam) {
  const rkey = `rl:sliding:${key}`;
  const now = Date.now();
  const windowMs = windowSecParam * 1000;
  const min = now - windowMs;
  const member = `${now}-${Math.random().toString(36).slice(2,8)}`;
  const pipeline = redis.pipeline();
  pipeline.zadd(rkey, now, member);
  pipeline.zremrangebyscore(rkey, 0, min);
  pipeline.zcard(rkey);
  pipeline.expire(rkey, windowSecParam + 1);
  const results = await pipeline.exec();
  const count = results[2][1];
  const allowed = count <= limitParam;
  return { allowed, remaining: Math.max(0, limitParam - count), ttl: await redis.ttl(rkey) };
}

async function tokenBucketWithParams(key, limitParam, windowSecParam) {
  const rkey = `rl:bucket:${key}`;
  const capacity = limitParam;
  const rate = limitParam / windowSecParam; // tokens per second
  const now = Date.now();
  const cost = 1;
  const expire = Math.max(windowSecParam, 10);
  try {
    const res = await redis.eval(tokenBucketLua, 1, rkey, rate, capacity, now, cost, expire);
    const allowed = Number(res[0]) === 1;
    const tokensLeft = tonumberSafe(res[1]);
    return { allowed, remaining: tokensLeft, ttl: await redis.ttl(rkey) };
  } catch (err) {
    console.error('tokenBucket eval error', err);
    return { allowed: true, remaining: limitParam, ttl: -1 };
  }
}

module.exports = rateLimiter;
