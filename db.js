// Koneksi database MySQL.
// Konfigurasi dibaca dari environment variable, urutan prioritas:
//   1. MYSQL_URL / DATABASE_URL  (format: mysql://user:pass@host:port/db)
//   2. DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME  (dipakai di .env lokal)
//   3. MYSQLHOST, MYSQLPORT, MYSQLUSER, MYSQLPASSWORD, MYSQLDATABASE  (bawaan Railway)
const mysql = require('mysql2/promise');

function getConfig() {
  const url = process.env.MYSQL_URL || process.env.DATABASE_URL;
  if (url) {
    const u = new URL(url);
    return {
      host: u.hostname,
      port: Number(u.port || 3306),
      user: decodeURIComponent(u.username),
      password: decodeURIComponent(u.password),
      database: u.pathname.replace(/^\//, ''),
    };
  }
  const env = process.env;
  return {
    host: env.DB_HOST || env.MYSQLHOST || '127.0.0.1',
    port: Number(env.DB_PORT || env.MYSQLPORT || 3306),
    user: env.DB_USER || env.MYSQLUSER || 'root',
    password: env.DB_PASSWORD ?? env.MYSQLPASSWORD ?? '',
    database: env.DB_NAME || env.MYSQLDATABASE || 'db_mahasiswa',
  };
}

const config = { ...getConfig(), allowPublicKeyRetrieval: true }; // DIUBAH
let pool;

// Membuat database (jika belum ada) dan tabel mahasiswa saat aplikasi start.
async function init() {
  try {
    const conn = await mysql.createConnection({
      host: config.host, port: config.port, user: config.user, password: config.password, allowPublicKeyRetrieval: true, // DIUBAH
    });
    await conn.query(`CREATE DATABASE IF NOT EXISTS \`${config.database}\``);
    await conn.end();
  } catch (err) {
    // Di Railway database sudah dibuat otomatis, jadi error di sini boleh diabaikan.
    console.warn('[db] Lewati CREATE DATABASE:', err.message);
  }

  pool = mysql.createPool({ ...config, waitForConnections: true, connectionLimit: 10 });

  await pool.query(`
    CREATE TABLE IF NOT EXISTS mahasiswa (
      id INT AUTO_INCREMENT PRIMARY KEY,
      nim VARCHAR(20) NOT NULL UNIQUE,
      nama VARCHAR(100) NOT NULL,
      prodi VARCHAR(100) NOT NULL,
      semester TINYINT UNSIGNED NOT NULL,
      email VARCHAR(100) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  console.log(`[db] Terhubung ke MySQL ${config.host}:${config.port}/${config.database}`);
}

function getPool() {
  if (!pool) throw new Error('Database belum diinisialisasi');
  return pool;
}

module.exports = { init, getPool };