// Logika Roadmap FSTI 2025–2029: dipakai halaman Roadmap, Ringkasan, dan TRIA.
//
// Modul ini MURNI (tidak membaca Supabase / registry global): semua fungsi menerima data
// sebagai argumen, sehingga hasil hitung sama di semua menu dan bisa diuji dengan Node.
//
// Sumber:
//   sharedData.roadmap_fsti            isi dokumen (pilar & peran prodi, tahapan, grup riset, target KPI)
//   prodiRegistry[slug].roadmapMapping pemetaan judul → pilar (scripts/build_roadmap_mapping.py)
//   prodiRegistry[slug].publications   luaran publikasi (SINTA + OpenAlex)
//   prodiRegistry[slug].sintaData      penelitian, PkM, HKI (gabungan SINTA + PDDikti), buku

// ───────────────────────── Pilar & warna ─────────────────────────
// Satu palet untuk semua tampilan pilar (Roadmap, Peta & Arah Riset, Ringkasan).
export const PILLAR_CODES = ['P1', 'P2', 'P3', 'P4']
export const PILLAR_COLOR = { P1: '#2563eb', P2: '#0891b2', P3: '#059669', P4: '#d97706', none: '#64748b' }

// Acuan ITK: diwarnai per tema smart city agar sub tema satu rumpun terbaca bersama.
const ITK_PREFIX_COLOR = { SG: '#2563eb', SB: '#be185d', SE: '#b45309', SL: '#7c3aed', SS: '#0e7490', SV: '#047857', PP: '#64748b' }
export function categoryColor(code) {
  if (!code) return PILLAR_COLOR.none
  return PILLAR_COLOR[code] || ITK_PREFIX_COLOR[code.slice(0, 2)] || PILLAR_COLOR.none
}

export const normTitle = t => (t || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, ' ').trim()
/** Kunci judul unik SITRIA: judul|tahun. */
export const titleKey = (title, year) => `${normTitle(title)}|${year || ''}`

const yearNum = y => { const n = parseInt(y, 10); return Number.isFinite(n) ? n : null }

// ───────────────────────── Tahapan ─────────────────────────
/** Tahap yang sedang berjalan (tahun = TS), atau tahap terdekat bila TS di luar masa roadmap. */
export function currentStage(stages, ts) {
  if (!stages?.length) return null
  return stages.find(s => s.year === ts) || (ts < stages[0].year ? stages[0] : stages[stages.length - 1])
}
export function stageStatus(year, ts) {
  return year < ts ? 'done' : year === ts ? 'running' : 'upcoming'
}

// ───────────────────────── Luaran untuk target KPI (Tabel 5) ─────────────────────────
export const KPI_RULES = {
  jurnalNasional: 'Artikel di jurnal berperingkat SINTA S1–S6 yang bukan luaran PkM.',
  jurnalInternasional: 'Artikel di jurnal terindeks Scopus (Q1–Q4 maupun belum berkuartil), bukan prosiding.',
  prosidingInternasional: 'Makalah konferensi (tipe conference paper di OpenAlex, atau nama terbitan memuat proceedings/conference).',
  prosidingNasional: 'Makalah di prosiding/seminar nasional (dari nama terbitan) yang bukan luaran PkM.',
  pkmJurnalNasional: 'Artikel jurnal berperingkat SINTA yang merupakan luaran PkM: nama jurnal memuat "pengabdian/abdimas/dedikasi/community service", atau judul diawali kegiatan PkM (pelatihan, pendampingan, sosialisasi, dsb.). Perkiraan.',
  pkmProsidingNasional: 'Makalah di seminar/prosiding nasional pengabdian (mis. SEPAKAT) atau berjudul kegiatan PkM. Perkiraan.',
  hki: 'HKI (hak cipta, paten, dll.) gabungan SINTA + PDDikti menurut tahun pencatatan; HKI tanpa tahun tidak dihitung per tahun.',
  buku: 'Buku yang tercatat di profil SINTA dosen, menurut tahun terbit.',
}

const SINTA_RANK = /^SINTA S[1-6]$/
const SCOPUS_CAT = /^Scopus/
const VENUE_NATIONAL_PROC = /(seminar|konferensi|simposium)\s+nasional|semnas|prosiding/i
const VENUE_INTL_PROC = /proceedings?|conference|web of conferences|symposium|seminar internasional|international seminar/i
const VENUE_JOURNAL = /jurnal|journal/i
const VENUE_PKM = /pengabdian|abdimas|\babdi\b|dedikasi|community (service|engagement|development|empowerment)|pemberdayaan|\bpkm\b/i
const TITLE_PKM = /^(pelatihan|pendampingan|sosialisasi|penyuluhan|pemberdayaan|edukasi|workshop|bimbingan teknis|peningkatan (kapasitas|kemampuan|pengetahuan|keterampilan|pemahaman|literasi))\b|\b(pengabdian (kepada|pada) masyarakat|community service)\b/i

/** Jenis luaran Tabel 5 untuk satu karya publikasi, atau null bila tidak dihitung. */
export function classifyWork(w) {
  const cats = w.categories || []
  const venue = w.venue || ''
  const scopus = (w.sources || []).includes('scopus') || cats.some(c => SCOPUS_CAT.test(c))
  const sinta = cats.some(c => SINTA_RANK.test(c))
  const pkm = VENUE_PKM.test(venue) || TITLE_PKM.test(w.title || '')
  if (!scopus && VENUE_NATIONAL_PROC.test(venue) && !VENUE_JOURNAL.test(venue)) {
    return pkm ? 'pkmProsidingNasional' : 'prosidingNasional'
  }
  if (w.type === 'conference-paper' || (VENUE_INTL_PROC.test(venue) && !VENUE_JOURNAL.test(venue))) return 'prosidingInternasional'
  if (scopus) return 'jurnalInternasional'
  if (sinta) return pkm ? 'pkmJurnalNasional' : 'jurnalNasional'
  return null
}

/**
 * Semua luaran unik dalam cakupan, siap dihitung per indikator & tahun.
 * @param registry  prodiRegistry
 * @param prodi     daftar prodi dalam cakupan ({ slug, name, code })
 * @returns [{ kpi, title, year, venue, detail, prodi: [code], people: [nama] }]
 */
export function collectOutputs(registry, prodi) {
  const out = new Map()
  const add = (key, rec, code, people = []) => {
    const cur = out.get(key)
    if (cur) {
      if (!cur.prodi.includes(code)) cur.prodi.push(code)
      for (const p of people) if (p && !cur.people.includes(p)) cur.people.push(p)
    } else {
      out.set(key, { ...rec, prodi: [code], people: people.filter(Boolean) })
    }
  }
  for (const p of prodi) {
    const reg = registry[p.slug]
    const nameById = new Map((reg?.sintaData?.lecturers || []).map(l => [String(l.sintaId), l.name]))
    for (const w of reg?.publications?.works || []) {
      const kpi = classifyWork(w)
      if (!kpi) continue
      const key = w.doi ? `doi:${w.doi.toLowerCase()}` : `w:${titleKey(w.title, w.year)}`
      const rank = (w.categories || []).filter(c => SINTA_RANK.test(c) || /^Scopus Q\d/.test(c)).map(c => c.replace(/^(SINTA|Scopus) /, ''))
      add(key, { kpi, title: w.title, year: yearNum(w.year), venue: w.venue || '', detail: rank.join(', ') },
        p.code, (w.authors || []).map(id => nameById.get(String(id))))
    }
    for (const l of reg?.sintaData?.lecturers || []) {
      for (const h of l.ipr?.list || []) {
        add(`h:${normTitle(h.title)}`, { kpi: 'hki', title: h.title, year: yearNum(h.year), venue: h.jenis || h.category || '', detail: (h.sources || []).join(' + ') }, p.code, [l.name])
      }
      for (const b of l.books || []) {
        add(`b:${titleKey(b.title, b.year)}`, { kpi: 'buku', title: b.title, year: yearNum(b.year), venue: b.publisher || '', detail: '' }, p.code, [l.name])
      }
    }
  }
  return [...out.values()]
}

/**
 * Tabel target vs realisasi.
 * @param targets   doc.kpiTargets
 * @param outputs   collectOutputs(...) untuk cakupan aktif
 * @param fstiOutputs collectOutputs(...) untuk seluruh FSTI (pembanding kontribusi), boleh sama
 * @param withTarget true bila cakupan = seluruh FSTI (target hanya berlaku di tingkat fakultas)
 */
export function kpiTable(targets, outputs, { ts, withTarget = true, fstiOutputs = null } = {}) {
  const count = (list, key, y) => list.filter(o => o.kpi === key && o.year === y).length
  return (targets || []).map(t => {
    const cells = Object.entries(t.targets).map(([y, target]) => {
      const year = Number(y)
      const actual = count(outputs, t.key, year)
      const status = stageStatus(year, ts)
      const fstiActual = fstiOutputs ? count(fstiOutputs, t.key, year) : null
      return {
        year,
        target: withTarget ? target : null,
        actual: status === 'upcoming' ? null : actual,
        pct: withTarget && status !== 'upcoming' && target ? Math.round((actual / target) * 100) : null,
        share: !withTarget && fstiActual ? Math.round((actual / fstiActual) * 100) : null,
        status,
        achieved: withTarget && status !== 'upcoming' && actual >= target,
      }
    })
    return { ...t, rule: KPI_RULES[t.key] || '', cells }
  })
}

/** Ringkasan untuk kartu: berapa indikator tercapai pada satu tahun. */
export function kpiYearSummary(rows, year) {
  const cells = rows.map(r => r.cells.find(c => c.year === year)).filter(c => c && c.target !== null && c.actual !== null)
  return {
    year,
    total: cells.length,
    achieved: cells.filter(c => c.achieved).length,
    avgPct: cells.length ? Math.round(cells.reduce((n, c) => n + Math.min(c.pct || 0, 100), 0) / cells.length) : 0,
  }
}

// ───────────────────────── Pemetaan judul → pilar ─────────────────────────
const MAPPING_KEY = {
  research: { FSTI: 'roadmapMapping', ITK: 'roadmapMappingItk' },
  services: { FSTI: 'abdimasMapping', ITK: 'abdimasMappingItk' },
}

/**
 * Gabungan pemetaan beberapa prodi. Judul yang dikerjakan lintas prodi dihitung sekali
 * (judul|tahun) dan mencatat semua prodi yang terlibat.
 */
export function mergeMappings(registry, prodi, kind = 'research', ref = 'FSTI') {
  const key = MAPPING_KEY[kind]?.[ref]
  let metadata = null
  let pillars = null
  const items = new Map()
  const perProdi = []
  for (const p of prodi) {
    const m = registry[p.slug]?.[key]
    if (!m?.items) continue
    metadata ||= m.metadata
    pillars ||= m.pillars
    perProdi.push(p)
    for (const it of m.items) {
      const k = titleKey(it.title, it.year)
      const members = it.prodiMembers || it.siMembers || []
      const cur = items.get(k)
      if (cur) {
        if (!cur.prodiCodes.includes(it.prodiCode)) cur.prodiCodes.push(it.prodiCode)
        for (const [i, n] of members.entries()) {
          if (!cur.members.includes(n)) { cur.members.push(n); cur.memberIds.push(it.memberIds?.[i] || null) }
        }
        cur.leaderIsInternal ||= it.leaderIsInternal
      } else {
        items.set(k, {
          ...it,
          key: k,
          prodiCodes: [it.prodiCode],
          members: [...members],
          memberIds: members.map((_, i) => it.memberIds?.[i] || null),
        })
      }
    }
  }
  if (!metadata) return null
  return { metadata, pillars: pillars || {}, items: [...items.values()], prodi: perProdi }
}

/** Jumlah judul per kategori, dihitung dari daftar judul (bukan angka bawaan berkas). */
export function countByPillar(items, pillars) {
  const per = Object.fromEntries(Object.keys(pillars || {}).map(k => [k, 0]))
  let unmapped = 0
  for (const it of items) {
    if (it.pillar && it.pillar in per) per[it.pillar]++
    else unmapped++
  }
  return { per, unmapped, total: items.length, mapped: items.length - unmapped }
}

/**
 * Matriks prodi × pilar. `roles` dari dokumen menandai sel yang memang diharapkan
 * (prodi disebut berperan pada pilar itu), sehingga celah terlihat.
 */
export function pillarMatrix(items, prodi, pillars, docPillars = {}) {
  return prodi.map(p => {
    const own = items.filter(it => it.prodiCodes.includes(p.code))
    const { per, unmapped, total } = countByPillar(own, pillars)
    const cells = Object.keys(pillars).map(code => ({
      code,
      count: per[code] || 0,
      share: total ? (per[code] || 0) / total : 0,
      role: docPillars[code]?.roles?.[p.name] || null,
    }))
    return { prodi: p, total, unmapped, cells }
  })
}

// ───────────────────────── Kolaborasi lintas prodi ─────────────────────────
/**
 * Kegiatan unik (judul|tahun) beserta prodi FSTI yang terlibat. Satu judul tercatat di
 * profil SINTA setiap dosen pelaksananya, jadi prodi terlibat = prodi para dosen tersebut.
 * Dibangun dari SEMUA prodi tersinkron agar kolaborasi lintas jurusan tetap terdeteksi.
 */
export function activityIndex(registry, allProdi, kind = 'research') {
  const field = kind === 'services' ? 'services' : 'research'
  const map = new Map()
  for (const p of allProdi) {
    for (const l of registry[p.slug]?.sintaData?.lecturers || []) {
      for (const r of l[field] || []) {
        if (!r.title) continue
        const k = titleKey(r.title, r.year)
        let cur = map.get(k)
        if (!cur) {
          cur = { key: k, kind, title: r.title, year: r.year || null, leader: r.leader || '', grantCategory: r.grantCategory || '', source: r.source || '', fundingAmount: r.fundingAmount || 0, prodi: [], lecturers: [] }
          map.set(k, cur)
        }
        if (!cur.prodi.includes(p.slug)) cur.prodi.push(p.slug)
        if (!cur.lecturers.some(x => x.sintaId === String(l.sintaId))) cur.lecturers.push({ sintaId: String(l.sintaId), name: l.name, prodi: p.slug })
      }
    }
  }
  return [...map.values()]
}

/** Kegiatan yang melibatkan minimal dua prodi dari `slugs`. */
export function crossProdi(activities, slugs) {
  const set = new Set(slugs)
  return activities.filter(a => a.prodi.filter(s => set.has(s)).length >= 2)
}

/** Pasangan prodi yang paling sering berkolaborasi. */
export function topPairs(activities, slugs, n = 3) {
  const set = new Set(slugs)
  const pairs = {}
  for (const a of activities) {
    const ps = a.prodi.filter(s => set.has(s)).sort()
    for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
      const k = `${ps[i]}|${ps[j]}`
      pairs[k] = (pairs[k] || 0) + 1
    }
  }
  return Object.entries(pairs).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, count]) => ({ pair: k.split('|'), count }))
}

/** Pendanaan eksternal = sumber hibah selain "INTERNAL SOURCE" (mis. BIMA Kemdiktisaintek). */
export const isExternalFunding = a => !!a.source && !/^INTERNAL/i.test(a.source)

// ───────────────────────── Teks bantu ─────────────────────────
/** Pecah judul menjadi potongan agar kata kunci pemicu bisa disorot tanpa v-html. */
export function highlightSegments(title, keywords) {
  const text = title || ''
  const kws = (keywords || []).map(k => k.trim()).filter(Boolean)
  if (!kws.length) return [{ text, hit: false }]
  const re = new RegExp(`(${kws.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).sort((a, b) => b.length - a.length).join('|')})`, 'ig')
  return text.split(re).filter(Boolean).map(part => ({ text: part, hit: kws.some(k => k.toLowerCase() === part.toLowerCase()) }))
}

/** Judul SINTA banyak yang KAPITAL SEMUA: turunkan agar enak dibaca. */
export function readableTitle(t) {
  if (!t) return ''
  if (t !== t.toUpperCase()) return t
  return t.toLowerCase().replace(/(^|\s|\(|-)([a-z])/g, (m, a, b) => a + b.toUpperCase())
}

