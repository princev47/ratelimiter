const express = require('express');
const dotenv = require('dotenv');
const path = require('path');
const swaggerUi = require('swagger-ui-express');
const YAML = require('yamljs');

dotenv.config();

const { metricsMiddleware } = require('./metrics');
const requestLoggingMiddleware = require('./middleware/logging');
const authRoutes = require('./routes/auth');
const apiRoutes = require('./routes/api');
const adminRateLimits = require('./routes/adminRateLimits');
const adminUsers = require('./routes/adminUsers');
const requireAdmin = require('./middleware/admin');
const auditLogs = require('./routes/auditLogs');
const analyticsRoutes = require('./routes/analytics');

const swaggerDocument = YAML.load(path.join(__dirname, '../openapi.yaml'));

const app = express();
app.use(express.json());
app.use(metricsMiddleware);
app.use(requestLoggingMiddleware);
app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
app.get('/metrics', require('./metrics').metricsHandler);
app.use('/auth', authRoutes);
app.use('/api', apiRoutes);
app.use('/admin/rate-limits', require('./middleware/auth'), requireAdmin, adminRateLimits);
app.use('/admin/users', require('./middleware/auth'), requireAdmin, adminUsers);
app.use('/admin/audit-logs', require('./middleware/auth'), requireAdmin, auditLogs);
app.use('/admin/analytics', require('./middleware/auth'), requireAdmin, analyticsRoutes);
app.get('/', (req, res) => res.json({ ok: true, msg: 'Rate Limiter Backend' }));

module.exports = app;
