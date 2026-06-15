const express = require('express');
const { getAllRateLimitConfigs, getRateLimitConfigById, upsertRateLimitConfig, deleteRateLimitConfig, insertAuditLog } = require('../db');
const redis = require('../redis');

const router = express.Router();

function cacheKeyForRow(row) {
  if (!row) return null;
  if (row.subject_type === 'api_key') return `rl_cfg:api:${row.subject_id}`;
  if (row.subject_type === 'user') return `rl_cfg:user:${row.subject_id}`;
  if (row.subject_type === 'default') return `rl_cfg:default`;
  return null;
}

// List all configs
router.get('/', async (req, res) => {
  try {
    const rows = await getAllRateLimitConfigs();
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal' });
  }
});

// Create or update config
router.post('/', async (req, res) => {
  try {
    const { subject_type, subject_id, algorithm, request_limit, window_seconds } = req.body;
    if (!subject_type || !algorithm || !request_limit || !window_seconds) return res.status(400).json({ error: 'missing fields' });
    const row = await upsertRateLimitConfig({ subject_type, subject_id, algorithm, request_limit, window_seconds });
    // invalidate cache key if any
    const key = cacheKeyForRow(row);
    if (key) await redis.del(key);
    // audit
    const actor = req.user ? req.user.id : null;
    await insertAuditLog(actor, 'upsert_rate_limit', { row });
    res.json(row);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal' });
  }
});

// Delete by id
router.delete('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const row = await getRateLimitConfigById(id);
    if (!row) return res.status(404).json({ error: 'not found' });
    const ok = await deleteRateLimitConfig(id);
    if (ok) {
      const key = cacheKeyForRow(row);
      if (key) await redis.del(key);
      const actor = req.user ? req.user.id : null;
      await insertAuditLog(actor, 'delete_rate_limit', { id, row });
      return res.json({ ok: true });
    }
    return res.status(500).json({ error: 'failed' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal' });
  }
});

module.exports = router;
