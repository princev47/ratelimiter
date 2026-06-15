const { Kafka } = require('kafkajs');
require('dotenv').config();

let producer = null;
let enabled = false;

async function initKafka() {
  const brokers = process.env.KAFKA_BROKERS;
  if (!brokers) return;
  const kafka = new Kafka({ brokers: brokers.split(',') });
  producer = kafka.producer();
  await producer.connect();
  enabled = true;
}

async function send(topic, message) {
  if (!enabled || !producer) {
    console.log('Kafka disabled — message:', message);
    return;
  }
  await producer.send({ topic, messages: [{ value: JSON.stringify(message) }] });
}

module.exports = { initKafka, send };
