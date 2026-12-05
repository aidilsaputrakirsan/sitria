<template>
  <div class="space-y-6">
    <PageHeader
      title="Sumber Data"
      description="Dari mana setiap angka di SITRIA berasal, kapan terakhir diperbarui, dan ke mana harus memperbaiki bila ada yang keliru."
    />

    <!-- Flowchart Probis Live & Interaktif -->
    <DataFlowDiagram />

    <!-- Aturan singkat -->
    <section class="grid grid-cols-1 gap-4 md:grid-cols-2">
      <div class="rounded-2xl border border-blue-100 bg-blue-50/60 p-5">
        <p class="text-sm font-bold text-slate-800">Angka penelitian, publikasi, HKI, atau dana kurang/keliru?</p>
        <p class="mt-1 text-sm text-slate-600">Perbaiki di <strong>SINTA</strong> masing-masing dosen. Perubahan ikut masuk SITRIA pada sinkronisasi berikutnya.</p>
      </div>
      <div class="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-5">
        <p class="text-sm font-bold text-slate-800">Daftar dosen prodi, status, atau homebase keliru?</p>
        <p class="mt-1 text-sm text-slate-600">Rujukannya <strong>PDDikti</strong> (homebase = dasar DTPS di LKPS). Hubungi operator PDDikti/akademik bila datanya perlu dikoreksi.</p>
      </div>
    </section>

    <!-- Per sumber -->
    <section v-for="src in sources" :key="src.key" class="card">
      <div class="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div class="flex items-center gap-3">
          <span class="h-3 w-3 shrink-0 rounded-full" :class="src.dot" aria-hidden="true"></span>
          <div>
            <h2 class="text-base font-bold text-slate-800">{{ src.name }}</h2>
            <p class="text-sm text-slate-500">{{ src.summary }}</p>
          </div>
        </div>
        <div class="text-right">
          <a v-if="src.href" :href="src.href" target="_blank" rel="noopener" class="text-xs font-semibold text-blue-700 hover:underline">{{ src.hrefLabel }} ↗</a>
          <p v-if="src.synced" class="mt-1 text-xs text-slate-500">{{ src.synced }}</p>
        </div>
      </div>
      <div class="overflow-x-auto">
        <!-- ui-lint-allow-table: 2 kolom teks pendek, muat di mobile -->
        <table class="w-full text-sm">
          <thead>
            <tr class="border-b border-slate-200 text-left text-xs text-slate-500">
              <th scope="col" class="py-2 pr-4 font-semibold">Data</th>
              <th scope="col" class="py-2 font-semibold">Dipakai di menu</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in src.rows" :key="row.data" class="border-b border-slate-100 align-top">
              <td class="py-2.5 pr-4 text-slate-700" :class="row.derived ? 'pl-4 text-slate-600' : 'font-medium'">
                <span v-if="row.derived" class="mr-1 text-slate-400" aria-hidden="true">↳</span>{{ row.data }}
              </td>
              <td class="py-2.5 text-slate-600">{{ row.menu }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="src.note" class="mt-3 text-xs text-slate-500">{{ src.note }}</p>
    </section>
  </div>
</template>

<script setup>
import { syncLabel } from '../utils/format.js'
import PageHeader from '../components/ui/PageHeader.vue'
import DataFlowDiagram from '../components/DataFlowDiagram.vue'

const sources = [
  {
    key: 'sinta',
    name: 'SINTA (Kemdiktisaintek)',
    summary: 'Sumber utama hampir semua angka kinerja.',
    dot: 'bg-orange-400',
    href: 'https://sinta.kemdiktisaintek.go.id',
    hrefLabel: 'sinta.kemdiktisaintek.go.id',
    synced: syncLabel('SINTA', 'sintaData'),
    rows: [
      { data: 'Publikasi Scopus (Q1–Q4) dan SINTA (S1–S6)', menu: 'Ringkasan, Penelitian → Statistik & Publikasi Terpadu, profil dosen, rekap LKPS' },
      { data: 'Penelitian & pengabdian (judul, ketua, anggota, skema, dana)', menu: 'Ringkasan, Penelitian, Pengabdian, Pendanaan, DTPS Akreditasi, rekap LKPS, profil dosen' },
      { data: 'HKI dan buku', menu: 'Statistik, Penelitian & Luaran, profil dosen, rekap LKPS (luaran)' },
      { data: 'Kata kunci kepakaran (diolah dari judul)', menu: 'Cari Pakar, pencarian Direktori Dosen, kepakaran di profil', derived: true },
      { data: 'Pemetaan judul ke roadmap FSTI/ITK, kolaborasi lintas prodi', menu: 'Roadmap FSTI → Pilar & Pemetaan (bukti AMI), Grup Riset, Tahapan', derived: true },
      { data: 'Realisasi target luaran roadmap (publikasi, HKI, buku)', menu: 'Roadmap FSTI → Capaian Target, Ringkasan', derived: true },
      { data: 'Evolusi topik riset', menu: 'Penelitian → Peta & Arah Riset', derived: true },
      { data: 'Mitra kolaborasi (dari ketua/anggota)', menu: 'Profil dosen', derived: true },
    ],
  },
  {
    key: 'pddikti',
    name: 'PDDikti',
    summary: 'Menentukan siapa dosen tiap prodi, serta data pengajaran.',
    dot: 'bg-blue-400',
    href: 'https://pddikti.kemdiktisaintek.go.id',
    hrefLabel: 'pddikti.kemdiktisaintek.go.id',
    synced: syncLabel('homebase PDDikti', 'pddiktiHomebase'),
    rows: [
      { data: 'Daftar dosen homebase per prodi', menu: 'Daftar dosen tiap prodi (= DTPS), peringatan di DTPS Akreditasi, status aktif/tugas belajar, pendidikan, dan ikatan kerja di profil' },
      { data: 'Profil per dosen', menu: 'Jabatan fungsional di profil, Pengajaran (mata kuliah diampu, riwayat pendidikan), kartu Pengajaran di Ringkasan' },
      { data: 'HKI/paten per dosen', menu: 'Digabung dengan HKI SINTA untuk melengkapi tahunnya (HKI per TS di rekap LKPS)' },
    ],
    note: 'Daftar homebase sudah lengkap untuk semua prodi FSTI; profil per dosen (jabatan, riwayat mengajar) masih bertahap.',
  },
  {
    key: 'gs',
    name: 'Google Scholar (melalui SINTA)',
    summary: 'Tidak diambil langsung; SITRIA membaca data Google Scholar yang ditampilkan di SINTA.',
    dot: 'bg-sky-400',
    rows: [
      { data: 'Jumlah artikel, sitasi, dan h-index', menu: 'KPI Publikasi di Ringkasan, kolom G.Scholar di Statistik (kumulatif, tanpa tahun per item)' },
      { data: 'Daftar karya', menu: 'Penelitian → Publikasi Terpadu' },
      { data: 'Foto profil', menu: 'Foto di Direktori Dosen dan profil' },
    ],
    note: 'Tautan "Google Scholar" di profil dosen berasal dari daftar dosen web FSTI.',
  },
  {
    key: 'openalex',
    name: 'OpenAlex',
    summary: 'Indeks karya ilmiah terbuka; dipakai untuk melengkapi dan memverifikasi publikasi SINTA.',
    dot: 'bg-violet-400',
    href: 'https://openalex.org/institutions/I4210113440',
    hrefLabel: 'openalex.org · ITK',
    synced: syncLabel('OpenAlex', 'publications'),
    rows: [
      { data: 'Karya berafiliasi ITK (DOI, jurnal, open access, topik, sitasi OpenAlex)', menu: 'Penelitian → Publikasi Terpadu, publikasi di profil dosen' },
      { data: 'Penggabungan dengan daftar karya SINTA (tanpa duplikat)', menu: 'Penelitian → Publikasi Terpadu: badge sumber, "Terverifikasi ≥2 sumber"', derived: true },
      { data: 'Karya yang belum tercatat di SINTA', menu: 'Penelitian → Publikasi Terpadu → "Belum di SINTA" (bahan pengingat sinkron profil SINTA)', derived: true },
      { data: 'Negara institusi mitra', menu: 'Label "Kolaborasi internasional"', derived: true },
    ],
    note: 'Karya dianggap sama bila DOI-nya sama atau judulnya sama/sangat mirip. Sitasi OpenAlex tidak dijumlahkan dengan Scopus/Scholar. Akreditasi tetap memakai SINTA; bila karya hanya ada di OpenAlex, perbaiki profil SINTA dosen.',
  },
  {
    key: 'repo',
    name: 'Repository ITK',
    summary: 'Data bimbingan dan pengujian tugas akhir.',
    dot: 'bg-purple-400',
    href: 'https://repository.itk.ac.id',
    hrefLabel: 'repository.itk.ac.id',
    synced: syncLabel('Repository ITK', 'supervisionData'),
    rows: [
      { data: 'Pembimbing & penguji tugas akhir', menu: 'Pengajaran → Bimbingan TA, "TA sebagai Pembimbing 1" di Ringkasan, bimbingan di profil dosen' },
    ],
    note: 'Saat ini tersedia untuk Sistem Informasi dan Informatika.',
  },
  {
    key: 'manual',
    name: 'Catatan manual pengelola SITRIA',
    summary: 'Koreksi yang belum tercatat di sumber resmi.',
    dot: 'bg-slate-400',
    rows: [
      { data: 'Status tugas belajar terbaru', menu: 'Label "Tugas belajar (manual)" di profil dan DTPS Akreditasi' },
      { data: 'Pengecualian homebase (mis. tugas belajar lepas jabatan)', menu: 'Dosen tetap tercantum di prodinya walau tidak ada di daftar homebase PDDikti' },
    ],
  },
  {
    key: 'roadmap',
    name: 'Dokumen Roadmap FSTI 2025–2029',
    summary: 'Acuan arah penelitian & PkM fakultas (versi draft selaras Renstra).',
    dot: 'bg-teal-500',
    rows: [
      { data: 'Pilar strategis & peran tiap prodi (Bab 4)', menu: 'Roadmap FSTI → Pilar & Pemetaan, Peta & Arah Riset, TRIA' },
      { data: 'Tahapan penelitian & PkM 2025–2029 (Tabel 2–3)', menu: 'Roadmap FSTI → Tahapan, Ringkasan' },
      { data: 'Grup riset interdisipliner (Bab 6, Tabel 4)', menu: 'Roadmap FSTI → Grup Riset' },
      { data: 'Target luaran penelitian & PkM (Tabel 5)', menu: 'Roadmap FSTI → Capaian Target, Ringkasan, TRIA' },
    ],
  },
]
</script>
