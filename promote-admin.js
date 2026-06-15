const mysql = require('mysql2/promise');

async function promoteAdmin() {
  const pool = mysql.createPool({
    host: 'localhost',
    port: 3306,
    user: 'root',
    password: 'rootpassword',
    database: 'rate_limiter'
  });

  try {
    await pool.query('UPDATE users SET is_admin=1 WHERE email=?', ['admin@example.com']);
    console.log('Admin user promoted successfully');
  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    await pool.end();
  }
}

promoteAdmin();
