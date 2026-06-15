const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.MYSQL_HOST || 'localhost',
  port: process.env.MYSQL_PORT ? Number(process.env.MYSQL_PORT) : 3306,
  user: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASSWORD || '',
  database: process.env.MYSQL_DATABASE || 'rate_limiter',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

async function getApiKeyRow(apiKey) {
  const [rows] = await pool.query('SELECT * FROM api_keys WHERE api_key = ?', [apiKey]);
  return rows[0];
}

async function getRateLimitConfigByApiKey(apiKey) {
  const [rows] = await pool.query(
    'SELECT algorithm, request_limit AS limit, window_seconds AS window FROM rate_limit_configs WHERE subject_type = ? AND subject_id = ? LIMIT 1',
    ['api_key', apiKey]
  );
  return rows[0] || null;
}

async function getRateLimitConfigByUserId(userId) {
  const [rows] = await pool.query(
    'SELECT algorithm, request_limit AS limit, window_seconds AS window FROM rate_limit_configs WHERE subject_type = ? AND subject_id = ? LIMIT 1',
    ['user', String(userId)]
  );
  return rows[0] || null;
}

async function getDefaultRateLimit() {
  const [rows] = await pool.query(
    "SELECT algorithm, request_limit AS limit, window_seconds AS window FROM rate_limit_configs WHERE subject_type = 'default' LIMIT 1"
  );
  return rows[0] || null;
}

module.exports = { pool, getApiKeyRow };

