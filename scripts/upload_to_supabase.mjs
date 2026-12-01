// Upload semua JSON lokal ke tabel `datasets` di Supabase.
//
//   npm run upload-data
//
// Sumber:
//   src/data/prodi/<slug>/<key>.json  → prodi=<slug>,   key=<key>
//   src/data/shared/<key>.json        → prodi='_shared', key=<key>
//
// Butuh di .env (JANGAN di-commit, JANGAN diberi prefix VITE_):
//   VITE_SUPABASE_URL=...
//   SUPABASE_SERVICE_ROLE_KEY=...   (Project Settings → API → service_role / secret key)

import 'dotenv/config'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { createClient } from '@supabase/supabase-js'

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
console.log(`\nSelesai: ${rows.length - failed} berhasil, ${failed} gagal.`)
process.exit(failed ? 1 : 0)
