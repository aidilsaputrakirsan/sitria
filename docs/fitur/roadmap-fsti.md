# Fitur Roadmap FSTI 2025–2029

Menu **Roadmap FSTI** (`/roadmap`) menjawab empat pertanyaan pimpinan, kaprodi, dan gugus mutu:

| Tab | Pertanyaan | Komponen |
|---|---|---|
| Capaian Target | Sejauh mana target luaran Tabel 5 tercapai per tahun? | `components/roadmap/RoadmapCapaian.vue` |
| Pilar & Pemetaan | Judul penelitian/PkM mana yang selaras dengan pilar, dan apa peran prodi? (bukti AMI) | `RoadmapPemetaan.vue` |
| Grup Riset | Seberapa aktif kolaborasi lintas prodi di tiap grup riset (Tabel 4)? | `RoadmapGrupRiset.vue` |
| Tahapan | Tahun ini berada di tahap apa, dan indikatornya bagaimana? | `RoadmapTahapan.vue` |

Pemetaan yang dulu ada di Penelitian dan Pengabdian kini dipindah ke sini. Tautan lama tetap dialihkan.
Ringkasan roadmap juga muncul di **Ringkasan** (kartu Roadmap FSTI) dan dipakai **TRIA** sebagai konteks.

## Sumber data

- `sharedData.roadmap_fsti`: isi dokumen (pilar & peran prodi, tahapan, grup riset, target KPI).
  Diedit manual, tidak di-commit. Cara update ada di `docs/PANDUAN_DATA.md` bagian J.
- `roadmapMapping`, `abdimasMapping` (+ versi `Itk`) per prodi, hasil `scripts/build_roadmap_mapping.py`.
- `sintaData`, `pddiktiData` (HKI bertahun), `publications` untuk realisasi luaran.

Tanpa `roadmap_fsti`, halaman tetap menampilkan tab Pilar & Pemetaan saja, disertai peringatan.

## Pemetaan judul ke pilar (`build_roadmap_mapping.py`)

- Kata kunci berbobot 1–3 ada di `scripts/roadmap_refs.py` (`FSTI_RULES`, `FSTI_ABDIMAS_RULES`, plus aturan ITK).
  Kata kunci diturunkan dari fokus pilar, peran prodi (Bab 4), dan fokus grup riset (Bab 6).
- Pilar utama = skor tertinggi; pilar pendukung = skor ≥ 2.
- Kata kunci ≤ 5 huruf harus diawali batas kata (mencegah `SPBE` cocok di `RASPBERRY`, `SISWA` di `MAHASISWA`).
- Judul unik = `judul|tahun`; anggota dicatat lewat `memberIds` (SINTA ID) dan `prodiMembers`.
- `leaderIsInternal` membandingkan nama ketua yang dinormalisasi (tanpa gelar) dengan roster + SINTA.

Pemetaan berbasis kata kunci adalah **perkiraan keselarasan**, bukan penilaian substansi.
Judul sebelum 2025 ditandai sebagai pemetaan retrospektif.

## Capaian target (`src/lib/roadmap.js`)

`classifyWork()` mengelompokkan luaran ke indikator Tabel 5:

1. Bukan Scopus dan venue berupa prosiding/seminar nasional: prosiding nasional (atau PkM prosiding nasional).
2. Tipe `conference-paper` atau venue prosiding internasional: prosiding internasional.
3. Terindeks Scopus: jurnal internasional.
4. SINTA S1–S6: jurnal nasional (atau PkM jurnal nasional).
5. Luaran PkM dikenali dari pola venue/judul (pengabdian, abdimas, community service).
6. HKI dari gabungan SINTA + PDDikti (bertahun); buku dari SINTA.

Target berlaku di **tingkat fakultas**. Pada cakupan satu prodi, yang ditampilkan adalah realisasi prodi
dan porsinya terhadap seluruh FSTI. Setiap angka bisa diklik untuk membuka daftar buktinya, dan tabel
bisa diunduh ke Excel (sheet ringkasan + rincian).

Aturan klasifikasi ini juga perkiraan. Bila gugus mutu memakai definisi lain (mis. prosiding nasional terindeks),
cukup ubah `KPI_RULES`/`classifyWork()` di `src/lib/roadmap.js`.

## Grup riset

Keanggotaan grup diambil dari Tabel 4 (prodi inti & kolaborator). Kolaborasi dihitung dari judul yang
anggotanya berasal dari ≥ 2 prodi dalam grup, dan ditampilkan bersama pasangan prodi yang paling sering bekerja sama.

## Tahapan

Kolom tahun diberi status Selesai/Berjalan/Mendatang berdasarkan `TS`. Indikator tahap (`collab`,
`externalFunding`, `q1q2`, `hki`) ditautkan ke menu yang relevan (Pendanaan, Penelitian, tab Capaian).
