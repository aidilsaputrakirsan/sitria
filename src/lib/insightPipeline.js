// Analisis ulang "Peta & Arah Riset" dari browser (setara scripts/build_research_insight.py).
// Browser mengatur langkah & progres; setiap panggilan AI lewat Edge Function (key aman di server);
// hasil disimpan server ke tabel datasets. Hanya untuk admin.
//
// Event ke UI (onEvent): { step, status: 'active'|'done'|'progress', ...detail }

import { prodiRegistry, prodiList, jurusanList, sharedData } from '../data/prodi/index.js'
import { aiJson, aiRequest } from './ai.js'

const BATCH = 120
const KIND_LABEL = { R: 'penelitian', K: 'pkm', P: 'publikasi' }

const norm = t => (t || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
const yearOf = y => { const n = parseInt(y); return n >= 2000 && n <= new Date().getFullYear() + 1 ? n : null }

/** Jalankan `fn` atas `list` dengan paralelisme terbatas. */
async function pool(list, size, fn, signal) {
  let i = 0
  const workers = Array.from({ length: Math.min(size, list.length) }, async () => {
    while (i < list.length) {
      if (signal?.aborted) throw new DOMException('Dibatalkan', 'AbortError')
      const idx = i++
      await fn(list[idx], idx)
    }
  })
  await Promise.all(workers)
}

// ── 1. Kumpulkan karya unik FSTI ──
function collect() {
  const items = new Map()
  const lecturers = {}
  const add = (kind, title, year, sid, prodi) => {
    title = (title || '').trim()
    if (norm(title).length < 8) return
    const key = `${kind}|${norm(title)}|${year || ''}`
    let it = items.get(key)
    if (!it) items.set(key, (it = { kind, title, year, lecturers: [], prodi: [] }))
    if (sid && !it.lecturers.includes(sid)) it.lecturers.push(sid)
    if (!it.prodi.includes(prodi)) it.prodi.push(prodi)
  }
  for (const p of prodiList.filter(p => p.hasData)) {
    const reg = prodiRegistry[p.slug]
    for (const l of reg.sintaData?.lecturers || []) {
      const sid = String(l.sintaId)
      lecturers[sid] = { name: (l.name || '').split(',')[0].trim(), prodi: p.slug }
      for (const r of l.research || []) add('R', r.title, yearOf(r.year), sid, p.slug)
      for (const r of l.services || []) add('K', r.title, yearOf(r.year), sid, p.slug)
    }
    for (const w of reg.publications?.works || []) for (const sid of w.authors) add('P', w.title, yearOf(w.year), sid, p.slug)
  }
  const counters = { R: 0, K: 0, P: 0 }
  const list = [...items.values()].sort((a, b) => a.kind.localeCompare(b.kind) || (b.year || 0) - (a.year || 0) || norm(a.title).localeCompare(norm(b.title)))
  for (const it of list) it.id = `${it.kind}${++counters[it.kind]}`
  return { items: list, lecturers }
}

function frameText(frame) {
  return [
    `${frame.fstiLabel} — 4 pilar:`,
    ...Object.entries(frame.fsti).map(([c, v]) => `  ${c}: ${v.name}${v.flagship ? ` (flagship: ${v.flagship})` : ''}`),
    'Fokus riset ITK:',
    ...Object.entries(frame.itk).map(([c, n]) => `  ${c}: ${n}`),
  ].join('\n')
}

// ── 2. Taksonomi ──
async function buildTaxonomy(items, frame, ctx) {
  const listing = items.map(it => `${it.kind}|${it.year || '-'}|${it.title.slice(0, 160)}`).join('\n')
  const { data } = await ctx.ai([
    { role: 'system', content: 'Anda analis riset senior di Fakultas Sains dan Teknologi Informasi (FSTI), Institut Teknologi Kalimantan. Tugas Anda menyusun peta TEMA riset dari judul karya dosen. Jawab dalam Bahasa Indonesia, hanya JSON.' },
    { role: 'user', content: `Kerangka acuan resmi (WAJIB dipakai untuk memetakan tema):
${frameText(frame)}

Di bawah ini ${items.length} judul karya dosen FSTI (format: jenis|tahun|judul; R=penelitian, K=pengabdian, P=publikasi).

Susun 10-14 TEMA yang mencakup sebagian besar judul, saling lepas, dan cukup spesifik untuk ditindaklanjuti pimpinan
(contoh baik: "Analitik Data Kesehatan & Epidemiologi"; contoh buruk: "Teknologi"). Petakan tiap tema ke SATU pilar FSTI
(P1-P4) bila relevan atau null bila di luar 4 pilar, dan 0-3 kode fokus riset ITK.

Format JSON: {"themes":[{"name":"...","description":"1 kalimat","pillar":"P1|P2|P3|P4|null","itkFocus":["SG-PS"],"keywords":["..."]}]}

JUDUL:
${listing}` },
  ], { feature: 'insight_taxonomy', max_tokens: 6000 })
  const themes = (data.themes || []).filter(t => t?.name).map((t, i) => ({
    code: `T${String(i + 1).padStart(2, '0')}`,
    name: t.name.trim(),
    description: (t.description || '').trim(),
    pillar: frame.fsti[t.pillar] ? t.pillar : null,
    itkFocus: (t.itkFocus || []).filter(c => frame.itk[c]),
    keywords: (t.keywords || []).filter(k => typeof k === 'string').slice(0, 8),
  }))
  if (themes.length < 4) throw new Error(`AI hanya menghasilkan ${themes.length} tema. Coba jalankan lagi.`)
  return themes
}

// ── 3. Klasifikasi ──
async function classify(todo, themes, ctx, onProgress) {
  const codes = new Set([...themes.map(t => t.code), 'T00'])
  const list = themes.map(t => `${t.code}: ${t.name} — ${t.description}`).join('\n') + '\nT00: Lainnya (tidak cocok dengan tema mana pun)'
  const batches = []
  for (let i = 0; i < todo.length; i += BATCH) batches.push(todo.slice(i, i + BATCH))
  let done = 0
  await pool(batches, 4, async batch => {
    const { data } = await ctx.ai([{ role: 'user', content: `Klasifikasikan tiap judul ke SATU kode tema berikut:
${list}

Balas JSON {"a": {"<id>": "<kode tema>"}} untuk SEMUA id di bawah, tanpa penjelasan.

${batch.map(it => `${it.id}|${it.title.slice(0, 200)}`).join('\n')}` }], { feature: 'insight_classify', temperature: 0, max_tokens: 4000 })
    for (const it of batch) it.theme = codes.has(data.a?.[it.id]) ? data.a[it.id] : 'T00'
    done += batch.length
    onProgress(done, todo.length)
  }, ctx.signal)
}

// ── 4. Statistik (kode) ──
function scopeStats(items, themes, lecturers, ts) {
  const recent = y => y >= ts - 2 && y <= ts
  const prev = y => y >= ts - 5 && y < ts - 2
  const prodiName = Object.fromEntries(prodiList.map(p => [p.slug, p.name]))
  return [...themes, { code: 'T00', name: 'Lainnya', pillar: null }].map(t => {
    const its = items.filter(it => it.theme === t.code)
    const lec = {}
    for (const it of its) for (const s of it.lecturers) lec[s] = (lec[s] || 0) + 1
    return {
      code: t.code, name: t.name, pillar: t.pillar, total: its.length,
      recent: its.filter(it => recent(it.year)).length,
      previous: its.filter(it => prev(it.year)).length,
      byKind: Object.fromEntries(Object.entries(KIND_LABEL).map(([k, v]) => [v, its.filter(it => it.kind === k).length])),
      topLecturers: Object.entries(lec).sort((a, b) => b[1] - a[1]).slice(0, 5)
        .filter(([s]) => lecturers[s]).map(([s, c]) => ({ sintaId: s, name: lecturers[s].name, prodi: prodiName[lecturers[s].prodi], count: c })),
      sample: [...its].sort((a, b) => (b.year || 0) - (a.year || 0)).slice(0, 8).map(it => `${it.id}|${it.year || '-'}|${it.title.slice(0, 140)}`),
    }
  })
}

// ── 5. Narasi ──
async function narrative(label, stats, themes, itemIds, lecIds, total, frame, ts, ctx) {
  const themeLines = stats.filter(s => s.total).map(s =>
    `- ${s.code} ${s.name} | pilar ${s.pillar || '-'} | total ${s.total} (penelitian ${s.byKind.penelitian}, PkM ${s.byKind.pkm}, publikasi ${s.byKind.publikasi}) | ${ts - 2}-${ts}: ${s.recent} vs ${ts - 5}-${ts - 3}: ${s.previous} | dosen kunci: ${s.topLecturers.map(l => `${l.name} [${l.sintaId}, ${l.prodi}] (${l.count})`).join(', ')}\n  contoh: ${s.sample.join(' ; ')}`)
  const pillarCov = {}
  for (const s of stats) pillarCov[s.pillar || 'di luar pilar'] = (pillarCov[s.pillar || 'di luar pilar'] || 0) + s.recent

  const { data } = await ctx.ai([
    { role: 'system', content: 'Anda analis kebijakan riset untuk pimpinan FSTI ITK. Tulis dalam Bahasa Indonesia yang lugas dan profesional. HANYA gunakan angka & fakta yang diberikan; jangan mengarang angka, nama, hibah, atau kebijakan eksternal yang tidak disebut. Di teks yang dibaca manusia SEBUT NAMA TEMA, jangan kode Txx; kode hanya untuk field "theme"/"themes". Jawab hanya JSON.' },
    { role: 'user', content: `Cakupan: ${label}. Tahun berjalan (TS) = ${ts}. Total karya unik dalam cakupan: ${total}.

Kerangka acuan:
${frameText(frame)}

Karya ${ts - 2}-${ts} per pilar FSTI: ${JSON.stringify(pillarCov)}

Tema riset (statistik dihitung sistem):
${themeLines.join('\n')}

Format JSON:
{"summary":"3-4 kalimat","strengths":[{"theme":"Txx","reason":"..."}],"gaps":[{"area":"...","pillar":"P1|P2|P3|P4|null","reason":"..."}],
 "recommendations":[{"title":"arah riset konkret","description":"2 kalimat","rationale":"kaitkan dengan pilar/flagship & kekuatan yang ada","themes":["Txx"],"pillar":"Px|null","evidence":["2-4 ID judul dari contoh"],"team":["2-4 sintaId dari dosen kunci, utamakan lintas prodi"],"horizon":"1-2 tahun|3-5 tahun"}],
 "downstream":"1-2 kalimat tentang hilirisasi riset ke PkM"}
strengths 2-4 item, gaps 1-3 item, recommendations 3-5 item.` },
  ], { feature: 'insight_narrative', temperature: 0.4, max_tokens: 4000 })

  // Validasi anti-halusinasi + bersihkan kode tema di teks
  const codes = new Set(themes.map(t => t.code))
  const names = Object.fromEntries(themes.map(t => [t.code, t.name]))
  const clean = s => typeof s !== 'string' ? s : s
    .replace(/\s*\(\s*T\d{2}\s*\)/g, '').replace(/\(\s*T\d{2}\s*[,;:]\s*/g, '(')
    .replace(/\bT\d{2}\b/g, m => `“${names[m] || 'Lainnya'}”`)
  const out = {
    label,
    summary: clean(data.summary),
    downstream: clean(data.downstream),
    strengths: (data.strengths || []).filter(s => codes.has(s.theme)).map(s => ({ theme: s.theme, reason: clean(s.reason) })),
    gaps: (data.gaps || []).map(g => ({ area: clean(g.area), pillar: frame.fsti[g.pillar] ? g.pillar : null, reason: clean(g.reason) })),
    recommendations: (data.recommendations || []).map(r => ({
      title: clean(r.title), description: clean(r.description), rationale: clean(r.rationale),
      themes: (r.themes || []).filter(c => codes.has(c)),
      pillar: frame.fsti[r.pillar] ? r.pillar : null,
      // AI kadang menyalin seluruh baris contoh ("K9|2026|JUDUL…") → ambil ID-nya saja
      evidence: [...new Set((r.evidence || []).map(e => /^\s*([RKP]\d+)/.exec(String(e))?.[1]).filter(e => itemIds.has(e)))].slice(0, 4),
      team: [...new Set((r.team || []).map(s => /(\d{4,})/.exec(String(s))?.[1]).filter(s => lecIds.has(s)))].slice(0, 5),
      horizon: r.horizon,
    })).filter(r => r.title && r.evidence.length),
  }
  return out
}

/**
 * Jalankan seluruh analisis. `onEvent` menerima progres nyata; `signal` untuk membatalkan.
 * Mengembalikan objek research_insight baru (sudah tersimpan di server).
 */
export async function runInsightPipeline({ retaxonomy = false, onEvent = () => {}, signal } = {}) {
  const prev = sharedData.research_insight
  const frame = prev?.metadata?.frame
  if (!frame) throw new Error('Kerangka roadmap belum ada. Jalankan sekali lewat terminal: python scripts/build_research_insight.py')
  const ts = new Date().getFullYear()
  const usage = { calls: 0, tokens: 0, cost: 0 }
  const ctx = {
    signal,
    ai: async (messages, opts) => {
      const r = await aiJson(messages, { ...opts, signal })
      usage.calls++
      usage.tokens += (r.usage?.prompt_tokens || 0) + (r.usage?.completion_tokens || 0)
      usage.cost += r.usage?.cost || 0
      onEvent({ step: 'usage', usage: { ...usage } })
      return r
    },
  }

  // 1
  onEvent({ step: 'collect', status: 'active' })
  const { items, lecturers } = collect()
  const kinds = { R: 0, K: 0, P: 0 }
  for (const it of items) kinds[it.kind]++
  onEvent({ step: 'collect', status: 'done', total: items.length, kinds })

  // 2
  let themes = prev?.themes || []
  let taxonomyAt = prev?.metadata?.taxonomyGeneratedAt
  const reuseTax = !retaxonomy && themes.length >= 4
  onEvent({ step: 'taxonomy', status: 'active', reuse: reuseTax, total: items.length })
  if (!reuseTax) {
    themes = await buildTaxonomy(items, frame, ctx)
    taxonomyAt = new Date().toISOString()
  }
  onEvent({ step: 'taxonomy', status: 'done', reuse: reuseTax, count: themes.length })

  // 3 — pakai klasifikasi lama bila tema sama
  const old = new Map()
  if (reuseTax) for (const it of prev.items || []) old.set(`${it.kind}|${norm(it.title)}`, it.theme)
  const todo = []
  for (const it of items) {
    const t = old.get(`${it.kind}|${norm(it.title)}`)
    if (t) it.theme = t
    else todo.push(it)
  }
  onEvent({ step: 'classify', status: 'active', total: todo.length, reused: items.length - todo.length, done: 0 })
  if (todo.length) await classify(todo, themes, ctx, (done, total) => onEvent({ step: 'classify', status: 'progress', done, total }))
  onEvent({ step: 'classify', status: 'done', total: todo.length, reused: items.length - todo.length })

  // 4–5
  onEvent({ step: 'stats', status: 'active' })
  const scopes = [{ key: 'fsti', label: 'Seluruh FSTI', test: () => true }]
  for (const j of jurusanList) {
    const slugs = new Set(prodiList.filter(p => p.hasData && p.jurusanSlug === j.slug).map(p => p.slug))
    if (slugs.size) scopes.push({ key: j.slug, label: `Jurusan ${j.name}`, test: it => it.prodi.some(s => slugs.has(s)) })
  }
  for (const p of prodiList.filter(p => p.hasData)) scopes.push({ key: p.slug, label: `Program Studi ${p.name}`, test: it => it.prodi.includes(p.slug) })
  const prepared = scopes.map(s => {
    const its = items.filter(s.test)
    return { ...s, its, stats: scopeStats(its, themes, lecturers, ts), lecIds: new Set(its.flatMap(it => it.lecturers)) }
  })
  onEvent({ step: 'stats', status: 'done' })

  onEvent({ step: 'narrative', status: 'active', scopes: scopes.map(s => ({ key: s.key, label: s.label })) })
  const narratives = {}
  await pool(prepared, 3, async s => {
    onEvent({ step: 'narrative', status: 'progress', scope: s.key, state: 'active' })
    narratives[s.key] = await narrative(s.label, s.stats, themes, new Set(s.its.map(it => it.id)), s.lecIds, s.its.length, frame, ts, ctx)
    onEvent({ step: 'narrative', status: 'progress', scope: s.key, state: 'done', recs: narratives[s.key].recommendations.length })
  }, signal)
  onEvent({ step: 'narrative', status: 'done' })

  // 6
  onEvent({ step: 'save', status: 'active' })
  const me = await aiRequest('whoami', {}, { signal })
  const result = {
    metadata: {
      generatedAt: new Date().toISOString(),
      model: me.model,
      fake: false,
      taxonomyGeneratedAt: taxonomyAt,
      ts,
      frame,
      method: 'Tema & klasifikasi oleh AI berbasis seluruh judul; statistik dihitung sistem; narasi AI dibatasi pada angka sistem dan wajib menyebut judul pendukung.',
      runFrom: 'web',
    },
    themes,
    lecturers,
    items: items.map(({ id, kind, title, year, theme, prodi, lecturers: l }) => ({ id, kind, title, year, theme, prodi, lecturers: l })),
    scopes: narratives,
  }
  await aiRequest('save_insight', { data: result }, { signal })
  sharedData.research_insight = result
  onEvent({ step: 'save', status: 'done', usage })
  return result
}
