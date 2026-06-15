const express = require('express');
const { getAllUsers, updateUserAdminStatus, getUserById } = require('../models/userModel');
const { insertAuditLog } = require('../db');

const router = express.Router();

// List all users
router.get('/', async (req, res) => {
  try {
    const users = await getAllUsers();
    res.json(users);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal' });
  }
});

// Get user by id
router.get('/:id', async (req, res) => {
  try {
    const userId = Number(req.params.id);
    const user = await getUserById(userId);
    if (!user) return res.status(404).json({ error: 'user not found' });
    res.json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal' });
  }
});

// Update user admin status
router.put('/:id/admin', async (req, res) => {
  try {
    const userId = Number(req.params.id);
    const { isAdmin } = req.body;
    if (typeof isAdmin !== 'boolean') return res.status(400).json({ error: 'isAdmin must be boolean' });
    
    // Prevent self-demotion
    if (userId === req.user.id && !isAdmin) {
      return res.status(400).json({ error: 'cannot demote yourself' });
    }

    const ok = await updateUserAdminStatus(userId, isAdmin);
    if (!ok) return res.status(404).json({ error: 'user not found' });
    
    const user = await getUserById(userId);
    const actor = req.user.id;
    await insertAuditLog(actor, isAdmin ? 'promote_user_to_admin' : 'demote_user_from_admin', { user });
    
    res.json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal' });
  }
});

module.exports = router;
