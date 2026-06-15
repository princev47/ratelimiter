const client = require('prom-client');

const registry = new client.Registry();
registry.setDefaultLabels({ app: 'rate-limiter-backend' });
client.collectDefaultMetrics({ register: registry, prefix: 'backend_' });

const requestCounter = new client.Counter({
  name: 'backend_http_requests_total',
  help: 'Total HTTP requests received by backend',
  labelNames: ['method', 'route', 'status']
});

const requestDuration = new client.Histogram({
  name: 'backend_http_request_duration_seconds',
  help: 'Backend request duration in seconds',
  labelNames: ['method', 'route', 'status'],
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2, 5]
});

function metricsMiddleware(req, res, next) {
  const start = process.hrtime();
  res.once('finish', () => {
    const [seconds, nanoseconds] = process.hrtime(start);
    const duration = seconds + nanoseconds / 1e9;
    const route = req.route?.path || req.path || req.originalUrl || 'unknown';
    const status = String(res.statusCode);
    requestCounter.labels(req.method, route, status).inc();
    requestDuration.labels(req.method, route, status).observe(duration);
  });
  next();
}

async function metricsHandler(req, res) {
  res.set('Content-Type', registry.contentType);
  res.end(await registry.metrics());
}

module.exports = {
  metricsMiddleware,
  metricsHandler,
  registry
};
