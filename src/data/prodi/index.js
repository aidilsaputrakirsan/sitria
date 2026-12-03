// Registry prodi & jurusan FSTI.
//
// Data diambil dari Supabase (tabel `datasets`) lewat loadData(), yang dipanggil
// di main.js setelah user login dan SEBELUM aplikasi di-mount. Karena itu
// prodiRegistry / prodiList / sharedData bisa langsung dipakai komponen seperti dulu.
//
// Menambah data prodi: taruh JSON di src/data/prodi/<slug>/ (folder ini tidak di-commit),
// lalu jalankan `npm run upload-data`.

import { supabase } from '../../lib/supabase.js'
import { normName, displayName } from '../../utils/names.js'

// nama file / key di database -> kunci di registry (dipakai komponen)
const FILE_KEYS = {
  lecturers: 'config',
  sinta_data: 'sintaData',
  expertise_data: 'expertiseData',
  pddikti_data: 'pddiktiData',
  pddikti_homebase: 'pddiktiHomebase',
  supervision_data: 'supervisionData',
  roadmap_mapping: 'roadmapMapping',
  roadmap_mapping_itk: 'roadmapMappingItk',
  abdimas_mapping: 'abdimasMapping',
  abdimas_mapping_itk: 'abdimasMappingItk',
  publications: 'publications', // SINTA + OpenAlex, dari scripts/openalex_sync.py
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
// Data lintas prodi (prodi '_shared' di Supabase):
//   research_insight : Peta & Arah Riset (AI)
//   roadmap_fsti     : isi dokumen Roadmap FSTI 2025–2029 (pilar & peran prodi, tahapan, grup riset, target KPI)
export const sharedData = {}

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
// Varian lain: "Nama PENELITIAN", "Nama INSTITUSI", "Nama MANDIRI ( PMK )". Nama ditulis huruf
// campuran sedangkan sisa skema KAPITAL, jadi nama dipotong mulai kata KAPITAL pertama
// (sama dengan clean_leader() di scripts/build_roadmap_mapping.py). Nama yang seluruhnya KAPITAL dibiarkan.
const LEADER_NOISE = /\s+(PENILAIAN\s+)?(INTERNAL|EKSTERNAL|EXTERNAL|BIMA|SIMLITABMAS)\b.*$/
function cleanLeader(name) {
  const n = name.replace(LEADER_NOISE, '').trim()
  const words = n.split(/\s+/)
  const caps = words.map(w => { const c = w.replace(/[^A-Za-z]/g, ''); return c.length >= 3 && c === c.toUpperCase() })
  for (let i = 1; i < words.length; i++) {
    if (caps[i] && !caps.slice(0, i).some(Boolean)) return words.slice(0, i).join(' ')
  }
  return n
}
function cleanSintaData(sinta) {
  for (const l of sinta?.lecturers || []) {
    for (const item of [...(l.research || []), ...(l.services || [])]) {
      if (item.leader) item.leader = cleanLeader(item.leader)
    }
  }
  return sinta
}

// HKI digabung dari dua sumber (judul yang sama dihitung sekali):
//   - SINTA (`ipr.list`): kadang tanpa tahun; dulu terpotong 10 item per dosen
//   - PDDikti (`pddikti_data.paten`): ada tahun & jenis (hak cipta / paten)
// Hasilnya tetap di `sintaData.lecturers[].ipr`, jadi semua menu ikut memakai data gabungan.
const normTitle = t => (t || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
const hkiCategory = jenis => (/paten|patent/i.test(jenis || '') ? 'paten' : /cipta/i.test(jenis || '') ? 'hakCipta' : 'other')

const normPerson = n => (n || '').toLowerCase().replace(/,.*$/, '').replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim()

function mergeHki() {
  // Dosen PDDikti dicari lewat pddiktiId (lecturers.json), cadangannya nama (pddikti_import menulis nama versi SITRIA)
  const pddiktiById = new Map()
  const pddiktiByName = new Map()
  for (const reg of Object.values(prodiRegistry)) {
    for (const p of reg?.pddiktiData?.lecturers || []) {
      if (p.pddiktiId) pddiktiById.set(p.pddiktiId, p)
      pddiktiByName.set(normPerson(p.name), p)
    }
  }
  for (const reg of Object.values(prodiRegistry)) {
    const sinta = reg?.sintaData?.lecturers
    if (!sinta) continue
    const cfgBySinta = new Map((reg.config?.lecturers || []).map(c => [String(c.sintaId), c]))
    for (const l of sinta) {
      const ipr = l.ipr || (l.ipr = { list: [] })
      const merged = new Map()
      for (const h of ipr.list || []) {
        merged.set(normTitle(h.title), { title: h.title, category: h.category, year: h.year ? String(h.year) : null, sources: ['SINTA'] })
      }
      const pd = pddiktiById.get(cfgBySinta.get(String(l.sintaId))?.pddiktiId) || pddiktiByName.get(normPerson(l.name))
      for (const h of pd?.paten || []) {
        const key = normTitle(h.judul_kegiatan)
        if (!key) continue
        const year = h.tahun_kegiatan ? String(h.tahun_kegiatan) : null
        const cur = merged.get(key)
        if (cur) {
          cur.year ||= year
          cur.jenis = h.jenis_kegiatan
          cur.category = hkiCategory(h.jenis_kegiatan)
          cur.sources.push('PDDikti')
        } else {
          merged.set(key, { title: h.judul_kegiatan, category: hkiCategory(h.jenis_kegiatan), jenis: h.jenis_kegiatan, year, sources: ['PDDikti'] })
        }
      }
      const list = [...merged.values()].sort((a, b) => (b.year || '0').localeCompare(a.year || '0'))
      ipr.list = list
      ipr.hakCipta = list.filter(h => h.category === 'hakCipta').length
      ipr.paten = list.filter(h => h.category === 'paten').length
      ipr.other = list.filter(h => h.category === 'other').length
      ipr.total = list.length
    }
  }
}

// lecturers.json = acuan keanggotaan prodi. Data PDDikti & bimbingan yang dibuat sebelum dosen pindah
// homebase dipindahkan ke prodi yang kini mencantumkannya (tanpa perlu mengambil ulang).
function reconcileByRoster() {
  const home = new Map()
  for (const [slug, reg] of Object.entries(prodiRegistry)) {
    for (const l of reg?.config?.lecturers || []) home.set(normName(l.name), slug)
  }
  for (const key of ['pddiktiData', 'supervisionData']) {
    const moved = []
    for (const [slug, reg] of Object.entries(prodiRegistry)) {
      const d = reg?.[key]
      if (!d?.lecturers) continue
      d.lecturers = d.lecturers.filter(l => {
        const target = home.get(normName(l.name))
        if (!target || target === slug) return true   // tidak dikenal: biarkan
        moved.push([target, l, d.metadata])
        return false
      })
    }
    for (const [target, l, metadata] of moved) {
      const reg = prodiRegistry[target]
      if (!reg) continue
      reg[key] ??= { metadata: { ...metadata }, lecturers: [] }
      reg[key].lecturers.push(l)
    }
  }
}

// Semua nama dosen ditampilkan TANPA gelar dan dengan kapitalisasi seragam di seluruh menu.
// Nama lengkap bergelar dari lecturers.json tetap tersedia di `fullName` (dipakai ekspor LKPS).
function applyDisplayNames() {
  const fix = obj => { if (obj?.name) { obj.fullName ??= obj.name; obj.name = displayName(obj.name) } }
  const fixList = arr => (Array.isArray(arr) ? arr.map(displayName) : arr)
  for (const reg of Object.values(prodiRegistry)) {
    if (!reg) continue
    ;(reg.config?.lecturers || []).forEach(fix)
    for (const l of reg.sintaData?.lecturers || []) {
      fix(l)
      for (const it of [...(l.research || []), ...(l.services || [])]) {
        if (it.leader) it.leader = displayName(it.leader)
        it.members = fixList(it.members)
      }
    }
    ;(reg.pddiktiData?.lecturers || []).forEach(fix)
    ;(reg.supervisionData?.lecturers || []).forEach(fix)
    ;(reg.pddiktiHomebase?.lecturers || []).forEach(fix)
    ;(reg.expertiseData?.profiles || []).forEach(fix)
    for (const key of ['roadmapMapping', 'roadmapMappingItk', 'abdimasMapping', 'abdimasMappingItk']) {
      for (const it of reg[key]?.items || []) {
        if (it.leader) it.leader = displayName(it.leader)
        it.lecturers = fixList(it.lecturers)
        it.prodiMembers = fixList(it.prodiMembers)
        it.siMembers = fixList(it.siMembers)
      }
    }
  }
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
  reconcileByRoster()
  mergeHki()
  applyDisplayNames()
  buildProdiList()
}
