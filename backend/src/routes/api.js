const express = require('express');
const auth = require('../middleware/auth');
const apiKeyAuth = require('../middleware/apikey');
const { rateLimiterMiddleware, apiKeyRateLimiterMiddleware } = require('../middleware/rateLimiter');
const { insertAuditLog } = require('../db');

const router = express.Router();

// Protected endpoint with rate limiting (JWT Auth)
router.get('/limited', auth, rateLimiterMiddleware, async (req, res) => {
  try {
    // Log this successful request
    const userId = req.user.id;
    await insertAuditLog(userId, 'api_request', { path: '/api/limited', method: 'GET' });
    
    res.json({
      ok: true,
      message: 'Success! You have access to this rate-limited endpoint',
      user_id: userId,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal' });
  }
});

// Protected endpoint with rate limiting (API Key Auth)
router.get('/limited-apikey', apiKeyAuth, apiKeyRateLimiterMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const apiKeyId = req.user.apiKeyId;
    
    // Log this successful request
    await insertAuditLog(userId, 'api_request_apikey', { 
      path: '/api/limited-apikey', 
      method: 'GET',
      apiKeyId: apiKeyId
    });
    
    res.json({
      ok: true,
      message: 'Success! You have access to this rate-limited API key endpoint',
      user_id: userId,
      api_key_id: apiKeyId,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal' });
  }
});

module.exports = router;
