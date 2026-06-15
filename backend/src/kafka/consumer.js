const { Kafka } = require('kafkajs');
const { init, pool } = require('../db');
require('dotenv').config();

const brokers = (process.env.KAFKA_BROKERS || 'localhost:9092').split(',');
const topicName = process.env.KAFKA_TOPIC || 'request-logs';
const groupId = process.env.KAFKA_CONSUMER_GROUP || 'rate-limiter-analytics-group';
const clientId = process.env.KAFKA_CLIENT_ID || 'rate-limiter-analytics-consumer';

async function processMessage(message) {
  const raw = message.value.toString();
  let payload;
  try {
    payload = JSON.parse(raw);
  } catch (err) {
    console.error('Invalid JSON payload', raw, err);
    return;
  }

  const {
    api_key: apiKey = null,
    user_id: userId = null,
    path = null,
    method = null,
    status = null,
    latency_ms: latencyMs = null,
    ip = null
  } = payload;

  try {
    await pool.query(
      'INSERT INTO request_logs (api_key, user_id, path, method, status, latency_ms, ip) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [apiKey, userId, path, method, status, latencyMs, ip]
    );
  } catch (err) {
    console.error('Failed to write request log to MySQL', err, payload);
  }
}

async function start() {
  console.log('Starting Kafka consumer for request logs');
  await init();
  const kafka = new Kafka({ brokers, clientId });
  const consumer = kafka.consumer({ groupId });

  await consumer.connect();
  await consumer.subscribe({ topic: topicName, fromBeginning: true });

  await consumer.run({
    eachMessage: async ({ topic, partition, message }) => {
      try {
        await processMessage(message);
      } catch (err) {
        console.error('Error processing Kafka message', err);
      }
    }
  });

  consumer.on('consumer.crash', (event) => {
    console.error('Kafka consumer crashed', event);
  });

  process.on('SIGINT', async () => {
    console.log('Shutting down Kafka consumer');
    await consumer.disconnect();
    process.exit(0);
  });
}

start().catch((err) => {
  console.error('Failed to start Kafka consumer', err);
  process.exit(1);
});
