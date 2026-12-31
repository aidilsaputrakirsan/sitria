// Menyusun daftar penelitian & pengabdian untuk PUBLIK (website FSTI) dari JSON lokal.
//
//   npm run public-data    # tulis cache/public_tridarma.json, tanpa menyentuh Supabase.
//                          # Untuk memeriksa isinya, atau impor manual ke website FSTI.
//
// Dipakai juga oleh upload_to_supabase.mjs untuk mengisi tabel `public_tridarma`.
// Hanya field di bawah yang keluar. Dana, anggota, dan skema TIDAK ikut.

import fs from 'fs'
import path from 'path'
import { createHash } from 'crypto'
import { fileURLToPath } from 'url'
import { normName, displayName, cleanLeader } from '../src/utils/names.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const prodiDir = path.join(root, 'src/data/prodi')
const JENIS = { research: 'penelitian', services: 'pengabdian' }

// Nama dosen FSTI yang disingkat di data penelitian SINTA, sehingga tidak cocok dengan lecturers.json
const ALIAS = {
  'Prasis Damai Nh': 'Prasis Damai Nursyam Hamijaya',
  'Riska K Abdullah': 'Riska Kurniyanto Abdullah',
}

const normTitle = t => t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
const readJson = file => (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null)

export function buildPublicTridarma() {
  const slugs = fs.readdirSync(prodiDir).filter(s => fs.statSync(path.join(prodiDir, s)).isDirectory()).sort()

  // lecturers.json = acuan keanggotaan prodi
  const homeProdi = new Map()
  const sources = []
  for (const slug of slugs) {
    const config = readJson(path.join(prodiDir, slug, 'lecturers.json'))
    const sinta = readJson(path.join(prodiDir, slug, 'sinta_data.json'))
    for (const l of config?.lecturers || []) homeProdi.set(normName(l.name), config.name)
    if (sinta) sources.push({ prodi: config?.name || sinta.metadata.prodi, lecturers: sinta.lecturers || [] })
  }

  // Satu judul muncul di profil ketua dan semua anggotanya, jadi digabung per judul|tahun
  const items = new Map()
  for (const { prodi, lecturers } of sources) {
    for (const lecturer of lecturers) {
      for (const [key, jenis] of Object.entries(JENIS)) {
        for (const it of lecturer[key] || []) {
          const judul = (it.title || '').replace(/\s+/g, ' ').trim()
          const tahun = Number(it.year)
          const nama = displayName(cleanLeader(it.leader || ''))
          const ketua = ALIAS[nama] || nama
          if (!judul || !ketua || !/^\d{4}$/.test(String(it.year))) continue

          const id = createHash('sha1').update(`${jenis}|${normTitle(judul)}|${tahun}`).digest('hex').slice(0, 20)
          const home = homeProdi.get(normName(ketua))
          const current = items.get(id)
          // Bila sumbernya berbeda ketua, dahulukan yang dikenali sebagai dosen FSTI
          if (current && (current.ketua_fsti || !home)) continue
          items.set(id, { id, jenis, judul, ketua, ketua_fsti: Boolean(home), prodi: home || prodi, tahun })
        }
      }
    }
  }
  return [...items.values()].sort((a, b) => b.tahun - a.tahun || a.judul.localeCompare(b.judul))
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const items = buildPublicTridarma()
  const out = path.join(root, 'cache/public_tridarma.json')
  fs.mkdirSync(path.dirname(out), { recursive: true })
  fs.writeFileSync(out, JSON.stringify(items, null, 2))
  const count = jenis => items.filter(i => i.jenis === jenis).length
  console.log(`✅ ${path.relative(root, out)}: ${count('penelitian')} penelitian, ${count('pengabdian')} pengabdian`)
}
