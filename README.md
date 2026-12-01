# SITRIA — Sistem Informasi Tridarma Akademik FSTI ITK

Dashboard kinerja tridarma dosen FSTI ITK (penelitian, pengabdian, pengajaran, pendanaan,
kepakaran) untuk kebutuhan akreditasi, AMI, dan IKU. Data diambil dari SINTA, PDDIKTI, dan
Repository ITK.

- Situs: https://myst-tech.com/sitria/ (wajib login)
- Frontend: Vue 3 + Vite + Tailwind, di-hosting di GitHub Pages
- Data: Supabase (Postgres, free plan), hanya bisa dibaca user yang sudah login
- Pengguna: dosen, pimpinan, kaprodi/tim akreditasi, gugus mutu (bukan untuk mahasiswa)

---

## Fitur utama

| Menu | Isi |
|---|---|
| Ringkasan | KPI tridarma per cakupan & periode, cakupan data per jurusan |
| Pengajaran | Mata kuliah diampu (PDDikti), riwayat pendidikan, bimbingan TA (Repository ITK) |
| Penelitian | Statistik publikasi, koleksi karya, roadmap topik, pemetaan judul ke roadmap (AMI) |
| Pengabdian | Kegiatan PkM, pemetaan Abdimas ke roadmap |
| Direktori Dosen | Cari dosen (nama/keahlian) → **profil per dosen**: rekap per tahun, kelengkapan data, mitra kolaborasi, ekspor |
| SDM & Pakar | **DTPS Akreditasi** (rasio + **unduh rekap LKPS Excel** dengan lembar bukti), Cari Pakar |
| Pendanaan | Dana hibah per prodi, per dosen, per skema |

Di semua menu:
- **Filter global Cakupan** (FSTI / jurusan / prodi) dan **Periode** (TS-2 s.d. TS, 5 tahun,
  per tahun, semua tahun). Tersimpan di URL, jadi tampilan bisa dibagikan lewat **Salin tautan**.
- **Unduh Excel** di tabel utama; setiap file mencantumkan cakupan, periode, dan tanggal data.
- Tanggal data ("Data SINTA per …") tampil di header setiap halaman.

---

## Cara kerja singkat

```
 Portal sumber                 Laptop (script Python)              Supabase              Situs
┌──────────────┐  scrape   ┌───────────────────────────┐ upload ┌────────────┐ baca  ┌───────────┐
│ SINTA        │ ───────▶  │ src/data/prodi/<slug>/*.json│ ─────▶ │ tabel      │ ────▶ │ dashboard │
│ PDDIKTI      │           │ src/data/shared/*.json      │        │ `datasets` │ login │ (Vue)     │
│ Repo ITK     │           └───────────────────────────┘        └────────────┘       └───────────┘
└──────────────┘                (tidak di-commit)          npm run upload-data
```

- File JSON hanya ada **di laptop** (sudah masuk `.gitignore`). Isinya sekaligus jadi backup.
- Situs **tidak** membaca JSON lokal. Situs hanya membaca Supabase.
- Jadi setelah memperbarui data, cukup jalankan `npm run upload-data`.
  **Tidak perlu commit, push, atau build ulang.** Data baru langsung terlihat setelah halaman di-refresh.

---

## Persiapan (sekali saja, di laptop)

```bash
# 1. Frontend
npm install

# 2. Python (versi dari mise.toml) + virtualenv
python -m venv .venv
source .venv/bin/activate
pip install -r scripts/requirements.txt

# 3. Isi .env (contoh di .env.example)
cp .env.example .env
```

Isi `.env`:

| Variabel | Dari mana | Dipakai untuk |
|---|---|---|
| `SINTA_USERNAME`, `SINTA_PASSWORD` | Akun SINTA kamu | Scraper SINTA (tanpa login, SINTA hanya menampilkan 10 item per kategori) |
| `VITE_SUPABASE_URL` | Supabase → Settings → Data API → Project URL (`https://xxxx.supabase.co`, **tanpa** `/rest/v1/`) | Situs & upload |
| `VITE_SUPABASE_ANON_KEY` | Supabase → Settings → API Keys → **Publishable key** (`sb_publishable_…`) | Situs (aman di browser karena dilindungi RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Settings → API Keys → **Secret key** (`sb_secret_…`) | Hanya `npm run upload-data`. **Rahasia**: jangan diberi prefix `VITE_`, jangan di-commit, jangan dimasukkan ke GitHub Secrets |

> Kalau project Supabase masih baru: jalankan isi `supabase/schema.sql` di SQL Editor
> (membuat tabel `datasets` + aturan RLS).

---

## Mengelola data

Semua resep ada di **[docs/PANDUAN_DATA.md](docs/PANDUAN_DATA.md)**:

| Kebutuhan | Bagian |
|---|---|
| Update data rutin (SINTA, olah data, bimbingan TA) | A |
| Menambah prodi baru | B |
| Menambah dosen | C |
| **Memindahkan dosen ke prodi lain (homebase/DTPS)** | D |
| Menghapus dosen/prodi (`npm run upload-data -- --prune`) | E |
| PDDikti (semi-manual, reCAPTCHA) | F |
| Menambah jurusan | G |

Ringkasnya, update rutin:

```bash
source .venv/bin/activate
python scripts/sinta_scraper.py             # atau: <slug> untuk satu prodi
python scripts/build_expertise_data.py
python scripts/build_roadmap_mapping.py
python scripts/build_roadmap.py
python scripts/repository_itk_scraper.py    # --aggregate-only bila cache TA sudah ada
npm run upload-data
```

---

## Akun & akses

- Login memakai email + password. Pendaftaran publik dimatikan.
- Menambah pengguna: Supabase → **Authentication → Users → Add user** (centang *Auto Confirm User*).
- Mencabut akses: hapus user di halaman yang sama.
- Tanpa login, database mengembalikan data kosong (dijaga Row Level Security, lihat `supabase/schema.sql`).

---

## Menjalankan & deploy

```bash
npm run dev      # http://localhost:5173 (butuh .env berisi VITE_SUPABASE_*; login seperti biasa)
npm run build    # cek build lokal
```

- **Deploy otomatis**: setiap push ke `main` → GitHub Actions build → GitHub Pages
  (`.github/workflows/deploy.yml`). Butuh GitHub Secrets `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`.
- Push hanya diperlukan kalau **kode** berubah. Perubahan data cukup lewat `npm run upload-data`.
- **Keep-alive**: Supabase free dijeda setelah 7 hari tanpa aktivitas.
  `.github/workflows/supabase-keepalive.yml` melakukan satu query ringan setiap 3 hari. Kalau
  project tetap terjeda, buka dashboard Supabase lalu klik *Restore*.

---

## Troubleshooting

| Gejala | Penyebab & solusi |
|---|---|
| `upload-data`: *Invalid path specified in request URL* | `VITE_SUPABASE_URL` berakhiran `/rest/v1/`. Hapus bagian itu. |
| `upload-data`: *Invalid API key* / *permission denied* | `SUPABASE_SERVICE_ROLE_KEY` salah atau malah diisi publishable key. Gunakan secret key `sb_secret_…`. |
| Situs: "Gagal memuat data" | Project Supabase terjeda, atau secret GitHub belum diisi. |
| Login berhasil tapi menu kosong | Data belum di-upload. Jalankan `npm run upload-data`. |
| Scraper SINTA berhenti di awal | `SINTA_USERNAME`/`SINTA_PASSWORD` kosong atau salah di `.env`. |
| Dosen yang dipindah/dihapus masih muncul | Jalankan `npm run upload-data -- --prune` (PANDUAN_DATA bagian E). |
| Prodi baru tidak muncul di pilihan Cakupan | Slug belum ada di `PRODI` (`src/data/prodi/index.js`) atau `sinta_data.json` belum di-upload. |

---

## Struktur penting

```
src/
  main.js                 cek login → muat data dari Supabase → mount app
  LoginPage.vue           halaman login
  lib/supabase.js         client Supabase
  data/prodi/index.js     daftar prodi & jurusan + loadData() (mengisi prodiRegistry dari Supabase)
  data/prodi/<slug>/      JSON lokal hasil script (tidak di-commit)
  data/lecturers.js       penggabung data per dosen (profil dosen)
  composables/useFilters.js  filter global cakupan & periode (URL)
  utils/exportExcel.js, utils/lkps.js  ekspor Excel & rekap LKPS
scripts/                  scraper & pengolah data (Python) + upload_to_supabase.mjs
scripts/arsip/            script sekali pakai (laporan, RAB), tidak dipakai dashboard
supabase/schema.sql       tabel & aturan keamanan database
```

## Dokumentasi

| Dokumen | Isi |
|---|---|
| [docs/PANDUAN_DATA.md](docs/PANDUAN_DATA.md) | Resep operasional data |
| [docs/ARSITEKTUR.md](docs/ARSITEKTUR.md) | Cara kerja kode, aturan hitung, konvensi UI, cara menambah fitur |
| [docs/SCRAPER_SINTA.md](docs/SCRAPER_SINTA.md) | Detail scraper SINTA & struktur `sinta_data.json` |
| [docs/fitur/](docs/fitur/) | Penjelasan fitur: Cari Pakar, Roadmap Riset, Pendanaan |
| [CLAUDE.md](CLAUDE.md) | Ringkasan aturan untuk pengembang / asisten AI |

## Lisensi
MIT
