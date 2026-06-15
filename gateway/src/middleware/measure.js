const { send } = require('../kafka/producer');
const { recordKafkaSend, recordKafkaSendFailure } = require('../metrics');

function measureMiddleware(req, res, next) {
  const start = Date.now();
  res.once('finish', async () => {
    const latency = Date.now() - start;
    const payload = {
      path: req.originalUrl,
      method: req.method,
      status: res.statusCode,
      latency_ms: latency,
      api_key: req.apiKey || null,
      user_id: req.user ? req.user.id : (req.userId || null),
      ip: req.ip || req.connection.remoteAddress,
      timestamp: new Date().toISOString()
    };
    try {
      await send(process.env.KAFKA_TOPIC || 'request-logs', payload);
      recordKafkaSend(process.env.KAFKA_TOPIC || 'request-logs');
    } catch (err) {
      recordKafkaSendFailure(process.env.KAFKA_TOPIC || 'request-logs');
      console.error('failed to send kafka message', err);
    }
    console.log('request-log:', payload);
  });
  next();
}

module.exports = measureMiddleware;
