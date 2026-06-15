const { pool } = require('../db');

async function createUser({ email, passwordHash, name, isAdmin = 0 }) {
  const [result] = await pool.query('INSERT INTO users (email, password, name, is_admin) VALUES (?, ?, ?, ?)', [email, passwordHash, name, isAdmin ? 1 : 0]);
  return { id: result.insertId, email, name, is_admin: isAdmin ? 1 : 0 };
}

async function getUserByEmail(email) {
  const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
  return rows[0];
}

async function createApiKey({ userId, apiKey, name }) {
  const [result] = await pool.query('INSERT INTO api_keys (user_id, api_key, name) VALUES (?, ?, ?)', [userId, apiKey, name]);
  return { id: result.insertId, apiKey, name };
}

async function listApiKeys(userId) {
  const [rows] = await pool.query('SELECT id, api_key as apiKey, name, created_at as createdAt FROM api_keys WHERE user_id = ?', [userId]);
  return rows;
}

async function getUserById(id) {
  const [rows] = await pool.query('SELECT id, email, name, is_admin as isAdmin FROM users WHERE id = ?', [id]);
  return rows[0];
}

async function deleteApiKey(keyId, userId) {
  const [result] = await pool.query('DELETE FROM api_keys WHERE id = ? AND user_id = ?', [keyId, userId]);
  return result.affectedRows > 0;
}

async function getUserByApiKey(apiKey) {
  const [rows] = await pool.query(`
    SELECT u.id, u.email, u.name, u.is_admin as isAdmin, ak.id as apiKeyId
    FROM users u
    JOIN api_keys ak ON u.id = ak.user_id
    WHERE ak.api_key = ?
  `, [apiKey]);
  return rows[0];
}

async function getAllUsers() {
  const [rows] = await pool.query('SELECT id, email, name, is_admin as isAdmin, created_at as createdAt FROM users ORDER BY created_at DESC');
  return rows;
}

async function updateUserAdminStatus(userId, isAdmin) {
  const [result] = await pool.query('UPDATE users SET is_admin = ? WHERE id = ?', [isAdmin ? 1 : 0, userId]);
  return result.affectedRows > 0;
}

module.exports = { createUser, getUserByEmail, createApiKey, listApiKeys, getUserById, deleteApiKey, getAllUsers, updateUserAdminStatus, getUserByApiKey };
