require('dotenv').config();
const express = require('express');
const path = require('path');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;
const APP_NAME = process.env.APP_NAME || 'Data Mahasiswa';

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Log sederhana setiap request (terlihat di tab Logs Railway)
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.url}`);
  next();
});

function validasi(body) {
  const data = {
    nim: (body.nim || '').trim(),
    nama: (body.nama || '').trim(),
    prodi: (body.prodi || '').trim(),
    semester: parseInt(body.semester, 10),
    email: (body.email || '').trim(),
  };
  const errors = [];
  if (!data.nim) errors.push('NIM wajib diisi');
  if (!data.nama) errors.push('Nama wajib diisi');
  if (!data.prodi) errors.push('Program studi wajib diisi');
  if (!(data.semester >= 1 && data.semester <= 14)) errors.push('Semester harus angka 1 - 14');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) errors.push('Format email tidak valid');
  return { data, errors };
}

// READ: tampilkan semua data + CARI berdasarkan NIM (?nim=...)
app.get('/', async (req, res, next) => {
  try {
    const pool = db.getPool();
    const cari = (req.query.nim || '').trim();

    let sql = 'SELECT * FROM mahasiswa';
    const params = [];
    if (cari) {
      sql += ' WHERE nim LIKE ?';
      params.push(`%${cari}%`);
    }
    sql += ' ORDER BY nim';
    const [rows] = await pool.query(sql, params);

    // Statistik untuk kartu ringkasan di atas tabel
    const [[stat]] = await pool.query(
      'SELECT COUNT(*) AS total, COUNT(DISTINCT prodi) AS prodi, ROUND(AVG(semester), 1) AS rataSemester FROM mahasiswa'
    );

    res.render('index', { appName: APP_NAME, mahasiswa: rows, cari, stat, pesan: req.query.pesan });
  } catch (err) { next(err); }
});

// CREATE: form tambah
app.get('/tambah', (req, res) => {
  res.render('form', { appName: APP_NAME, judul: 'Tambah Mahasiswa', action: '/tambah', data: {}, errors: [] });
});

app.post('/tambah', async (req, res, next) => {
  const { data, errors } = validasi(req.body);
  if (errors.length) {
    return res.status(400).render('form', { appName: APP_NAME, judul: 'Tambah Mahasiswa', action: '/tambah', data, errors });
  }
  try {
    await db.getPool().query(
      'INSERT INTO mahasiswa (nim, nama, prodi, semester, email) VALUES (?, ?, ?, ?, ?)',
      [data.nim, data.nama, data.prodi, data.semester, data.email]
    );
    res.redirect('/?pesan=' + encodeURIComponent('Data berhasil ditambahkan'));
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(400).render('form', { appName: APP_NAME, judul: 'Tambah Mahasiswa', action: '/tambah', data, errors: ['NIM sudah terdaftar'] });
    }
    next(err);
  }
});

// UPDATE: form ubah
app.get('/ubah/:id', async (req, res, next) => {
  try {
    const [rows] = await db.getPool().query('SELECT * FROM mahasiswa WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.redirect('/?pesan=' + encodeURIComponent('Data tidak ditemukan'));
    res.render('form', { appName: APP_NAME, judul: 'Ubah Mahasiswa', action: '/ubah/' + rows[0].id, data: rows[0], errors: [] });
  } catch (err) { next(err); }
});

app.post('/ubah/:id', async (req, res, next) => {
  const action = '/ubah/' + req.params.id;
  const { data, errors } = validasi(req.body);
  if (errors.length) {
    return res.status(400).render('form', { appName: APP_NAME, judul: 'Ubah Mahasiswa', action, data, errors });
  }
  try {
    await db.getPool().query(
      'UPDATE mahasiswa SET nim = ?, nama = ?, prodi = ?, semester = ?, email = ? WHERE id = ?',
      [data.nim, data.nama, data.prodi, data.semester, data.email, req.params.id]
    );
    res.redirect('/?pesan=' + encodeURIComponent('Data berhasil diubah'));
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(400).render('form', { appName: APP_NAME, judul: 'Ubah Mahasiswa', action, data, errors: ['NIM sudah dipakai mahasiswa lain'] });
    }
    next(err);
  }
});

// DELETE
app.post('/hapus/:id', async (req, res, next) => {
  try {
    await db.getPool().query('DELETE FROM mahasiswa WHERE id = ?', [req.params.id]);
    res.redirect('/?pesan=' + encodeURIComponent('Data berhasil dihapus'));
  } catch (err) { next(err); }
});

// Health check
app.get('/health', async (req, res) => {
  try {
    await db.getPool().query('SELECT 1');
    res.json({ status: 'ok', database: 'terhubung' });
  } catch (err) {
    res.status(500).json({ status: 'error', pesan: err.message });
  }
});

// Penanganan error: tampil di log
app.use((err, req, res, next) => {
  console.error('[ERROR]', err);
  res.status(500).send('Terjadi kesalahan pada server. Cek log aplikasi.');
});

db.init()
  .then(() => {
    app.listen(PORT, () => console.log(`${APP_NAME} berjalan di port ${PORT}`));
  })
  .catch((err) => {
    console.error('[FATAL] Gagal terhubung ke database:', err.message);
    process.exit(1);
  });