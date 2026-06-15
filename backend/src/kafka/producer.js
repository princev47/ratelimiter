const { Kafka } = require('kafkajs');
require('dotenv').config();

let producer = null;
let enabled = false;

async function initKafka() {
  try {
    const brokers = (process.env.KAFKA_BROKERS || 'localhost:9092').split(',');
    if (!brokers || !brokers[0]) {
      console.log('[Kafka Producer] Kafka brokers not configured');
      return;
    }

    const kafka = new Kafka({ brokers, clientId: 'rate-limiter-backend-producer' });
    producer = kafka.producer();
    await producer.connect();
    enabled = true;
    console.log('[Kafka Producer] Connected successfully');
  } catch (err) {
    console.error('[Kafka Producer] Failed to initialize:', err.message);
  }
}

async function send(topic, message) {
  if (!enabled || !producer) {
    console.log('[Kafka Producer] Disabled — message:', message);
    return;
  }

  try {
    await producer.send({
      topic,
      messages: [{ value: JSON.stringify(message) }]
    });
  } catch (err) {
    console.error('[Kafka Producer] Send error:', err.message);
  }
}

async function disconnect() {
  if (producer) {
    await producer.disconnect();
  }
}

module.exports = { initKafka, send, disconnect };
