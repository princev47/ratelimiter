const dotenv = require('dotenv');
const app = require('./app');
const { init } = require('./db');
const { initKafka } = require('./kafka/producer');

dotenv.config();

const PORT = process.env.PORT || 3000;

async function start() {
  try {
    await init();
    console.log('[Backend] Database initialized');
    
    await initKafka();
    console.log('[Backend] Kafka producer initialized');
    
    app.listen(PORT, () => console.log(`[Backend] Server listening on ${PORT}`));
  } catch (err) {
    console.error('[Backend] Startup error:', err);
    process.exit(1);
  }
}

start();
