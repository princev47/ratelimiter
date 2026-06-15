const redis = require('./redis');
require('dotenv').config();

const DEFAULT_CACHE_TTL = Number(process.env.REDIS_CACHE_TTL || 60); // seconds

async function getJson(key) {
  try {
    const raw = await redis.get(key);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (err) {
    console.warn(`Redis cache get failed for ${key}`, err);
    return null;
  }
}

async function setJson(key, value, ttl = DEFAULT_CACHE_TTL) {
  try {
    await redis.set(key, JSON.stringify(value), 'EX', ttl);
  } catch (err) {
    console.warn(`Redis cache set failed for ${key}`, err);
  }
}

async function del(key) {
  try {
    await redis.del(key);
  } catch (err) {
    console.warn(`Redis cache delete failed for ${key}`, err);
  }
}

async function invalidateAnalyticsCache() {
  try {
    const keys = await redis.keys('analytics:*');
    if (keys.length > 0) await redis.del(...keys);
  } catch (err) {
    console.warn('Redis analytics cache invalidation failed', err);
  }
}

module.exports = {
  getJson,
  setJson,
  del,
  invalidateAnalyticsCache,
  DEFAULT_CACHE_TTL
};
