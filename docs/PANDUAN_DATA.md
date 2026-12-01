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
python scripts/build_roadmap.py                  # roadmap topik lintas prodi
python scripts/repository_itk_scraper.py         # bimbingan TA (lama; --aggregate-only bila cache sudah ada)
npm run upload-data
```

PDDikti (homebase, mengajar) semi-manual, lihat bagian F.

---

## B. Menambah prodi baru

Contoh: prodi `statistika` (sudah ada di daftar `PRODI`, tinggal diisi data).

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

**Cara otomatis dari PDDikti** (bila homebase resmi di PDDikti sudah benar)
```bash
python scripts/pddikti_import.py                    # lihat laporan docs/HOMEBASE_PDDIKTI.md dulu
python scripts/pddikti_import.py --apply-homebase   # pindahkan dosen sesuai homebase PDDikti
# lalu jalankan langkah 2 cara manual di atas untuk prodi yang berubah
```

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
| `build_roadmap_mapping.py` | `roadmap_mapping.json`, `roadmap_mapping_itk.json`, `abdimas_mapping.json` | Penelitian/Pengabdian → Pemetaan Roadmap |
| `build_roadmap.py` | `shared/roadmap_data.json` | Penelitian → Roadmap & Topik |
| `repository_itk_scraper.py` | `supervision_data.json` | Pengajaran → Bimbingan, profil dosen |
| `pddikti_import.py` | `pddikti_data.json` | Pengajaran, identitas di profil dosen |
| `build_lecturers_from_fsti.py` | `lecturers.json` (+ `docs/DATA_DOSEN_JTEIB.md`) | daftar dosen awal |
| `build_ami_excel.py` | Excel pemetaan roadmap (root) | dokumen AMI, di luar dashboard |
| `build_clusters.py` | `clusters_data.json` | **tidak ditampilkan** (tab Kolaborasi sudah dihapus); opsional |

Urutan wajib: `sinta_scraper.py` dulu, baru script olah data.
