const { getApiKeyRow } = require('../db');
const jwt = require('jsonwebtoken');
require('dotenv').config();

async function apiKeyOrJwtMiddleware(req, res, next) {
  try {
    const apiKey = req.headers['x-api-key'];
    if (apiKey) {
      const row = await getApiKeyRow(apiKey);
      if (!row) return res.status(401).json({ error: 'invalid api key' });
      req.apiKey = row.api_key;
      req.userId = row.user_id;
      return next();
    }

    const h = req.headers.authorization;
    if (h && h.startsWith('Bearer ')) {
      const token = h.split(' ')[1];
      try {
        const payload = jwt.verify(token, process.env.JWT_SECRET || 'secret');
        req.user = payload;
        return next();
      } catch (err) {
        return res.status(401).json({ error: 'invalid token' });
      }
    }

    return res.status(401).json({ error: 'missing credentials' });
  } catch (err) {
    console.error('apikey middleware error', err);
    return res.status(500).json({ error: 'internal' });
  }
}

module.exports = apiKeyOrJwtMiddleware;
