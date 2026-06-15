const { send } = require('../kafka/producer');
const { insertRequestLog } = require('../db');
const { invalidateAnalyticsCache } = require('../cache');

const KAFKA_TOPIC = process.env.KAFKA_TOPIC || 'request-logs';

function requestLoggingMiddleware(req, res, next) {
  const start = process.hrtime();

  res.once('finish', () => {
    const [seconds, nanoseconds] = process.hrtime(start);
    const latencyMs = Math.round((seconds * 1000) + (nanoseconds / 1e6));

    const payload = {
      api_key: req.apiKey || null,
      user_id: req.user?.id || null,
      path: req.originalUrl || req.path || 'unknown',
      method: req.method || 'UNKNOWN',
      status: res.statusCode || 500,
      latency_ms: latencyMs,
      ip: req.ip || req.connection.remoteAddress || 'unknown',
      timestamp: new Date().toISOString()
    };

    if (process.env.NODE_ENV !== 'test') {
      insertRequestLog(payload)
        .then(() => invalidateAnalyticsCache())
        .catch(err => {
          console.error('[RequestLogging] Failed to write request log:', err.message);
        });
    }

    if (process.env.BACKEND_LOG_TO_KAFKA === 'true') {
      send(KAFKA_TOPIC, payload).catch(err => {
        console.error('[RequestLogging] Failed to send log:', err.message);
      });
    }
  });

  next();
}

module.exports = requestLoggingMiddleware;
