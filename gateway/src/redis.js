const Redis = require('ioredis');
require('dotenv').config();

function createTestRedisClient() {
  const noop = async () => null;
  const pipeline = () => {
    const ops = [];
    const p = new Proxy({}, {
      get(_, key) {
        if (key === 'exec') return async () => ops;
        return (...args) => {
          ops.push({ key, args });
          return p;
        };
      }
    });
    return p;
  };

  return new Proxy({ pipeline }, {
    get(target, key) {
      if (key === 'on') return () => {};
      if (key === 'disconnect' || key === 'quit') return async () => null;
      if (key in target) return target[key];
      return noop;
    }
  });
}

let client;
if (process.env.NODE_ENV === 'test') {
  client = createTestRedisClient();
} else if (process.env.REDIS_URL) {
  client = new Redis(process.env.REDIS_URL);
} else {
  client = new Redis({
    host: process.env.REDIS_HOST || '127.0.0.1',
    port: process.env.REDIS_PORT ? Number(process.env.REDIS_PORT) : 6379,
  });
}

if (process.env.NODE_ENV !== 'test') {
  client.on('error', (e) => console.error('Redis error', e));
}

module.exports = client;
