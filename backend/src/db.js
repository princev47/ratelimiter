const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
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

async function init() {
  // create basic tables if they don't exist
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      email VARCHAR(255) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      name VARCHAR(255),
      is_admin TINYINT(1) NOT NULL DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS api_keys (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      api_key VARCHAR(255) NOT NULL UNIQUE,
      name VARCHAR(255),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS request_logs (
      id BIGINT AUTO_INCREMENT PRIMARY KEY,
      api_key VARCHAR(255),
      user_id INT,
      path VARCHAR(1024),
      method VARCHAR(10),
      status INT,
      latency_ms INT,
      ip VARCHAR(50),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS rate_limit_configs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      subject_type ENUM('user','api_key','default') NOT NULL,
      subject_id VARCHAR(255),
      algorithm VARCHAR(50) NOT NULL DEFAULT 'fixed',
      request_limit INT NOT NULL DEFAULT 100,
      window_seconds INT NOT NULL DEFAULT 60,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY unique_subject (subject_type, subject_id)
    ) ENGINE=InnoDB;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id BIGINT AUTO_INCREMENT PRIMARY KEY,
      actor_user_id INT,
      action VARCHAR(255) NOT NULL,
      details JSON,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB;
  `);

  // Insert default rate limit config if it doesn't exist
  const [existing] = await pool.query(
    "SELECT * FROM rate_limit_configs WHERE subject_type = 'default' LIMIT 1"
  );
  if (!existing || existing.length === 0) {
    await pool.query(
      "INSERT INTO rate_limit_configs (subject_type, subject_id, algorithm, request_limit, window_seconds) VALUES ('default', NULL, 'fixed', 3, 60)"
    );
  }

  // Create default admin user if it doesn't exist
  const [adminExists] = await pool.query(
    "SELECT * FROM users WHERE email = 'admin@example.com' LIMIT 1"
  );
  if (!adminExists || adminExists.length === 0) {
    const adminPassword = await bcrypt.hash('Admin123456', 10);
    await pool.query(
      "INSERT INTO users (email, password, name, is_admin) VALUES (?, ?, ?, ?)",
      ['admin@example.com', adminPassword, 'Admin User', 1]
    );
    console.log('✓ Admin user created: admin@example.com / Admin123456');
  }

  // Create default test user if it doesn't exist
  const [testExists] = await pool.query(
    "SELECT * FROM users WHERE email = 'test@example.com' LIMIT 1"
  );
  if (!testExists || testExists.length === 0) {
    const testPassword = await bcrypt.hash('Test123456', 10);
    await pool.query(
      "INSERT INTO users (email, password, name, is_admin) VALUES (?, ?, ?, ?)",
      ['test@example.com', testPassword, 'Test User', 0]
    );
    console.log('✓ Test user created: test@example.com / Test123456');
  }
}

// Rate limit config helpers
async function getAllRateLimitConfigs() {
  const [rows] = await pool.query('SELECT * FROM rate_limit_configs ORDER BY id DESC');
  return rows;
}

async function getRateLimitConfigById(id) {
  const [rows] = await pool.query('SELECT * FROM rate_limit_configs WHERE id = ? LIMIT 1', [id]);
  return rows[0] || null;
}

async function upsertRateLimitConfig({ subject_type, subject_id, algorithm, request_limit, window_seconds }) {
  // Try update existing by subject_type+subject_id, otherwise insert
  const [rows] = await pool.query('SELECT id FROM rate_limit_configs WHERE subject_type = ? AND subject_id = ? LIMIT 1', [subject_type, subject_id]);
  if (rows.length > 0) {
    const id = rows[0].id;
    await pool.query('UPDATE rate_limit_configs SET algorithm = ?, request_limit = ?, window_seconds = ? WHERE id = ?', [algorithm, request_limit, window_seconds, id]);
    return getRateLimitConfigById(id);
  }
  const [result] = await pool.query('INSERT INTO rate_limit_configs (subject_type, subject_id, algorithm, request_limit, window_seconds) VALUES (?, ?, ?, ?, ?)', [subject_type, subject_id, algorithm, request_limit, window_seconds]);
  return getRateLimitConfigById(result.insertId);
}

async function deleteRateLimitConfig(id) {
  const [result] = await pool.query('DELETE FROM rate_limit_configs WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

async function insertAuditLog(actorUserId, action, details) {
  await pool.query('INSERT INTO audit_logs (actor_user_id, action, details) VALUES (?, ?, ?)', [actorUserId, action, JSON.stringify(details || {})]);
}

async function insertRequestLog({ api_key = null, user_id = null, path = null, method = null, status = null, latency_ms = null, ip = null } = {}) {
  await pool.query(
    'INSERT INTO request_logs (api_key, user_id, path, method, status, latency_ms, ip) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [api_key, user_id, path, method, status, latency_ms, ip]
  );
}

async function getAuditLogById(id) {
  const [rows] = await pool.query('SELECT * FROM audit_logs WHERE id = ? LIMIT 1', [id]);
  return rows[0] || null;
}

async function getAuditLogs({ actorUserId, action, from, to, page = 1, pageSize = 50 } = {}) {
  const where = [];
  const params = [];
  if (actorUserId) {
    where.push('actor_user_id = ?');
    params.push(actorUserId);
  }
  if (action) {
    where.push('action = ?');
    params.push(action);
  }
  if (from) {
    where.push('created_at >= ?');
    params.push(from);
  }
  if (to) {
    where.push('created_at <= ?');
    params.push(to);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const countSql = `SELECT COUNT(*) as cnt FROM audit_logs ${whereSql}`;
  const [countRows] = await pool.query(countSql, params);
  const total = countRows[0] ? countRows[0].cnt : 0;

  const offset = (Math.max(1, page) - 1) * pageSize;
  const dataSql = `SELECT * FROM audit_logs ${whereSql} ORDER BY created_at DESC LIMIT ? OFFSET ?`;
  const dataParams = params.concat([Number(pageSize), Number(offset)]);
  const [rows] = await pool.query(dataSql, dataParams);

  return { total, page: Number(page), pageSize: Number(pageSize), items: rows };
}

async function getAnalyticsOverview() {
  const [rows] = await pool.query(`
    SELECT
      COUNT(*) AS total_requests,
      SUM(status = 429) AS blocked_requests,
      ROUND(AVG(latency_ms), 2) AS avg_latency_ms,
      COUNT(DISTINCT api_key) AS unique_api_keys
    FROM request_logs
  `);
  return rows[0] || { total_requests: 0, blocked_requests: 0, avg_latency_ms: 0, unique_api_keys: 0 };
}

async function getTopApis(limit = 10) {
  const [rows] = await pool.query(
    `SELECT path AS endpoint, COUNT(*) AS request_count, COALESCE(SUM(status = 429), 0) AS blocked_count, ROUND(AVG(latency_ms),2) AS avg_latency_ms FROM request_logs GROUP BY path ORDER BY request_count DESC LIMIT ?`,
    [Number(limit)]
  );
  return rows;
}

async function getTrafficTrends(interval = 'day', days = 7) {
  const validIntervals = { hour: '%Y-%m-%d %H:00:00', day: '%Y-%m-%d' };
  const fmt = validIntervals[interval] || validIntervals.day;
  const [rows] = await pool.query(
    `SELECT DATE_FORMAT(created_at, ?) AS period, COUNT(*) AS request_count, COALESCE(SUM(status = 429), 0) AS blocked_count, ROUND(AVG(latency_ms),2) AS avg_latency_ms
     FROM request_logs
     WHERE created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
     GROUP BY period
     ORDER BY period ASC`,
    [fmt, Number(days)]
  );
  return rows;
}

async function getUsageStats(limit = 10) {
  const [users] = await pool.query(
    `SELECT user_id, COUNT(*) AS request_count, COALESCE(SUM(status = 429), 0) AS blocked_count, ROUND(AVG(latency_ms),2) AS avg_latency_ms FROM request_logs WHERE user_id IS NOT NULL GROUP BY user_id ORDER BY request_count DESC LIMIT ?`,
    [Number(limit)]
  );
  return users;
}

async function getRateLimitConfigByApiKey(apiKey) {
  const [rows] = await pool.query('SELECT algorithm, request_limit AS `limit`, window_seconds AS `window` FROM rate_limit_configs WHERE subject_type = ? AND subject_id = ? LIMIT 1', ['api_key', apiKey]);
  return rows[0] || null;
}

async function getRateLimitConfigByUserId(userId) {
  const [rows] = await pool.query('SELECT algorithm, request_limit AS `limit`, window_seconds AS `window` FROM rate_limit_configs WHERE subject_type = ? AND subject_id = ? LIMIT 1', ['user', String(userId)]);
  return rows[0] || null;
}

async function getDefaultRateLimit() {
  const [rows] = await pool.query("SELECT algorithm, request_limit AS `limit`, window_seconds AS `window` FROM rate_limit_configs WHERE subject_type = 'default' LIMIT 1");
  return rows[0] || null;
}

module.exports = {
  pool,
  init,
  getAllRateLimitConfigs,
  getRateLimitConfigById,
  upsertRateLimitConfig,
  deleteRateLimitConfig,
  insertAuditLog,
  insertRequestLog,
  getAuditLogById,
  getAuditLogs,
  getAnalyticsOverview,
  getTopApis,
  getTrafficTrends,
  getUsageStats,
  getRateLimitConfigByApiKey,
  getRateLimitConfigByUserId,
  getDefaultRateLimit
};

