const client = require('prom-client');

const registry = new client.Registry();
registry.setDefaultLabels({ app: 'rate-limiter-gateway' });
client.collectDefaultMetrics({ register: registry, prefix: 'gateway_' });

const requestCounter = new client.Counter({
  name: 'gateway_http_requests_total',
  help: 'Total HTTP requests received by gateway',
  labelNames: ['method', 'route', 'status']
});

const requestDuration = new client.Histogram({
  name: 'gateway_http_request_duration_seconds',
  help: 'Gateway request duration in seconds',
  labelNames: ['method', 'route', 'status'],
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2, 5]
});

const kafkaSent = new client.Counter({
  name: 'gateway_kafka_messages_sent_total',
  help: 'Total Kafka messages sent from gateway',
  labelNames: ['topic']
});

const kafkaFailed = new client.Counter({
  name: 'gateway_kafka_message_send_failures_total',
  help: 'Total Kafka send failures from gateway',
  labelNames: ['topic']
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

function recordKafkaSend(topic) {
  kafkaSent.labels(topic).inc();
}

function recordKafkaSendFailure(topic) {
  kafkaFailed.labels(topic).inc();
}

async function metricsHandler(req, res) {
  res.set('Content-Type', registry.contentType);
  res.end(await registry.metrics());
}

module.exports = {
  metricsMiddleware,
  metricsHandler,
  recordKafkaSend,
  recordKafkaSendFailure
};
