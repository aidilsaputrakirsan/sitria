// Registry prodi & jurusan FSTI.
//
// Data diambil dari Supabase (tabel `datasets`) lewat loadData(), yang dipanggil
// di main.js setelah user login dan SEBELUM aplikasi di-mount. Karena itu
// prodiRegistry / prodiList / sharedData bisa langsung dipakai komponen seperti dulu.
//
// Menambah data prodi: taruh JSON di src/data/prodi/<slug>/ (folder ini tidak di-commit),
// lalu jalankan `npm run upload-data`.

import { supabase } from '../../lib/supabase.js'

// nama file / key di database -> kunci di registry (dipakai komponen)
const FILE_KEYS = {
  lecturers: 'config',
  sinta_data: 'sintaData',
  expertise_data: 'expertiseData',
  clusters_data: 'clustersData',
  pddikti_data: 'pddiktiData',
  supervision_data: 'supervisionData',
  roadmap_mapping: 'roadmapMapping',
  roadmap_mapping_itk: 'roadmapMappingItk',
  abdimas_mapping: 'abdimasMapping',
  abdimas_mapping_itk: 'abdimasMappingItk',
}

export const jurusanList = [
  { slug: 'jteib', name: 'Teknik Elektro, Informatika, dan Bisnis', short: 'JTEIB' },
  { slug: 'jsad', name: 'Sains dan Analitika Data', short: 'JSAD' },
]

const PRODI = [
  // Jurusan Teknik Elektro, Informatika, dan Bisnis
  { slug: 'sistem-informasi', name: 'Sistem Informasi', code: 'SI', jurusan: 'jteib' },
  { slug: 'bisnis-digital', name: 'Bisnis Digital', code: 'BD', jurusan: 'jteib' },
  { slug: 'teknik-elektro', name: 'Teknik Elektro', code: 'TE', jurusan: 'jteib' },
  { slug: 'informatika', name: 'Informatika', code: 'IF', jurusan: 'jteib' },
  { slug: 'teknik-biomedis', name: 'Teknik Biomedis', code: 'TB', jurusan: 'jteib' },
  { slug: 'magister-manajemen-teknologi', name: 'Magister Manajemen Teknologi', code: 'MMT', jurusan: 'jteib' },
  // Jurusan Sains dan Analitika Data
  { slug: 'fisika', name: 'Fisika', code: 'FIS', jurusan: 'jsad' },
  { slug: 'matematika', name: 'Matematika', code: 'MAT', jurusan: 'jsad' },
  { slug: 'statistika', name: 'Statistika', code: 'STAT', jurusan: 'jsad' },
  { slug: 'ilmu-aktuaria', name: 'Ilmu Aktuaria', code: 'AKT', jurusan: 'jsad' },
]

export const prodiCount = PRODI.length

// Diisi oleh loadData(). Objek/array-nya tetap sama (diisi in-place),
// jadi import di komponen tetap valid.
export const prodiRegistry = Object.fromEntries(
  PRODI.map(p => [p.slug, Object.fromEntries(Object.values(FILE_KEYS).map(k => [k, null]))])
)
export const prodiList = []
export const sharedData = {} // mis. sharedData.roadmap_data

/**
 * status:
 *  - 'ready'  : data SINTA sudah disinkron (tampil di semua dashboard)
 *  - 'roster' : daftar dosen + SINTA ID sudah ada, menunggu sinkron SINTA
 *  - 'empty'  : belum ada data
 */
function buildProdiList() {
  prodiList.length = 0
  for (const p of PRODI) {
    const r = prodiRegistry[p.slug]
    const status = r.sintaData ? 'ready' : r.config ? 'roster' : 'empty'
    const jurusan = jurusanList.find(j => j.slug === p.jurusan)
    prodiList.push({
      ...p,
      jurusanSlug: p.jurusan,
      jurusan: jurusan.name,
      status,
      hasData: status === 'ready',
      lecturerCount: r.config?.lecturers?.length || 0,
    })
  }
}

// Scraper SINTA kadang menempelkan nama skema ke nama ketua, mis.
// "Dwi Nur Amalia PENILAIAN INTERNAL ( RKS )". Dibersihkan agar pencocokan DTPS benar.
const LEADER_NOISE = /\s+(PENILAIAN\s+)?(INTERNAL|EKSTERNAL|EXTERNAL|BIMA|SIMLITABMAS)\b.*$/
function cleanSintaData(sinta) {
  for (const l of sinta?.lecturers || []) {
    for (const item of [...(l.research || []), ...(l.services || [])]) {
      if (item.leader) item.leader = item.leader.replace(LEADER_NOISE, '').trim()
    }
  }
  return sinta
}

export async function loadData() {
  const { data, error } = await supabase.from('datasets').select('prodi, key, data')
  if (error) throw error

  for (const row of data) {
    if (row.prodi === '_shared') {
      sharedData[row.key] = row.data
      continue
    }
    const key = FILE_KEYS[row.key]
    if (!key) continue
    prodiRegistry[row.prodi] ??= {}
    prodiRegistry[row.prodi][key] = key === 'sintaData' ? cleanSintaData(row.data) : row.data
  }
  buildProdiList()
}
