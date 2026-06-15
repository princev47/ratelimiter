const express = require('express');
const { getAuditLogs, getAuditLogById } = require('../db');

const router = express.Router();

// GET /admin/audit-logs?actor=1&action=upsert_rate_limit&from=2026-01-01&to=2026-12-31&page=1&pageSize=50
router.get('/', async (req, res) => {
  try {
    const actor = req.query.actor ? Number(req.query.actor) : undefined;
    const action = req.query.action || undefined;
    const from = req.query.from || undefined;
    const to = req.query.to || undefined;
    const page = req.query.page ? Number(req.query.page) : 1;
    const pageSize = req.query.pageSize ? Number(req.query.pageSize) : 50;
    const result = await getAuditLogs({ actorUserId: actor, action, from, to, page, pageSize });
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const row = await getAuditLogById(id);
    if (!row) return res.status(404).json({ error: 'not found' });
    res.json(row);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal' });
  }
});

module.exports = router;
