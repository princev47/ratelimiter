const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { createUser, getUserByEmail, createApiKey, listApiKeys, getUserById, deleteApiKey } = require('../models/userModel');
const auth = require('../middleware/auth');
require('dotenv').config();

const router = express.Router();

router.post('/register', async (req, res) => {
  try {
    const { email, password, name } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'email and password required' });
    const existing = await getUserByEmail(email);
    if (existing) return res.status(409).json({ error: 'user exists' });
    const hash = await bcrypt.hash(password, 10);
    const user = await createUser({ email, passwordHash: hash, name });
    return res.json({ id: user.id, email: user.email, name: user.name });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'internal' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'email and password required' });
    const user = await getUserByEmail(email);
    if (!user) return res.status(401).json({ error: 'invalid credentials' });
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(401).json({ error: 'invalid credentials' });
    const token = jwt.sign({ id: user.id, email: user.email, is_admin: user.is_admin ? 1 : 0 }, process.env.JWT_SECRET || 'secret', { expiresIn: '1h' });
    return res.json({ token });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'internal' });
  }
});

router.post('/apikeys', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const { name } = req.body;
    const apiKey = crypto.randomBytes(24).toString('hex');
    const row = await createApiKey({ userId, apiKey, name });
    return res.json({ id: row.id, apiKey, name });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'internal' });
  }
});

router.get('/apikeys', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const keys = await listApiKeys(userId);
    return res.json(keys);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'internal' });
  }
});

router.delete('/apikeys/:id', auth, async (req, res) => {
  try {
    const keyId = Number(req.params.id);
    const userId = req.user.id;
    const ok = await deleteApiKey(keyId, userId);
    if (!ok) return res.status(404).json({ error: 'key not found' });
    return res.json({ ok: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'internal' });
  }
});

router.get('/me', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await getUserById(userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    return res.json(user);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'internal' });
  }
});

module.exports = router;
