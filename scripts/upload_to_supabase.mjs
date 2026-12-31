// Upload semua JSON lokal ke tabel `datasets` di Supabase.
//
//   npm run upload-data              # tambah / perbarui (upsert)
//   npm run upload-data -- --prune   # + hapus baris di Supabase yang file lokalnya sudah tidak ada
//                                    #   (mis. setelah folder prodi dihapus / file JSON dihapus)
//
// Sumber:
//   src/data/prodi/<slug>/<key>.json  → prodi=<slug>,   key=<key>
//   src/data/shared/<key>.json        → prodi='_shared', key=<key>
//
// Setelah itu tabel `public_tridarma` ikut diperbarui. Tabel ini TERBUKA untuk publik dan dibaca
// website FSTI; kolomnya dibatasi di scripts/public_tridarma.mjs.
//
// Butuh di .env (JANGAN di-commit, JANGAN diberi prefix VITE_):
//   VITE_SUPABASE_URL=...
//   SUPABASE_SERVICE_ROLE_KEY=...   (Project Settings → API → service_role / secret key)

import 'dotenv/config'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { createClient } from '@supabase/supabase-js'
import { buildPublicTridarma } from './public_tridarma.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const url = process.env.VITE_SUPABASE_URL
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !serviceKey) {
  console.error('❌ VITE_SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY wajib ada di .env')
  process.exit(1)
}

const supabase = createClient(url, serviceKey, { auth: { persistSession: false } })

const rows = []
const prodiDir = path.join(root, 'src/data/prodi')
for (const slug of fs.readdirSync(prodiDir)) {
  const dir = path.join(prodiDir, slug)
  if (!fs.statSync(dir).isDirectory()) continue
  for (const file of fs.readdirSync(dir).filter(f => f.endsWith('.json'))) {
    rows.push({ prodi: slug, key: file.replace(/\.json$/, ''), file: path.join(dir, file) })
  }
}
const sharedDir = path.join(root, 'src/data/shared')
if (fs.existsSync(sharedDir)) {
  for (const file of fs.readdirSync(sharedDir).filter(f => f.endsWith('.json'))) {
    rows.push({ prodi: '_shared', key: file.replace(/\.json$/, ''), file: path.join(sharedDir, file) })
  }
}

let failed = 0
for (const r of rows) {
  const data = JSON.parse(fs.readFileSync(r.file, 'utf8'))
  const { error } = await supabase
    .from('datasets')
    .upsert({ prodi: r.prodi, key: r.key, data, updated_at: new Date().toISOString() })
  if (error) {
    failed++
    console.error(`❌ ${r.prodi}/${r.key}: ${error.message}`)
  } else {
    console.log(`✅ ${r.prodi}/${r.key}`)
  }
}
if (process.argv.includes('--prune') && !failed) {
  const local = new Set(rows.map(r => `${r.prodi}|${r.key}`))
  const { data: remote, error } = await supabase.from('datasets').select('prodi, key')
  if (error) {
    failed++
    console.error(`❌ prune: ${error.message}`)
  } else {
    const stale = remote.filter(r => !local.has(`${r.prodi}|${r.key}`))
    for (const r of stale) {
      const { error: delErr } = await supabase.from('datasets').delete().match({ prodi: r.prodi, key: r.key })
      if (delErr) { failed++; console.error(`❌ hapus ${r.prodi}/${r.key}: ${delErr.message}`) }
      else console.log(`🗑️  dihapus dari Supabase: ${r.prodi}/${r.key}`)
    }
    if (!stale.length) console.log('Prune: tidak ada data usang di Supabase.')
  }
}

// Data publik untuk website FSTI. Dilewati bila ada upload yang gagal, supaya keduanya tidak berbeda.
if (!failed) {
  const syncedAt = new Date().toISOString()
  const items = buildPublicTridarma().map(r => ({ ...r, synced_at: syncedAt }))
  let error = items.length ? null : { message: 'tidak ada data lokal, tabel publik dibiarkan' }
  for (let i = 0; i < items.length && !error; i += 500) {
    ;({ error } = await supabase.from('public_tridarma').upsert(items.slice(i, i + 500)))
  }
  // Baris yang tidak ikut diperbarui barusan berarti sudah tidak ada di sumber
  if (!error) ({ error } = await supabase.from('public_tridarma').delete().lt('synced_at', syncedAt))
  if (error) {
    failed++
    console.error(`❌ public_tridarma: ${error.message}`)
    console.error('   Bila tabelnya belum ada, jalankan supabase/schema_public.sql di SQL Editor.')
  } else {
    console.log(`✅ public_tridarma: ${items.length} judul (publik)`)
  }
}

console.log(`\nSelesai: ${rows.length} file diunggah, ${failed} gagal.`)
process.exit(failed ? 1 : 0)
