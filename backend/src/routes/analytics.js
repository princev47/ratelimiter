const express = require('express');
const {
  getAnalyticsOverview,
  getTopApis,
  getTrafficTrends,
  getUsageStats
} = require('../db');
const { getJson, setJson } = require('../cache');

const router = express.Router();
const CACHE_TTL = Number(process.env.ANALYTICS_CACHE_TTL || 60); // seconds

router.get('/overview', async (req, res) => {
  try {
    const cacheKey = 'analytics:overview';
    const cached = await getJson(cacheKey);
    if (cached) return res.json(cached);

    const overview = await getAnalyticsOverview();
    await setJson(cacheKey, overview, CACHE_TTL);
    res.json(overview);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal' });
  }
});

router.get('/top-apis', async (req, res) => {
  try {
    const limit = req.query.limit ? Number(req.query.limit) : 10;
    const cacheKey = `analytics:top-apis:${limit}`;
    const cached = await getJson(cacheKey);
    if (cached) return res.json(cached);

    const rows = await getTopApis(limit);
    await setJson(cacheKey, rows, CACHE_TTL);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal' });
  }
});

router.get('/trends', async (req, res) => {
  try {
    const interval = req.query.interval === 'hour' ? 'hour' : 'day';
    const days = req.query.days ? Number(req.query.days) : 7;
    const cacheKey = `analytics:trends:${interval}:${days}`;
    const cached = await getJson(cacheKey);
    if (cached) return res.json(cached);

    const rows = await getTrafficTrends(interval, days);
    await setJson(cacheKey, rows, CACHE_TTL);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal' });
  }
});

router.get('/usage', async (req, res) => {
  try {
    const limit = req.query.limit ? Number(req.query.limit) : 10;
    const cacheKey = `analytics:usage:${limit}`;
    const cached = await getJson(cacheKey);
    if (cached) return res.json(cached);

    const stats = await getUsageStats(limit);
    await setJson(cacheKey, stats, CACHE_TTL);
    res.json(stats);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal' });
  }
});

module.exports = router;
