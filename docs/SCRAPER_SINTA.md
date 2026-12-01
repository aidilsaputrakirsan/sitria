# Scraper SINTA (`scripts/sinta_scraper.py`)

Sumber utama hampir semua menu SITRIA: publikasi, penelitian, pengabdian, HKI, buku, dan dana hibah.

## Input → output

```
src/data/prodi/<slug>/lecturers.json   (daftar dosen + sintaId)
        │  python scripts/sinta_scraper.py <slug>
        ▼
src/data/prodi/<slug>/sinta_data.json  (satu entri per dosen, field `prodi` = nama prodi folder ini)
```

Tanpa `<slug>` semua prodi yang punya `lecturers.json` diproses. File lama ditimpa.

## Login wajib

Profil SINTA publik, tetapi tanpa login hanya 10 item pertama per kategori yang tampil.
Scraper login memakai `SINTA_USERNAME` dan `SINTA_PASSWORD` di `.env`; bila kosong/salah, scraper berhenti.

## Yang diambil per dosen

| Bagian | Field di `sinta_data.json` | Catatan |
|---|---|---|
| Statistik | `stats` (artikel, sitasi, h-index Scopus/GS/WoS) | kumulatif |
| Scopus | `documents.scopus` (`q1`–`q4`, `noq`, `scopusList[{title,q,year}]`) | |
| SINTA/Garuda | `documents.sinta` (`s1`–`s6`, `sintaList[{title,rank,year}]`) | `total` bisa > panjang `sintaList` |
| Google Scholar, RAMA | `documents.googlescholar`, `documents.rama` | tanpa tahun |
| Penelitian | `research[{title, year, leader, members, grantType, grantCategory, source, fundingAmount}]` | |
| Pengabdian | `services[...]` (struktur sama) | |
| Buku | `books[{title, year}]` | |
| HKI | `ipr` (`hakCipta`, `paten`, `other`, `list[{title,category}]`) | **tanpa tahun** |
| Ringkasan dana | `fundingSummary` | |

`source` berisi `INTERNAL SOURCE`, `BIMA SOURCE`, atau `SIMLITABMAS SOURCE`; ekspor LKPS
memetakannya ke Perguruan Tinggi/Mandiri atau Lembaga Dalam Negeri (`src/utils/lkps.js`).

## Pembersihan nama ketua

SINTA kadang menempelkan nama skema ke nama ketua (`"Dwi Nur Amalia PENILAIAN INTERNAL ( RKS )"`).
`clean_leader()` di scraper membuangnya. Frontend juga membersihkan data lama saat dimuat
(`cleanSintaData()` di `src/data/prodi/index.js`), jadi keduanya harus memakai pola yang sama.

## Etika & batas

- Jeda 2 detik antar request, timeout 30 detik.
- ±3–5 menit per dosen. Jalankan per prodi bila hanya satu prodi yang berubah.
- Setelah selesai, lanjutkan langkah olah data dan `npm run upload-data` (lihat `docs/PANDUAN_DATA.md`).
