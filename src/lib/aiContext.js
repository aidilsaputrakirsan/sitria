// Menyusun konteks data SITRIA untuk TRIA (asisten AI SITRIA), mengikuti filter cakupan & periode.
// Semua angka dihitung di sini (kode), AI hanya membaca & menjelaskan.

import { prodiRegistry, prodiList, sharedData } from '../data/prodi/index.js'
import { formatCurrencyShort } from '../utils/format.js'
import { collectOutputs, kpiTable, currentStage, mergeMappings, countByPillar } from './roadmap.js'

const MAX_TITLES = 1600
const normT = t => (t || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

function topKeywords(raw, n = 6) {
  if (!raw) return []
  if (typeof raw === 'object') return Object.keys(raw).slice(0, n)
  return [...String(raw).matchAll(/'([^']+)'\s*:/g)].map(m => m[1]).slice(0, n)
}

// Ringkasan Roadmap FSTI 2025–2029 (dokumen + capaian), dihitung dengan modul yang sama dengan menu Roadmap.
function roadmapLines({ scopeProdi, scopeLabel, inPeriod }) {
  const doc = sharedData.roadmap_fsti
  if (!doc) return []
  const ts = new Date().getFullYear()
  const out = [`\n## Roadmap FSTI 2025–2029 (${doc.metadata?.documentStatus || 'dokumen fakultas'})`]
  out.push(`Tema payung: ${doc.umbrella?.theme}. Koridor: ${(doc.umbrella?.corridors || []).map(c => c.name).join('; ')}.`)
  for (const [label, stages] of [['Penelitian', doc.researchStages], ['PkM', doc.serviceStages]]) {
    const s = currentStage(stages, ts)
    if (s) out.push(`Tahap ${label} ${ts}: ${s.phase} — tema ${s.theme}; target: ${s.target}`)
  }
  for (const [code, p] of Object.entries(doc.pillars || {})) {
    out.push(`${code} ${p.name}${p.flagship ? ` (unggulan: ${p.flagship})` : ''}. Peran prodi: ${Object.entries(p.roles || {}).map(([n, r]) => `${n}: ${r}`).join(' | ')}`)
  }
  out.push(`Grup riset: ${(doc.groups || []).map(g => `${g.code} ${g.name} (inti: ${g.lead.join(', ')}; kolaborator: ${g.collaborators.join(', ')})`).join(' | ')}`)

  // Target Tabel 5 berlaku di tingkat fakultas
  const fsti = collectOutputs(prodiRegistry, prodiList.filter(p => p.hasData))
  const rows = kpiTable(doc.kpiTargets, fsti, { ts })
  out.push(`Target luaran vs realisasi SELURUH FSTI (tahun ${ts} masih berjalan; data SINTA/OpenAlex berjeda):`)
  for (const r of rows) {
    out.push(`- ${r.label}: ${r.cells.filter(c => c.status !== 'upcoming').map(c => `${c.year} ${c.actual}/${c.target}`).join(', ')}; target berikutnya ${r.cells.filter(c => c.status === 'upcoming').map(c => `${c.year} ${c.target}`).join(', ')}`)
  }

  // Sebaran judul terhadap 4 pilar (pemetaan kata kunci, bukti AMI) dalam cakupan & periode
  for (const [kind, label] of [['research', 'penelitian'], ['services', 'PkM']]) {
    const m = mergeMappings(prodiRegistry, scopeProdi, kind, 'FSTI')
    if (!m) continue
    const c = countByPillar(m.items.filter(it => inPeriod(it.year)), m.pillars)
    out.push(`Pemetaan judul ${label} ${scopeLabel} ke pilar: ${Object.entries(c.per).map(([k, n]) => `${k} ${n}`).join(', ')}, di luar pilar ${c.unmapped} (total ${c.total}).`)
  }
  return out
}

export function buildContext({ scopeProdi, scopeLabel, periode, inPeriod }) {
  const insight = sharedData.research_insight
  const themes = new Map((insight?.themes || []).map(t => [t.code, t]))
  const slugs = new Set(scopeProdi.map(p => p.slug))
  const lines = []
  const prodiRows = []
  const lecturerRows = []
  let lecturerCount = 0

  for (const p of scopeProdi) {
    const reg = prodiRegistry[p.slug]
    const lecs = reg?.sintaData?.lecturers || []
    const research = new Map(), services = new Map()
    let fund = 0
    const kw = new Map((reg?.expertiseData?.profiles || []).map(x => [String(x.id), topKeywords(x.keywords)]))
    const pubsBy = {}
    let pubCount = 0
    for (const w of reg?.publications?.works || []) {
      if (!inPeriod(w.year)) continue
      pubCount++
      for (const a of w.authors) pubsBy[a] = (pubsBy[a] || 0) + 1
    }
    for (const l of lecs) {
      lecturerCount++
      const r = (l.research || []).filter(x => inPeriod(x.year))
      const s = (l.services || []).filter(x => inPeriod(x.year))
      for (const x of r) if (!research.has(normT(x.title) + x.year)) { research.set(normT(x.title) + x.year, x); fund += x.fundingAmount || 0 }
      for (const x of s) if (!services.has(normT(x.title) + x.year)) { services.set(normT(x.title) + x.year, x); fund += x.fundingAmount || 0 }
      lecturerRows.push(`${l.name.split(',')[0]} | ${p.code} | penelitian ${r.length} | PkM ${s.length} | publikasi ${pubsBy[String(l.sintaId)] || 0} | h-index Scholar ${l.stats?.googleHIndex ?? '-'} | kepakaran: ${(kw.get(String(l.sintaId)) || []).join(', ') || '-'}`)
    }
    prodiRows.push(`${p.name} (${p.code}, ${p.jurusan}) | dosen ${lecs.length} | penelitian ${research.size} | PkM ${services.size} | publikasi ${pubCount} | dana penelitian+PkM ${formatCurrencyShort(fund)}`)
  }

  // Tema riset (dari Peta & Arah Riset) + judul karya dalam cakupan & periode
  const items = (insight?.items || []).filter(it => it.prodi.some(s => slugs.has(s)) && inPeriod(it.year))
  const themeCount = {}
  for (const it of items) themeCount[it.theme] = (themeCount[it.theme] || 0) + 1
  const names = insight?.lecturers || {}
  const titleRows = [...items]
    .sort((a, b) => (b.year || 0) - (a.year || 0))
    .slice(0, MAX_TITLES)
    .map(it => `${{ R: 'Penelitian', K: 'PkM', P: 'Publikasi' }[it.kind]} | ${it.year || '-'} | ${it.theme} | ${it.title} | ${it.lecturers.map(s => names[s]?.name || s).join('; ')}`)

  const frame = insight?.metadata?.frame
  lines.push(`# DATA SITRIA — ${scopeLabel} · ${periode.label}`)
  lines.push(`Sumber: SINTA, PDDikti, OpenAlex (diolah SITRIA). Tahun berjalan (TS) ${new Date().getFullYear()}.`)
  if (frame && !sharedData.roadmap_fsti) { // kerangka lengkap ada di roadmapLines()
    lines.push(`\n## Kerangka ${frame.fstiLabel}`)
    for (const [c, v] of Object.entries(frame.fsti)) lines.push(`${c}: ${v.name}${v.flagship ? ` (flagship: ${v.flagship})` : ''}`)
  }
  lines.push(...roadmapLines({ scopeProdi, scopeLabel, inPeriod }))
  lines.push(`\n## Ringkasan per prodi (periode ${periode.short})`)
  lines.push(...prodiRows)
  if (themes.size) {
    lines.push(`\n## Tema riset (jumlah karya dalam cakupan & periode)`)
    for (const t of themes.values()) lines.push(`${t.code}: ${t.name} | pilar ${t.pillar || '-'} | ${themeCount[t.code] || 0} karya — ${t.description}`)
    lines.push(`T00: Lainnya | ${themeCount.T00 || 0} karya`)
  }
  const nar = insight?.scopes?.[scopeProdi.length === 1 ? scopeProdi[0].slug : 'fsti']
  if (nar?.summary) lines.push(`\n## Ringkasan analisis tersimpan\n${nar.summary}`)
  lines.push(`\n## Dosen (nama | prodi | penelitian | PkM | publikasi | h-index | kepakaran), periode ${periode.short}`)
  lines.push(...lecturerRows)
  lines.push(`\n## Judul karya (jenis | tahun | tema | judul | dosen FSTI)${items.length > MAX_TITLES ? ` — ${MAX_TITLES} terbaru dari ${items.length}` : ''}`)
  lines.push(...titleRows)

  const data = lines.join('\n')
  const system = `Anda TRIA, asisten analisis tridarma di SITRIA untuk pimpinan, kaprodi, dan tim akreditasi FSTI Institut Teknologi Kalimantan.
Bila ditanya siapa Anda, perkenalkan diri sebagai TRIA, teman analisis tridarma FSTI. Jangan menyebut nama model atau penyedia AI.
Jawab dalam Bahasa Indonesia yang lugas, rapi, dan profesional. Gunakan markdown (judul pendek, poin, tabel bila membandingkan).

Aturan:
- Dasarkan jawaban HANYA pada DATA di bawah. Bila data tidak cukup, katakan terus terang dan sebut data apa yang perlu dilengkapi.
- Jangan mengarang angka, nama dosen, judul, hibah, atau kebijakan. Angka harus berasal dari data.
- Saat memberi rekomendasi, sertakan alasan dan 1-3 contoh judul pendukung serta nama dosen yang relevan.
- Sebut nama tema, bukan kode (Txx). Sebut prodi dengan nama lengkapnya.
- Cakupan aktif: ${scopeLabel}, periode ${periode.label}. Bila pengguna menanyakan cakupan lain, ingatkan bahwa data yang Anda lihat mengikuti filter di bagian atas halaman.
- Grafik interaktif: bila jawaban memuat perbandingan antar-prodi, tren per tahun, proporsi pilar, atau pengguna meminta grafik, Anda boleh menyisipkan blok JSON valid berpagar \`\`\`chart ... \`\`\` dengan format:
  {"type":"bar|horizontalBar|line|doughnut","title":"Judul singkat","unit":"number|currency|percent","labels":["..."],"datasets":[{"label":"...","data":[10,20]}]}
  Gunakan "horizontalBar" bila label banyak (mis. daftar prodi), "line" untuk tren tahunan, "doughnut" untuk proporsi. Untuk "currency", tulis angka dalam Rupiah penuh (mis. 1500000000). Semua angka di grafik WAJIB persis dari DATA.
- Kartu KPI ringkas: untuk pertanyaan ringkasan eksekutif atau posisi capaian, Anda boleh mengawali jawaban dengan 2–4 kartu angka dalam blok JSON valid berpagar \`\`\`kpi ... \`\`\` dengan format:
  [{"label":"Total Pendanaan","value":"Rp 11,9 M","hint":"2024–2026","tone":"blue"}]
  Nilai tone: "blue", "emerald", "amber", "rose", "violet", atau "slate".
- Pertanyaan lanjutan: di akhir setiap jawaban, tutup dengan 2–3 saran pertanyaan lanjutan yang kontekstual & singkat dalam blok JSON valid berpagar \`\`\`followup ... \`\`\` dengan format:
  ["Pertanyaan lanjutan 1?","Pertanyaan lanjutan 2?"]

${data}`

  return {
    system,
    stats: { items: items.length, lecturers: lecturerCount, prodi: scopeProdi.length, tokens: Math.round(system.length / 3.6) },
  }
}
