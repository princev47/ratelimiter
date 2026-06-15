const dotenv = require('dotenv');
const app = require('./app');
const { initKafka } = require('./kafka/producer');

dotenv.config();

const PORT = process.env.GATEWAY_PORT || 8080;

initKafka().catch((e) => console.warn('kafka init failed', e));

app.listen(PORT, () => console.log(`Gateway listening on ${PORT}`));
