# SITRIA — Sistem Informasi Tridarma Akademik FSTI ITK

Dashboard kinerja tridarma dosen FSTI ITK (penelitian, pengabdian, pengajaran, pendanaan,
kepakaran) untuk kebutuhan akreditasi, AMI, dan IKU. Data diambil dari SINTA, PDDIKTI, dan
Repository ITK.

- Situs: https://myst-tech.com/sitria/ (wajib login)
- Frontend: Vue 3 + Vite + Tailwind, di-hosting di GitHub Pages
- Data: Supabase (Postgres, free plan), hanya bisa dibaca user yang sudah login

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

> **Apa yang berubah dibanding sebelumnya?** Dulu setelah scraping kamu harus `npm run build`
> lalu commit dan push, karena JSON ikut di-bundle ke situs (dan bisa dibaca publik). Sekarang
> langkah terakhir diganti dengan `npm run upload-data`. Cara scraping-nya sendiri tidak berubah.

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

## Memperbarui data (rutin)

Aktifkan dulu virtualenv: `source .venv/bin/activate`. `<slug>` adalah nama folder prodi,
misalnya `sistem-informasi`. Tanpa `<slug>`, script memproses semua prodi.

### 1. SINTA: publikasi, penelitian, pengabdian, HKI, dana hibah

Ini sumber utama hampir semua menu.

```bash
python scripts/sinta_scraper.py <slug>           # → sinta_data.json  (±3–5 menit per dosen)
python scripts/patch_photos.py                   # (opsional) foto profil dosen
```

### 2. Olah hasil SINTA menjadi data analisis

```bash
python scripts/build_expertise_data.py <slug>    # → expertise_data.json   (menu SDM & Pakar)
python scripts/build_roadmap_mapping.py <slug>   # → roadmap_mapping*.json, abdimas_mapping.json (Pemetaan Roadmap / AMI)
python scripts/build_clusters.py                 # → clusters_data.json    (Kolaborasi Riset, semua prodi)
python scripts/build_roadmap.py                  # → shared/roadmap_data.json (Roadmap Riset, lintas prodi)
```

> `build_clusters.py` dan `build_roadmap.py` berisi definisi klaster/topik yang **ditulis
> manual** (hasil kurasi AI). Kalau ada judul riset baru yang belum masuk klaster mana pun,
> definisinya di dalam script perlu diperbarui. Minta bantuan Claude Code untuk itu.

### 3. Repository ITK: bimbingan tugas akhir

```bash
python scripts/repository_itk_scraper.py         # → supervision_data.json (menu Pengajaran)
```

> Saat ini script ini baru memproses prodi **Sistem Informasi** (di-hardcode di `main()`).
> Tambah `--aggregate-only` untuk menghitung ulang dari cache tanpa scraping ulang.

### 4. PDDIKTI: homebase & riwayat mengajar (semi-manual)

API PDDIKTI memakai reCAPTCHA, jadi datanya direkam saat kamu sendiri browsing:

```bash
python scripts/pddikti_capture.py   # Chrome terbuka → buka profil dosen di PDDIKTI satu per satu → tutup jika selesai
python scripts/pddikti_import.py    # → pddikti_data.json + laporan docs/HOMEBASE_PDDIKTI.md
```

### 5. Kirim ke Supabase ✅

```bash
npm run upload-data
```

Script ini mengirim **semua** JSON di `src/data/prodi/*/` dan `src/data/shared/` (upsert,
jadi aman dijalankan berulang). Pastikan hasilnya `Selesai: N berhasil, 0 gagal`, lalu
refresh situs.

### Ringkasan: script → file → menu

| Script | File hasil | Menu di dashboard |
|---|---|---|
| `sinta_scraper.py` | `sinta_data.json` | Ringkasan, Penelitian, Pengabdian, Pendanaan, DTPS |
| `build_expertise_data.py` | `expertise_data.json` | SDM & Pakar |
| `build_clusters.py` | `clusters_data.json` | Penelitian → Kolaborasi Riset |
| `build_roadmap.py` | `shared/roadmap_data.json` | Penelitian → Roadmap Riset |
| `build_roadmap_mapping.py` | `roadmap_mapping.json`, `roadmap_mapping_itk.json`, `abdimas_mapping.json` | Penelitian / Pengabdian → Pemetaan Roadmap |
| `repository_itk_scraper.py` | `supervision_data.json` | Pengajaran → Bimbingan |
| `pddikti_import.py` | `pddikti_data.json` | Pengajaran |

---

## Menambah prodi atau dosen

1. Buat atau ubah `src/data/prodi/<slug>/lecturers.json` (minimal `name` dan `sintaId` per dosen).
   Cara cepat: `python scripts/build_lecturers_from_fsti.py --write` mengambil daftar dosen
   dari web FSTI dan mencocokkan SINTA ID secara otomatis.
2. Jalankan langkah 1, 2, dan 5 di atas.
3. Status prodi di dashboard dihitung otomatis:
   - hanya `lecturers.json` → "Menunggu sinkron SINTA"
   - sudah ada `sinta_data.json` → tampil di semua menu
4. Slug baru yang belum ada di daftar `PRODI` di `src/data/prodi/index.js` perlu ditambahkan
   di sana (lalu commit + push, karena ini perubahan kode).

Panduan detail: [docs/PANDUAN_TAMBAH_DATA_PRODI.md](docs/PANDUAN_TAMBAH_DATA_PRODI.md)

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

---

## Struktur penting

```
src/
  main.js                 cek login → muat data dari Supabase → mount app
  LoginPage.vue           halaman login
  lib/supabase.js         client Supabase
  data/prodi/index.js     daftar prodi + loadData() (mengisi prodiRegistry dari Supabase)
  data/prodi/<slug>/      JSON lokal hasil script (tidak di-commit)
scripts/                  scraper & pengolah data (Python) + upload_to_supabase.mjs
supabase/schema.sql       tabel & aturan keamanan database
docs/                     panduan tambahan
```

Dokumen penjelasan fitur: [EXPERTISE_FINDER.md](EXPERTISE_FINDER.md),
[RESEARCH_CLUSTERING.md](RESEARCH_CLUSTERING.md), [RESEARCH_ROADMAP.md](RESEARCH_ROADMAP.md),
[SINTA_DATA_FLOW.md](SINTA_DATA_FLOW.md), [docs/FUNDING_DASHBOARD.md](docs/FUNDING_DASHBOARD.md).

## Lisensi
MIT
