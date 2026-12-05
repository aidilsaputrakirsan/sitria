#!/usr/bin/env node
// Pengaman regresi UI mobile SITRIA. Menjaga konvensi di docs/ARSITEKTUR.md (Konvensi UI → Mobile).
// Jalankan: npm run lint:ui   (exit 1 bila ada pelanggaran, cocok untuk CI)
//
// Pengecualian per baris: taruh komentar `ui-lint-allow-table: <alasan>` (untuk <table>)
// atau `ui-lint-allow: <alasan>` (aturan lain) di baris itu atau maksimal 2 baris di atasnya.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

const ROOT = new URL('..', import.meta.url).pathname
const SRC = join(ROOT, 'src')

const RULES = [
  {
    id: 'raw-table',
    allow: 'ui-lint-allow-table',
    test: line => /<table\b/.test(line) && !/table-sticky-first/.test(line),
    skipFile: f => f.endsWith('ui/DataTable.vue'),
    msg: '<table> mentah: pakai <DataTable> (tabel daftar) atau kelas table-sticky-first (tabel matriks).',
  },
  {
    id: 'nested-scroll',
    allow: 'ui-lint-allow',
    // max-h dalam px tanpa prefiks breakpoint + overflow-y-auto di baris yang sama = scroll bersarang di mobile
    test: line => /(^|[\s"'`])max-h-\[\d+px\]/.test(line) && /(^|[\s"'`])overflow-y-auto/.test(line),
    msg: 'Scroll bersarang di mobile: pakai md:max-h-[…] md:overflow-y-auto, atau paginasi/"Tampilkan lagi".',
  },
  {
    id: 'viewport-height',
    allow: 'ui-lint-allow',
    test: line => /(^|[\s"'`:])h-screen\b/.test(line) && !/h-dvh/.test(line) || /\b100vh\b/.test(line),
    skipFile: f => f.endsWith('LoginPage.vue') || f.endsWith('style.css'),
    msg: 'Tinggi layar: pakai h-dvh / 100dvh (h-screen & 100vh terpotong address bar HP).',
  },
  {
    id: 'window-width',
    allow: 'ui-lint-allow',
    test: line => /window\.innerWidth|matchMedia\(\s*['"`]\(\s*(max|min)-width/.test(line),
    skipFile: f => f.endsWith('composables/useBreakpoint.js'),
    msg: 'Breakpoint di JS: pakai useBreakpoint() (isMobile / isBelowLg).',
  },
  {
    id: 'scroll-listener',
    allow: 'ui-lint-allow',
    test: line => /getElementById\(\s*['"`]snap-main-container['"`]\s*\)/.test(line),
    skipFile: f => f.endsWith('composables/useMainScroll.js') || f.includes('/vue-bits/'),
    msg: 'Status scroll halaman: pakai useMainScroll(), jangan pasang listener sendiri.',
  },
]

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, out)
    else if (/\.(vue|js|css)$/.test(name)) out.push(p)
  }
  return out
}

const problems = []
for (const file of walk(SRC)) {
  // data JSON tidak relevan; file .js hanya dicek aturan JS
  const lines = readFileSync(file, 'utf8').split('\n')
  lines.forEach((line, i) => {
    // abaikan komentar murni (dokumentasi yang menyebut pola terlarang)
    const t = line.trim()
    if (t.startsWith('//') || t.startsWith('*') || t.startsWith('/*') || t.startsWith('<!--')) return
    for (const r of RULES) {
      if (r.skipFile?.(file)) continue
      if (r.id === 'raw-table' && !file.endsWith('.vue')) continue
      if (!r.test(line)) continue
      const near = lines.slice(Math.max(0, i - 2), i + 1).join('\n')
      if (near.includes(r.allow)) continue
      problems.push({ file: relative(ROOT, file), line: i + 1, rule: r.id, msg: r.msg })
    }
  })
}

if (!problems.length) {
  console.log('✓ lint:ui — tidak ada pelanggaran konvensi UI mobile.')
  process.exit(0)
}
for (const p of problems) console.log(`${p.file}:${p.line}  [${p.rule}]  ${p.msg}`)
console.log(`\n✗ lint:ui — ${problems.length} pelanggaran. Lihat docs/ARSITEKTUR.md → Konvensi UI → Mobile.`)
process.exit(1)
