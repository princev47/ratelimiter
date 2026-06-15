const mysql = require('mysql2/promise');

async function resetDB() {
  const pool = mysql.createPool({
    host: 'localhost',
    port: 3306,
    user: 'root',
    password: 'rootpassword',
  });

  try {
    console.log('Dropping rate_limiter database...');
    await pool.query('DROP DATABASE IF EXISTS rate_limiter');
    
    console.log('Creating rate_limiter database...');
    await pool.query('CREATE DATABASE rate_limiter');
    
    console.log('✅ Database reset successfully!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Error:', err.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

resetDB();
