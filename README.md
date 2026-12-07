# Aplikasi Pengelolaan Data Mahasiswa (Node.js + Express + MySQL)

Latihan PaaS: aplikasi web untuk mengelola data mahasiswa (NIM, nama, program studi, semester, email).
Dijalankan lokal dengan MySQL Laragon, lalu di-deploy ke **Railway** lewat **GitHub**.

Fitur:
- Versi 1 (folder ini): tambah, tampilkan, ubah, hapus data mahasiswa
- Versi 2 (folder `update-fitur-cari/`): tambahan **cari berdasarkan NIM** (untuk langkah 7 dan 8)

Struktur:
```
data-mahasiswa/
├── app.js            # server Express + semua route
├── db.js             # koneksi MySQL + auto-buat tabel
├── views/            # halaman (EJS)
├── public/style.css  # tampilan
├── .env.example      # contoh konfigurasi lokal
└── package.json
```

Tabel `mahasiswa` (dan database `db_mahasiswa` di lokal) **dibuat otomatis** saat aplikasi start. Tidak perlu import SQL.

---

## Langkah 1 & 2: Siapkan aplikasi dan uji secara lokal (Laragon)

1. Instal **Node.js LTS** dari https://nodejs.org (cek: `node -v` di terminal).
2. Buka **Laragon** lalu klik **Start All** (MySQL harus jalan, default port 3306, user `root`, password kosong).
3. Ekstrak folder `data-mahasiswa`, buka terminal di folder itu (di Laragon bisa klik **Terminal**, lalu `cd` ke folder).
4. Buat file `.env` dari contoh:
   ```bash
   copy .env.example .env        # Windows (CMD)
   # atau: cp .env.example .env  # Git Bash / Linux
   ```
   Kalau MySQL Laragon kamu pakai password, isi `DB_PASSWORD=` di `.env`.
5. Instal dependensi lalu jalankan:
   ```bash
   npm install
   npm start
   ```
   Kalau berhasil, terminal menampilkan:
   ```
   [db] Terhubung ke MySQL 127.0.0.1:3306/db_mahasiswa
   Data Mahasiswa berjalan di port 3000
   ```
6. Buka http://localhost:3000, coba tambah beberapa data.
7. Bukti data tersimpan di database: di Laragon klik **Database** (HeidiSQL), buka database `db_mahasiswa` → tabel `mahasiswa`. Data yang kamu input ada di sana.

---

## Langkah 3: Push ke GitHub

1. Buat repository baru di https://github.com/new (mis. `data-mahasiswa`), **jangan** centang "Add README".
2. Di terminal folder `data-mahasiswa`:
   ```bash
   git init
   git add .
   git commit -m "Versi 1: CRUD data mahasiswa"
   git branch -M main
   git remote add origin https://github.com/USERNAME/data-mahasiswa.git
   git push -u origin main
   ```
   File `.env` dan `node_modules` **tidak ikut** ter-upload karena sudah ada di `.gitignore` (rahasia tidak boleh masuk GitHub).

---

## Langkah 3 (lanjutan): Deploy ke Railway

1. Login ke https://railway.com memakai akun GitHub.
2. **New Project** → **Deploy from GitHub repo** → pilih repo `data-mahasiswa`. Railway otomatis mendeteksi Node.js dan menjalankan `npm start`.
3. Tambah database: di dalam project klik **+ Create** (atau **New**) → **Database** → **MySQL**. Akan muncul service baru bernama `MySQL`.
4. Deploy pertama boleh gagal dulu (belum ada variabel database). Itu normal, lanjut ke langkah 4.

## Langkah 4: Atur konfigurasi (environment variables)

1. Klik service aplikasi (`data-mahasiswa`) → tab **Variables** → **New Variable**.
2. Tambahkan:
   | Nama variabel | Nilai |
   |---|---|
   | `MYSQL_URL` | `${{MySQL.MYSQL_URL}}` |
   | `APP_NAME` | `Data Mahasiswa Universitas Dipa Makassar` (bebas) |

   `${{MySQL.MYSQL_URL}}` adalah *reference variable*: Railway otomatis mengisi alamat, user, dan password database dari service MySQL. Jadi password tidak pernah ditulis di kode.
   (Alternatif: isi `MYSQLHOST`, `MYSQLPORT`, `MYSQLUSER`, `MYSQLPASSWORD`, `MYSQLDATABASE` dengan `${{MySQL.MYSQLHOST}}` dst. Aplikasi mendukung keduanya.)
   `PORT` **tidak perlu** diisi, Railway mengisinya sendiri.
3. Klik **Deploy** / **Apply changes**. Tunggu status **Active / Success**.
4. Buka **Settings** → **Networking** → **Generate Domain**. Kamu dapat URL seperti `https://data-mahasiswa-production.up.railway.app`. Aplikasi sekarang bisa diakses dari internet.
5. Cek juga `https://URL-KAMU/health`, harus muncul `{"status":"ok","database":"terhubung"}`.

## Langkah 5: Periksa persistensi

1. Tambahkan 2-3 data mahasiswa lewat URL Railway.
2. Restart aplikasi: service aplikasi → tab **Deployments** → titik tiga di deployment aktif → **Restart** (atau **Redeploy**).
3. Setelah aktif lagi, buka URL. Data **masih ada**, karena tersimpan di service MySQL (punya volume sendiri), bukan di dalam aplikasi.
4. Bisa dicek juga di service **MySQL** → tab **Data** → tabel `mahasiswa`.

## Langkah 6: Pantau aplikasi (log)

1. Service aplikasi → **Deployments** → klik deployment → **View logs**.
   - **Build Logs**: proses `npm install`.
   - **Deploy Logs**: output aplikasi. Setiap request tercatat, misalnya `GET /` atau `POST /tambah`.
2. Contoh mengidentifikasi error: hapus sementara variabel `MYSQL_URL`, lalu deploy. Log akan menampilkan
   ```
   [FATAL] Gagal terhubung ke database: connect ECONNREFUSED 127.0.0.1:3306
   ```
   Artinya aplikasi tidak menemukan database → kembalikan variabel `MYSQL_URL`, deploy lagi, status kembali normal.
   (Screenshot kedua kondisi ini bagus untuk laporan.)

## Langkah 7: Lakukan pembaruan (fitur cari NIM)

1. Salin isi folder `update-fitur-cari/` ke folder `data-mahasiswa/` (timpa file lama):
   - `update-fitur-cari/app.js` → `data-mahasiswa/app.js`
   - `update-fitur-cari/views/index.ejs` → `data-mahasiswa/views/index.ejs`
2. Coba dulu di lokal: `npm start`, buka http://localhost:3000. Sekarang ada kotak **Cari berdasarkan NIM** dan footer bertuliskan "Versi 2".
3. Push ke GitHub:
   ```bash
   git add .
   git commit -m "Versi 2: tambah fitur cari berdasarkan NIM"
   git push
   ```
4. Railway otomatis mendeteksi commit baru dan deploy ulang. Lihat di tab **Deployments**, deployment baru muncul paling atas. Buka URL, fitur cari sudah tersedia.

## Langkah 8: Lakukan rollback

**Cara A: fasilitas platform Railway**
1. Service aplikasi → tab **Deployments**.
2. Cari deployment lama ("Versi 1: CRUD data mahasiswa") → klik titik tiga → **Rollback**.
3. Setelah selesai, buka URL. Kotak cari hilang dan footer kembali "Versi 1". Data tetap ada karena database tidak ikut di-rollback.

**Cara B: deploy ulang versi kode sebelumnya lewat Git**
```bash
git log --oneline          # lihat daftar commit
git revert HEAD            # buat commit baru yang membatalkan commit terakhir
git push                   # Railway otomatis deploy versi lama
```
Untuk kembali ke Versi 2 lagi, cukup `git revert HEAD` sekali lagi lalu `git push` (atau Redeploy deployment Versi 2 dari tab Deployments).

---

## Ringkasan variabel lingkungan

| Variabel | Lokal (.env) | Railway | Keterangan |
|---|---|---|---|
| `PORT` | `3000` | otomatis | Port server |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | ya | - | Koneksi MySQL Laragon |
| `MYSQL_URL` | - | `${{MySQL.MYSQL_URL}}` | Koneksi MySQL Railway |
| `APP_NAME` | opsional | opsional | Judul halaman |

## Masalah umum

- **`ECONNREFUSED 127.0.0.1:3306` di lokal**: MySQL Laragon belum di-Start.
- **`Access denied for user 'root'`**: password MySQL Laragon tidak cocok, isi `DB_PASSWORD` di `.env`.
- **Di Railway muncul "Application failed to respond"**: cek Deploy Logs; biasanya variabel `MYSQL_URL` belum diisi atau nama service MySQL bukan `MySQL` (sesuaikan `${{NamaService.MYSQL_URL}}`).
- **Railway minta kartu kredit/upgrade**: akun baru biasanya dapat kredit trial. Jika habis, aplikasi berhenti sampai plan diperbarui.
