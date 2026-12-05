# SITRIA — catatan untuk pengembang & asisten AI

Dashboard tridarma dosen FSTI ITK (Vue 3 + Vite + Tailwind, data di Supabase, hosting GitHub Pages).
Pengguna: dosen, pimpinan, kaprodi/tim akreditasi, gugus mutu. **Bukan untuk mahasiswa.**

Baca dulu:
- `docs/ARSITEKTUR.md`: cara kerja kode (data layer, filter global, ekspor, peta halaman, konvensi UI)
- `docs/PANDUAN_DATA.md`: update data, tambah prodi/dosen, pindah homebase, hapus data

## Perintah

```bash
npm run dev                         # localhost:5173 (butuh .env VITE_SUPABASE_*; login)
npm run build
npm run upload-data                 # JSON lokal → Supabase (tambah --prune untuk sinkron penghapusan)
npm run lint:ui                     # cek konvensi UI mobile (juga jalan di deploy)
source .venv/bin/activate && python scripts/<script>.py [slug]
```

## Aturan penting

- `src/data/prodi/**/*.json` dan `src/data/shared/*.json` **tidak di-commit** (data hanya di laptop + Supabase).
  Jangan menambahkannya ke git, jangan meng-import JSON langsung di komponen.
- Data diakses lewat `prodiRegistry` / `prodiList` / `sharedData` (`src/data/prodi/index.js`)
  atau `getLecturer()` (`src/data/lecturers.js`), setelah `loadData()`.
- Filter prodi & tahun **hanya** lewat `useFilters()` (`src/composables/useFilters.js`), bukan state lokal.
- Prodi dicocokkan lewat **nama**; judul unik = `judul|tahun`; item tanpa tahun hanya di "Semua tahun".
- `SUPABASE_SERVICE_ROLE_KEY` hanya untuk script upload; jangan diberi prefix `VITE_`.
- Halaman data dibuat tenang (tanpa animasi berlebihan); hormati `prefers-reduced-motion`;
  teks kecil minimal `text-slate-500`; tombol ikon wajib `aria-label`.
- Pemilik repo commit & push sendiri; jangan commit tanpa diminta.
