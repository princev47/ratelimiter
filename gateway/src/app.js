const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const dotenv = require('dotenv');

dotenv.config();

const apiKeyOrJwt = require('./middleware/apikey');
const measure = require('./middleware/measure');
const { metricsHandler } = require('./metrics');

const app = express();
app.use(express.json());
app.get('/health', (req, res) => res.json({ ok: true }));
app.get('/metrics', metricsHandler);
app.use('/proxy', apiKeyOrJwt, measure, createProxyMiddleware({
  target: process.env.TARGET_SERVICE_URL || 'http://localhost:3000',
  changeOrigin: true,
  pathRewrite: { '^/proxy': '' },
  onProxyReq: (proxyReq, req) => {
    if (req.apiKey) proxyReq.setHeader('x-forwarded-api-key', req.apiKey);
    if (req.user) proxyReq.setHeader('x-forwarded-user-id', String(req.user.id));
  }
}));

module.exports = app;
