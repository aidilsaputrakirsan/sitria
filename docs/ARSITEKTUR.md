# Arsitektur SITRIA

Dokumen ini menjelaskan cara kerja kode. Untuk langkah operasional (update data, tambah prodi,
pindah dosen) lihat [PANDUAN_DATA.md](PANDUAN_DATA.md).

## Gambaran besar

```
SINTA / PDDikti / Repo ITK
        │  scripts/*.py  (di laptop)
        ▼
src/data/prodi/<slug>/*.json, src/data/shared/*.json   ← tidak di-commit
        │  npm run upload-data  (scripts/upload_to_supabase.mjs, secret key)
        ▼
Supabase: tabel `datasets` (prodi, key, data jsonb)    ← RLS: hanya user login yang bisa baca
        │  loadData() setelah login (publishable key)
        ▼
Vue 3 SPA di GitHub Pages (myst-tech.com/sitria/)
```

- Tidak ada server sendiri. Keamanan data sepenuhnya dari **Row Level Security** (`supabase/schema.sql`).
- `public_tridarma` (`supabase/schema_public.sql`) **terbuka untuk publik**: daftar penelitian & pengabdian
  untuk website FSTI. Isinya hanya judul, ketua, prodi, tahun; tanpa dana, anggota, dan skema. Disusun oleh
  `scripts/public_tridarma.mjs` dan ikut diperbarui setiap `npm run upload-data`.
- `heartbeat` boleh dibaca anon, dipakai GitHub Action `supabase-keepalive.yml` agar project free tidak dijeda.

## Urutan saat aplikasi dibuka (`src/main.js`)

1. Cek sesi Supabase. Tanpa sesi → mount `LoginPage.vue` saja.
2. Dengan sesi → `loadData()` mengambil **semua** baris `datasets` sekali (±3 MB).
3. Baru `App` + router di-mount. Karena itu semua komponen boleh membaca data secara sinkron.
4. Login/logout memicu `location.reload()`.

## Lapisan data

### `src/data/prodi/index.js`

| Ekspor | Isi |
|---|---|
| `jurusanList`, `PRODI` (internal) | daftar jurusan & prodi FSTI. **Prodi baru harus ditambahkan di sini.** |
| `prodiRegistry[slug]` | `{ config, sintaData, expertiseData, pddiktiData, supervisionData, roadmapMapping, ... }` |
| `prodiList` | `PRODI` + `status` (`ready`/`roster`/`empty`), `hasData`, `lecturerCount` |
| `sharedData` | data lintas prodi: `research_insight` (Peta & Arah Riset AI), `roadmap_fsti` (isi dokumen Roadmap FSTI 2025–2029: pilar & peran prodi, tahapan, grup riset, target KPI) |
| `loadData()` | mengisi semua di atas **in-place** dari Supabase |

Pemetaan nama file/kunci di Supabase → kunci registry ada di `FILE_KEYS`. Jenis data baru:
tambahkan di `FILE_KEYS`, buat script yang menulis `<key>.json`, lalu `upload-data`.

`cleanSintaData()` membersihkan nama ketua yang tercampur nama skema (`cleanLeader()` di `src/utils/names.js`, pola sama dengan
`clean_leader()` di `scripts/build_roadmap_mapping.py`): nama dipotong mulai kata KAPITAL pertama.

Urutan pengolahan setelah data diambil: `reconcileByRoster()` (data PDDikti/bimbingan dosen pindahan
ikut ke prodi barunya) → `mergeHki()` (HKI SINTA + PDDikti) → `applyDisplayNames()` → `buildProdiList()`.

**Nama dosen**: semua nama ditampilkan **tanpa gelar** lewat `displayName()` (`src/utils/names.js`),
diterapkan sekali di `applyDisplayNames()`. Nama bergelar dari `lecturers.json` disimpan di `fullName`
(dipakai kolom "Nama dengan Gelar" di ekspor LKPS). Pencocokan antar-sumber memakai `normName()`
(file yang sama, setara dengan `norm_name()` di Python). Jangan menampilkan nama mentah dari JSON.

### `src/data/lecturers.js`

Penggabung data per dosen (dipakai Direktori & Profil Dosen):

```
lecturers.json ──sintaId──▶ sinta_data, expertise_data
               ──pddiktiId─▶ pddikti_data, supervision_data   (cadangan: nama ternormalisasi)
```

- `allLecturers()`: semua dosen tersinkron, unik per SINTA ID.
- `getLecturer(sintaId)`: profil gabungan.
- `nameIndex()` / `normName()`: mencocokkan nama ketua/anggota ke dosen FSTI.

### Aturan hitung yang dipakai di semua menu

- **Prodi dicocokkan lewat nama** (`lecturer.prodi === prodi.name`), jadi `name` di
  `lecturers.json` harus sama persis dengan `PRODI`.
- **Judul unik = `judul|tahun`**: judul yang dikerjakan beberapa dosen dihitung sekali.
- Item **tanpa tahun** hanya ikut saat periode "Semua tahun".
- Data tanpa tahun per item (sitasi, artikel Google Scholar, HKI) diberi label **kumulatif**.

## Filter global (`src/composables/useFilters.js`)

Satu sumber kebenaran untuk **Cakupan** dan **Periode**, disimpan di query URL:

```
?prodi=<slug prodi | slug jurusan>   (kosong = Semua FSTI)
&periode=ts3 | ts5 | all | 2024      (default ts3 = TS-2 s.d. TS, TS = tahun berjalan)
```

| Dari `useFilters()` | Gunanya |
|---|---|
| `scope`, `periodeKey` | nilai mentah (bisa di-set, otomatis menulis URL) |
| `scopeProdi`, `prodiNames` | prodi tersinkron dalam cakupan / set namanya |
| `selectedProdi`, `selectedJurusan`, `scopeLabel` | untuk judul & label |
| `singleProdi(pred)` | untuk tampilan per-prodi (DTPS, Pemetaan, Pengajaran): prodi terpilih atau prodi pertama dalam cakupan yang memenuhi `pred` |
| `periode` (`from`, `to`, `label`, `short`), `isAllTime`, `inPeriod(year)` | filter tahun |

- Bar filter: `components/ui/GlobalFilters.vue`, dipasang sekali di `layouts/DashboardLayout.vue`.
- Kontrol yang tampil per halaman diatur lewat `meta.filters` di `src/router/index.js`
  (`['scope', 'periode']`, `['scope']`, `['periode']`).
- Router guard membawa `prodi` & `periode` saat pindah menu.
- Komponen Options API memakainya lewat `setup() { const f = useFilters(); return { ... } }`.
- **Jangan menambah pemilih prodi/tahun lokal** di halaman; pakai filter global.

## Ekspor Excel

- `src/utils/exportExcel.js`: `downloadWorkbook(filename, sheets)` + `standardInfo()` (cakupan, periode,
  tanggal data, tanggal unduh). `exceljs` dimuat dinamis saat tombol diklik.
- `src/utils/lkps.js`: workbook rekap LKPS (Tabel 3.b IAPS 4.0) + lembar bukti, dari daftar DTPS.
- `src/components/ui/ExportButton.vue`: tombol dengan status "Menyiapkan…".
- Setiap ekspor wajib memuat `standardInfo()` agar jelas data per kapan.

## Peta halaman

| Route | View | Komponen utama | Filter |
|---|---|---|---|
| `/dashboard` | `DashboardView` | KPI, kartu per darma, cakupan data | cakupan, periode |
| `/pengajaran` | `PengajaranView` | PDDikti + bimbingan | cakupan |
| `/penelitian` | `RisetKaryaView` | `SintaStatistics`, `PublicationExplorer` (SINTA + OpenAlex), `ResearchGallery` (penelitian & luaran), `ResearchInsight` (AI) | cakupan, periode |
| `/pengabdian` | `PengabdianView` | `ResearchGallery` (PkM) + tautan ke pemetaan PkM | cakupan, periode |
| `/roadmap` | `RoadmapView` | `components/roadmap/`: Capaian Target, Pilar & Pemetaan (AMI, penelitian & PkM), Grup Riset, Tahapan (lihat `docs/fitur/roadmap-fsti.md`) | cakupan, periode |
| `/dosen` | `DosenListView` | direktori | cakupan, periode |
| `/dosen/:sintaId` | `DosenProfileView` | profil, kelengkapan data, ekspor | periode |
| `/tria` | `AsistenView` | TRIA: chat AI berbasis data (Edge Function `ai`, lihat `docs/fitur/asisten-ai.md`) | cakupan, periode |
| `/sdm-pakar` | `SdmPakarView` | `DTPSAkreditasi` (+ ekspor LKPS), `ExpertiseFinder` | cakupan, periode |
| `/funding` | `FundingView` | `FundingDashboard` | cakupan, periode |

Tab aktif disimpan di `?tab=` oleh `components/ui/TabNav.vue`. Tautan lama `/penelitian?tab=pemetaan` dan
`/pengabdian?tab=pemetaan` dialihkan ke `/roadmap?tab=pemetaan` (`jenis=pkm` untuk pengabdian).

Logika roadmap (klasifikasi luaran ke indikator KPI, gabung pemetaan lintas prodi, matriks prodi × pilar,
kolaborasi grup riset) ada di `src/lib/roadmap.js` (fungsi murni, tanpa Vue). Daftar bukti dibuka di
`components/ui/SideDrawer.vue` (Esc menutup, menghormati reduced motion).

## Konvensi UI

- Komponen Vue Bits (`src/components/vue-bits/`) untuk animasi; **halaman data dibuat tenang**
  (tanpa efek klik/teks berganti). Animasi meriah hanya di halaman login.
- `prefers-reduced-motion` dihormati (aturan global di `src/style.css` + fallback di `LoginPage.vue`).
- Teks kecil di latar terang minimal `text-slate-500` (kontras WCAG AA); `slate-400` hanya untuk ikon.
- Judul halaman lewat `PageHeader` (`<h1>`), meta berisi tanggal data (`syncLabel()` di `utils/format.js`).
- Tombol ikon tanpa teks wajib `aria-label`.
- Font: Inter (isi), Plus Jakarta Sans (`font-display`, judul).

### Mobile

- Navigasi mobile: `BottomNav` (Ringkasan · Tridarma · TRIA · Dosen · Lainnya) di bagian bawah kolom konten.
  Route dengan `meta.chat: true` (TRIA) tampil layar penuh ala aplikasi chat: header khusus, tanpa
  BottomNav; aksi halaman di-teleport ke `#chat-actions`.
- `npm run lint:ui` (`scripts/lint-ui.mjs`, juga dijalankan di workflow deploy) memeriksa aturan di bawah.
  Pengecualian yang disengaja: komentar `ui-lint-allow-table: <alasan>` / `ui-lint-allow: <alasan>`.

- Satu-satunya scroller halaman adalah `#snap-main-container`. Status scroll-nya dibaca lewat
  `useMainScroll()` (`src/composables/useMainScroll.js`), jangan pasang listener scroll sendiri.
- Di mobile, topbar dan `GlobalFilters` menyusut saat scroll ke bawah dan muncul lagi saat scroll ke atas
  (`chromeHidden`). Jangan membuat bar `sticky`/`fixed` tambahan di atas konten.
- Tinggi layar pakai `h-dvh`, bukan `h-screen`/`100vh` (address bar HP).
- Hindari scroll bersarang (`max-h-[…] overflow-y-auto`) di halaman; di mobile ini menjebak sentuhan.
- Tabel data baru pakai `DataTable` (`src/components/ui/DataTable.vue`): desktop berupa tabel, mobile
  berupa daftar kartu. Tiap kolom diberi peran `mobile: 'title' | 'aside' | 'meta' | 'hidden'`.
  Contoh: `DosenListView.vue` (sederhana), `FundingDashboard.vue` (header bertingkat `#thead` + baris total
  `footer`), `ResearchGallery.vue` (baris bisa diklik, paginasi sendiri → `:mobile-page-size="0"`).
  `max-height` hanya berlaku di desktop; mobile tidak pernah memakai scroll bersarang.
- Tabel **matriks** (prodi × pilar/tahun/grup) tetap digeser ke samping: beri kelas `table-sticky-first`
  di `<table>` agar kolom pertama menempel (contoh: komponen `roadmap/`).
- Komponen grafik baru: `import '../lib/chartDefaults.js'` (tooltip ramah sentuhan, label sumbu tidak
  miring, font/legend lebih ringkas di mobile). Pakai `maintainAspectRatio: false` + tinggi wadah tetap.
- Layout dua kolom yang bertumpuk di bawah `lg` (master–detail) pakai `isBelowLg` dari `useBreakpoint()`.
- Panel rincian pakai `SideDrawer`: panel kanan di desktop, bottom sheet di mobile.
- Breakpoint di JS lewat `useBreakpoint()` (`isMobile`), bukan `window.innerWidth`.
- Target sentuh minimal ±40px; input/select/textarea otomatis 16px di mobile (aturan global di `style.css`,
  mencegah auto-zoom iOS), jadi tidak perlu diatur per komponen.
- `index.html` memakai `viewport-fit=cover`: elemen yang menempel di tepi bawah tambahkan
  `env(safe-area-inset-bottom)` (contoh: kotak tulis Tanya TRIA, footer `SideDrawer`).

## Menambah sesuatu

| Ingin… | Lakukan |
|---|---|
| Halaman baru | buat view, daftarkan route + `meta.filters`, tambahkan ke `menuItems` di `DashboardLayout.vue` |
| Jenis data baru | script Python → `<key>.json`, tambah `FILE_KEYS`, `upload-data` |
| Tabel data | `DataTable` dengan definisi `columns` (lihat Konvensi UI → Mobile) |
| Tabel yang bisa diunduh | `ExportButton` + `downloadWorkbook()` dengan `standardInfo()` |
| Prodi/jurusan baru | lihat `PANDUAN_DATA.md` bagian B & G |
