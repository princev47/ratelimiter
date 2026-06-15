const { getUserByApiKey } = require('../models/userModel');

async function apiKeyMiddleware(req, res, next) {
  try {
    const apiKey = req.headers['x-api-key'];
    
    if (!apiKey) {
      return res.status(401).json({ error: 'Missing API key in x-api-key header' });
    }

    const user = await getUserByApiKey(apiKey);
    
    if (!user) {
      return res.status(401).json({ error: 'Invalid API key' });
    }

    // Attach user and API key info to request
    req.user = user;
    req.apiKey = apiKey;
    next();
  } catch (err) {
    console.error('API Key Auth Error:', err);
    return res.status(500).json({ error: 'internal' });
  }
}

module.exports = apiKeyMiddleware;
