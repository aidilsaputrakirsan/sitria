# Panduan Data SITRIA

Resep langkah demi langkah untuk mengelola data. Penjelasan teknis (kenapa begini) ada di
[ARSITEKTUR.md](ARSITEKTUR.md).

## Prinsip

1. **Sumber kebenaran daftar dosen = `src/data/prodi/<slug>/lecturers.json`.**
   Prodi tempat seorang dosen tercantum = homebase-nya = prodi DTPS-nya di SITRIA.
2. Semua file lain di folder prodi **dihasilkan script**; jangan diedit tangan.
3. File JSON hanya ada di laptop (tidak di-commit). Situs membaca **Supabase**.
   Setiap selesai mengubah data: `npm run upload-data`.
4. Perubahan **kode** (mis. daftar prodi di `index.js`) → commit + push. Perubahan **data** → cukup upload.

Semua perintah Python dijalankan setelah `source .venv/bin/activate`.

---

## A. Update data rutin (mis. tiap bulan / menjelang akreditasi)

```bash
python scripts/sinta_scraper.py                  # semua prodi (atau: <slug>)
python scripts/patch_photos.py                   # opsional: foto profil
python scripts/build_expertise_data.py           # kepakaran (Cari Pakar, profil dosen)
python scripts/build_roadmap_mapping.py          # pemetaan roadmap (AMI)
python scripts/repository_itk_scraper.py         # bimbingan TA (lama; --aggregate-only bila cache sudah ada)
python scripts/openalex_sync.py                  # publikasi terpadu SINTA + OpenAlex (bagian H)
python scripts/build_research_insight.py         # Peta & Arah Riset (AI, bagian I)
npm run upload-data
```

PDDikti (homebase, mengajar) semi-manual, lihat bagian F.

---

## B. Menambah prodi baru

Contoh: prodi `statistika` (sudah ada di daftar `PRODI`, tinggal diisi data).

**Cara tercepat:** rekam halaman prodinya di PDDikti (bagian F), lalu
`python scripts/pddikti_import.py --sync-roster` membuat `lecturers.json` dari daftar homebase resmi
(SINTA ID dicocokkan otomatis). Periksa entri `needsReview`, lalu lanjut ke langkah 2.

**Cara manual:**

1. Buat `src/data/prodi/statistika/lecturers.json`:
   ```json
   {
     "name": "Statistika",
     "code": "STAT",
     "jurusan": "Sains dan Analitika Data",
     "lecturers": [
       { "name": "Nama Dosen", "sintaId": "1234567", "scholarId": "", "pddiktiId": "" }
     ]
   }
   ```
   Cara cepat: `python scripts/build_lecturers_from_fsti.py --write` mengambil daftar dosen dari web
   FSTI dan mencocokkan SINTA ID otomatis (laporan di `docs/DATA_DOSEN_JTEIB.md`). Periksa hasilnya.
   `name` di file ini **harus sama persis** dengan `name` di daftar `PRODI` (`src/data/prodi/index.js`).
2. Jalankan:
   ```bash
   python scripts/sinta_scraper.py statistika
   python scripts/build_expertise_data.py statistika
   python scripts/build_roadmap_mapping.py statistika     # opsional (AMI)
   python scripts/repository_itk_scraper.py statistika --aggregate-only   # bila cache TA sudah ada
   npm run upload-data
   ```
3. Refresh situs. Status prodi otomatis:
   - hanya `lecturers.json` → "Menunggu sinkron SINTA"
   - ada `sinta_data.json` → tampil di semua menu dan pilihan Cakupan

**Slug yang belum ada di daftar `PRODI`** (prodi benar-benar baru): tambahkan satu baris di
`src/data/prodi/index.js`, lalu commit + push. Tanpa itu datanya ter-upload tetapi tidak tampil.

---

## C. Menambah dosen ke prodi yang sudah ada

1. Tambahkan entri di `lecturers.json` prodi tersebut (minimal `name` + `sintaId`).
2. Jalankan langkah 2 bagian B untuk prodi itu, lalu `npm run upload-data`.

---

## D. Memindahkan dosen ke prodi lain (pindah homebase / DTPS)

Contoh: dosen pindah dari `informatika` ke `sistem-informasi`.

**Cara manual**
1. Pindahkan entrinya dari `informatika/lecturers.json` ke `sistem-informasi/lecturers.json`
   (salin utuh, termasuk `sintaId` dan `pddiktiId`).
2. Scrape ulang **kedua** prodi agar field `prodi` di `sinta_data.json` ikut berubah:
   ```bash
   python scripts/sinta_scraper.py informatika
   python scripts/sinta_scraper.py sistem-informasi
   python scripts/build_expertise_data.py
   python scripts/build_roadmap_mapping.py
   python scripts/repository_itk_scraper.py --aggregate-only
   npm run upload-data
   ```

**Cara otomatis dari daftar homebase PDDikti** (disarankan; homebase PDDikti = dasar DTPS di LKPS)
1. Rekam **halaman prodi** di PDDikti (bagian F, cukup buka halaman ITK lalu tiap prodi; tidak perlu tiap dosen).
2. ```bash
   python scripts/pddikti_import.py                  # baca laporan docs/HOMEBASE_PDDIKTI.md → "Cek daftar homebase"
   python scripts/pddikti_import.py --sync-roster    # samakan lecturers.json prodi yang terekam (backup otomatis
                                                     #   ke cache/pddikti/backup-<waktu>/)
   ```
   Dosen yang masuk/pindah dibawa beserta `sintaId` lamanya; dosen baru dicari SINTA ID-nya dari
   `cache/sinta_itk_authors.json` (bila tidak ketemu diberi `needsReview: true`, isi manual).
3. Data SINTA tanpa scrape ulang semua dosen:
   ```bash
   python scripts/sinta_scraper.py --reuse        # dosen pindahan memakai data lama; hanya dosen baru di-scrape
   python scripts/build_expertise_data.py
   python scripts/build_roadmap_mapping.py
   python scripts/openalex_sync.py
   python scripts/build_research_insight.py
   npm run upload-data                            # tambah -- --prune bila ada file/prodi yang dihapus
   ```
   Data PDDikti & bimbingan dosen pindahan otomatis ikut ke prodi barunya saat situs memuat data.

**Pengecualian & status manual** (ditulis di entri dosen pada `lecturers.json`, tidak hilang saat `--sync-roster`):

| Field | Kapan dipakai | Contoh |
|---|---|---|
| `keepWithoutHomebase: true` + `keepReason` | dosen tetap di prodi walau tidak ada di daftar homebase PDDikti | tugas belajar lepas jabatan |
| `statusOverride` + `statusNote` | status terbaru belum tercatat di PDDikti | `"Tugas belajar"`, "sejak November 2026" |

Dosen **tidak tetap** di daftar homebase PDDikti otomatis tidak dimasukkan (DTPS hanya dosen tetap).
Dosen berstatus tugas belajar ditandai di DTPS Akreditasi dan bisa dilepas dari hitungan simulasi.

Alternatif lama: `--apply-homebase` memindahkan dosen berdasarkan **profil per dosen** yang direkam.

Situs juga memberi tanda bila tidak sinkron: peringatan kuning di **SDM & Pakar → DTPS Akreditasi** dan
catatan "Homebase PDDikti di …" di **Kelengkapan data** profil dosen.

> Jangan biarkan satu dosen tercantum di dua `lecturers.json`. Bila terjadi, profil dosen memakai
> prodi pertama yang ditemukan dan angka prodi lain ikut menghitungnya.
>
> Dosen yang mengajar di prodi lain **tanpa** pindah homebase cukup dicentang sebagai
> "dosen lintas prodi" di menu SDM & Pakar → DTPS Akreditasi (simulasi, tidak disimpan).

---

## E. Menghapus dosen atau prodi

1. Hapus entri dari `lecturers.json` (dosen) atau hapus folder prodinya (prodi).
2. Jalankan ulang script untuk prodi terkait (bagian B langkah 2).
3. Sinkronkan **dengan penghapusan**:
   ```bash
   npm run upload-data -- --prune
   ```
   `--prune` menghapus baris di Supabase yang file lokalnya sudah tidak ada. Tanpa `--prune`,
   data lama tetap tersimpan di Supabase. Penghapusan hanya berjalan bila semua upload berhasil.

---

## F. PDDikti (homebase & riwayat mengajar)

API PDDikti memakai reCAPTCHA, jadi data direkam saat Anda browsing sendiri:
```bash
python scripts/pddikti_capture.py   # Chrome terbuka → buka profil tiap dosen di PDDikti → tutup bila selesai
python scripts/pddikti_import.py    # → pddikti_data.json + docs/HOMEBASE_PDDIKTI.md
npm run upload-data
```
Rekaman tersimpan di `cache/pddikti/` (tidak di-commit).

Dua jenis rekaman, boleh dalam satu sesi:
- **Halaman prodi** (ITK → Program Studi → buka prodi): daftar semua dosen homebase + pendidikan, status,
  ikatan kerja → `pddikti_homebase.json` + cek dosen masuk/keluar/pindah. Cepat, satu halaman per prodi.
- **Halaman detail dosen** (scroll sampai riwayat mengajar): jabatan fungsional, riwayat mengajar, HKI
  → `pddikti_data.json`. Harus satu per satu.

**Bila pencarian di Chrome yang dibuka script error** (reCAPTCHA mendeteksi browser otomatis),
pakai Chrome biasa dan file HAR:
1. Chrome biasa → `Cmd+Option+I` → tab **Network** → centang **Preserve log**.
2. Browsing PDDikti seperti biasa: cari ITK → buka prodi → buka detail tiap dosen (scroll sampai riwayat mengajar tampil).
3. Di tab Network klik ikon **Export HAR** → simpan, mis. `~/Downloads/pddikti.har`.
   Bila DevTools berhenti di `debugger`, klik **Deactivate breakpoints** di tab Sources lalu kembali ke Network.
4. `python scripts/pddikti_capture.py --har ~/Downloads/pddikti.har`, lalu `pddikti_import.py` seperti biasa.

File HAR berisi seluruh lalu lintas jaringan sesi itu (termasuk cookie); hapus setelah diimpor.

---

## G. Menambah jurusan baru

Tambahkan di `jurusanList` dan prodi-prodinya di `PRODI` (`src/data/prodi/index.js`), commit + push,
lalu isi data seperti bagian B. Filter Cakupan dan Ringkasan otomatis memuatnya.

---

## Script → file → menu

| Script | File hasil | Dipakai di |
|---|---|---|
| `sinta_scraper.py` | `sinta_data.json` | hampir semua menu, profil dosen, ekspor LKPS |
| `patch_photos.py` | (menambah `photo` di `sinta_data.json`) | foto dosen |
| `build_expertise_data.py` | `expertise_data.json` | Cari Pakar, kepakaran di profil dosen, pencarian direktori |
| `build_roadmap_mapping.py` | `roadmap_mapping.json`, `roadmap_mapping_itk.json`, `abdimas_mapping.json`, `abdimas_mapping_itk.json` | Roadmap FSTI → Pilar & Pemetaan, Grup Riset, Ringkasan |
| (manual) | `shared/roadmap_fsti.json` | isi dokumen Roadmap FSTI: semua tab Roadmap FSTI, TRIA (lihat bagian J) |
| `build_research_insight.py` | `shared/research_insight.json` (+ cache `cache/ai_insight/`) | Penelitian → Peta & Arah Riset (AI) |
| `repository_itk_scraper.py` | `supervision_data.json` | Pengajaran → Bimbingan, profil dosen |
| `pddikti_import.py` | `pddikti_data.json`, `pddikti_homebase.json` | Pengajaran, identitas di profil dosen, cek homebase di DTPS |
| `build_lecturers_from_fsti.py` | `lecturers.json` (+ `docs/DATA_DOSEN_JTEIB.md`) | daftar dosen awal |
| `build_ami_excel.py` | Excel pemetaan roadmap (root) | dokumen AMI, di luar dashboard (kini cukup lewat tombol "Unduh pemetaan" di web) |
| `openalex_sync.py` | `publications.json` (+ cache `cache/openalex_itk_works.json`) | Penelitian → Publikasi Terpadu |

Urutan wajib: `sinta_scraper.py` dulu, baru script olah data.

## H. Publikasi terpadu (SINTA + OpenAlex)

`openalex_sync.py` mengambil semua karya berafiliasi ITK dari [OpenAlex](https://openalex.org)
(API terbuka, tanpa login) lalu menggabungkannya dengan daftar karya di `sinta_data.json`.
Jalankan **setelah** `sinta_scraper.py`.

```bash
source .venv/bin/activate
python scripts/openalex_sync.py            # pakai cache OpenAlex (cepat, ±10 detik)
python scripts/openalex_sync.py --refresh  # unduh ulang karya ITK dari OpenAlex (±1 menit)
npm run upload-data
```

**Aturan agar tidak dobel**

- Karya sama bila DOI sama, atau judul ternormalisasi sama / awalan (judul Scholar terpotong "…") /
  mirip ≥ 0,92 dengan tahun selisih ≤ 1. Judul identik digabung walau tahunnya beda
  (OpenAlex kadang mencatat tahun terbit ulang); tahun yang dipakai tetap versi SINTA.
- Mojibake dari SINTA (`âOJEK GTâ`, `StudentsÃ¢â¬â¢`) dibersihkan sebelum dibandingkan.
- Halaman depan prosiding ("Peer-Review Statements", "Preface", dst.) dan volume prosiding dibuang.
- Sitasi **tidak dijumlahkan** antar-sumber; OpenAlex punya kolom sitasi sendiri.
- Di tingkat jurusan/FSTI, karya yang ditulis dosen lintas prodi dihitung sekali.

**Mencocokkan dosen ↔ penulis OpenAlex**

Karya diatribusikan ke dosen hanya bila (1) nama penulis *di karya itu* cocok ketat dengan nama dosen
dan (2) akun OpenAlex-nya punya minimal satu judul yang sama dengan SINTA dosen tersebut.
Nama saja tidak cukup: saat audit, beberapa nama yang sama ternyata orang lain.

Dosen tanpa bukti judul (biasanya profil SINTA masih kosong) dicetak di akhir output sebagai
"Belum dihubungkan" beserta kandidat akunnya. Cek di `https://openalex.org/authors/<id>`;
bila benar, tambahkan ke `src/data/shared/openalex_overrides.json`:

```json
{
  "6958655": { "include": ["A5058979382"] },
  "6760340": { "exclude": ["A5000000000"] }
}
```

`include` = paksa akun ini milik dosen, `exclude` = jangan pernah pakai akun ini untuk dosen tersebut.

## I. Peta & Arah Riset (AI, OpenRouter)

> Bisa juga dijalankan **dari web** oleh admin: Penelitian → Peta & Arah Riset → "Analisis ulang dengan TRIA"
> (setelah Edge Function di-deploy, lihat `docs/fitur/asisten-ai.md`). Data SINTA/OpenAlex tetap di-update dari laptop.

Menggantikan "Roadmap & Topik" lama (topik & narasi yang ditulis manual di `build_roadmap.py`).
Detail fitur: `docs/fitur/arah-riset-ai.md`.

Isi `.env` (JANGAN diberi prefix `VITE_`, key tidak boleh sampai ke frontend):

```
OPENROUTER_API_KEY=sk-or-...
# opsional
OPENROUTER_MODEL=deepseek/deepseek-v4.1-flash-1017
```

```bash
source .venv/bin/activate
python scripts/build_research_insight.py               # tema tersimpan dipakai ulang; hanya judul baru diklasifikasi
python scripts/build_research_insight.py --retaxonomy  # susun ulang tema (mis. awal tahun / roadmap berubah)
OPENROUTER_FAKE=true python scripts/build_research_insight.py   # uji alur tanpa API & biaya
npm run upload-data
```

Jalankan setelah `sinta_scraper.py` dan `openalex_sync.py`. Biaya satu run penuh ±$0,01–0,05;
rekap pemakaian token tercatat di `cache/ai_usage.jsonl`.

**Data usang di Supabase.** `roadmap_data` (shared) dan `clusters_data` (per prodi) tidak dipakai lagi.
Hapus file lokalnya (`src/data/shared/roadmap_data.json`, `src/data/prodi/*/clusters_data.json`)
lalu jalankan `npm run upload-data -- --prune`.

## J. Dokumen Roadmap FSTI (`shared/roadmap_fsti.json`)

Isi dokumen roadmap (versi draft selaras Renstra) disimpan sebagai data, **bukan di kode**, karena repo publik
dan dokumennya masih draft. File ini tidak di-commit; hanya di laptop + Supabase (`_shared/roadmap_fsti`).

Kapan diubah: dokumen roadmap direvisi (pilar, peran prodi, grup riset, tahapan) atau target Tabel 5 berubah.

1. Edit `src/data/shared/roadmap_fsti.json`:
   - `metadata` (judul, status dokumen, `validFrom`/`validTo`)
   - `pillars.P1..P4` → `name`, `focus`, `flagship`, `roles` (kunci = **nama prodi** persis seperti di registry)
   - `researchStages` / `serviceStages` (per tahun), `groups` (GR1..), `kpiTargets` (angka per tahun)
2. Bila kode/nama pilar atau kata kunci berubah, sesuaikan juga `scripts/roadmap_refs.py`, lalu:
   ```bash
   source .venv/bin/activate && python scripts/build_roadmap_mapping.py
   ```
3. `npm run upload-data`

Kode pilar (P1–P4) dipakai juga oleh Peta & Arah Riset (AI); selama kodenya tetap, analisis AI tidak perlu diulang.
Detail fitur: `docs/fitur/roadmap-fsti.md`.

---

## K. Data publik untuk website FSTI

Website FSTI (fsti.itk.ac.id) membaca daftar penelitian & pengabdian dari tabel `public_tridarma`.

1. Sekali saja: jalankan isi `supabase/schema_public.sql` di Supabase → SQL Editor.
2. Selanjutnya otomatis: `npm run upload-data` ikut memperbarui tabel ini.

Untuk memeriksa isinya tanpa mengunggah: `npm run public-data`, lalu buka `cache/public_tridarma.json`.
File yang sama dipakai bila server FSTI tidak bisa menghubungi Supabase.

Yang dipublikasikan hanya judul, ketua, prodi, dan tahun. `ketua_fsti = false` berarti ketuanya dari luar
FSTI dan dosen FSTI menjadi anggota. Bila dosen FSTI terbaca sebagai "luar" karena namanya disingkat di
SINTA, tambahkan di `ALIAS` pada `scripts/public_tridarma.mjs`.
