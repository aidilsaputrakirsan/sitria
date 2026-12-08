// Mesin query & tool-calling lokal SITRIA untuk TRIA.
// Berjalan langsung di memori browser (< 5 ms) di atas seluruh dataset SITRIA yang sudah dimuat,
// sehingga pertanyaan teknis (hibah BIMA dosen tertentu lintas semua tahun, HKI, buku, pengajaran,
// bimbingan TA, kualifikasi DTPS/LKPS, atau kata kunci spesifik) dijawab dengan presisi 100%.

import { prodiRegistry, prodiList } from '../data/prodi/index.js'
import { allLecturers, getLecturer, normName } from '../data/lecturers.js'
import { titleKey, normTitle } from './roadmap.js'
import {
  formatRupiahFull,
  classifyFundingSource,
  describePubCategories,
  buildSdmIndex,
  topKeywords,
} from './aiContext.js'

// Kata umum atau istilah domain yang tidak boleh dianggap sebagai panggilan 1-kata nama dosen
// (contoh penting: "BIMA" adalah portal hibah Kemdiktisaintek, meski ada dosen bernama "Bima Prihasto").
const AMBIGUOUS_SINGLE_TOKENS = new Set([
  'bima', 'sinta', 'dharma', 'tridarma', 'pkm', 'itk', 'fsti', 'ikn', 'riset', 'data', 'sistem', 'teknik',
  'muhammad', 'mohammad', 'muhamad', 'achmad', 'ahmad', 'abdul', 'nur', 'putra', 'putri', 'dewi', 'sari',
  'eka', 'dwi', 'tri', 'indah', 'fitri', 'citra', 'dian', 'ayu', 'sri', 'adi', 'budi', 'agung', 'wahyu',
  'rizky', 'rizki', 'fajar', 'maya', 'intan', 'ratna', 'hendra', 'arif', 'arie', 'bayu', 'reza', 'ulia',
])

const QUERY_STOPWORDS = new Set([
  'apakah', 'siapa', 'berapa', 'bagaimana', 'mengapa', 'kenapa', 'dimana', 'kapan', 'mana', 'apa', 'saja',
  'yang', 'dan', 'atau', 'dari', 'untuk', 'pada', 'dalam', 'dengan', 'oleh', 'sebagai', 'adalah', 'itu',
  'ini', 'ada', 'tidak', 'belum', 'sudah', 'pernah', 'bisa', 'dapat', 'mendapat', 'mendapatkan', 'punya',
  'milik', 'dosen', 'prodi', 'program', 'studi', 'jurusan', 'fakultas', 'fsti', 'itk', 'tahun', 'periode',
  'penelitian', 'pengabdian', 'masyarakat', 'pkm', 'publikasi', 'jurnal', 'artikel', 'karya', 'ilmiah',
  'hibah', 'dana', 'pendanaan', 'bima', 'internal', 'eksternal', 'ketua', 'anggota', 'tim', 'judul',
  'tampilkan', 'jelaskan', 'ringkas', 'daftar', 'rekap', 'analisis', 'bandingkan', 'cari', 'carikan',
  'tolong', 'coba', 'lihat', 'cek', 'data', 'sitria', 'tria', 'pak', 'bapak', 'ibu', 'bu', 'prof', 'dr',
])

const escRx = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Deteksi dosen FSTI yang disebut pada pertanyaan terbaru (atau giliran sebelumnya bila pakai kata ganti). */
export function detectLecturers(messages, maxCount = 4) {
  const lecs = allLecturers()
  if (!lecs.length) return []

  // Hitung frekuensi token nama di seluruh FSTI agar tahu mana nama panggilan yang unik
  const tokenFreq = new Map()
  const entries = lecs.map(l => {
    const clean = normName(l.name)
    const tokens = clean.split(/\s+/).filter(w => w.length >= 3)
    for (const t of new Set(tokens)) tokenFreq.set(t, (tokenFreq.get(t) || 0) + 1)
    return { lec: l, clean, tokens }
  })

  const findInText = rawText => {
    const text = String(rawText || '')
    const lower = text.toLowerCase()
    const normText = ` ${normName(text)} `
    const hits = new Map()

    for (const { lec, clean, tokens } of entries) {
      if (!clean) continue
      // 1. Nama lengkap tampilan cocok utuh (mis. "bima prihasto", "ariyadi", "aidil saputra kirsan")
      if (tokens.length === 1) {
        const t = tokens[0]
        if (t.length >= 4 && !AMBIGUOUS_SINGLE_TOKENS.has(t) && new RegExp(`\\b${escRx(t)}\\b`, 'i').test(lower)) {
          hits.set(lec.sintaId, { lec, score: 100 })
          continue
        }
      } else if (normText.includes(` ${clean} `)) {
        hits.set(lec.sintaId, { lec, score: 120 + tokens.length })
        continue
      }

      // 2. Dua kata berurutan dari nama dosen (mis. "aidil saputra", "diana nurlaily")
      let pairMatched = false
      for (let i = 0; i + 1 < tokens.length; i++) {
        const pair = `${tokens[i]} ${tokens[i + 1]}`
        if (pair.length >= 8 && normText.includes(` ${pair} `)) {
          hits.set(lec.sintaId, { lec, score: 95 })
          pairMatched = true
          break
        }
      }
      if (pairMatched) continue

      // 3. Sapaan + 1 kata nama (mis. "Pak Bima", "Bu Diana", "Dosen Ariyadi", "Pak Aidil")
      for (const t of tokens) {
        if (t.length < 4) continue
        const honorificRx = new RegExp(`\\b(pak|bapak|bu|ibu|prof\\.?|dr\\.?|dosen)\\s+${escRx(t)}\\b`, 'i')
        if (honorificRx.test(text)) {
          // Bila lebih dari 1 dosen punya kata tsb, tetap ambil kandidat dengan skor sedang
          hits.set(lec.sintaId, { lec, score: (tokenFreq.get(t) || 1) === 1 ? 90 : 65 })
          break
        }
        // 4. Satu kata nama unik (>= 5 huruf) yang bukan kata ambigu
        if (t.length >= 5 && (tokenFreq.get(t) || 0) === 1 && !AMBIGUOUS_SINGLE_TOKENS.has(t)) {
          if (new RegExp(`\\b${escRx(t)}\\b`, 'i').test(lower)) {
            hits.set(lec.sintaId, { lec, score: 75 })
            break
          }
        }
      }
    }

    return [...hits.values()].sort((a, b) => b.score - a.score).slice(0, maxCount).map(x => x.lec)
  }

  const allMsgs = (messages || []).filter(m => m.content && (m.role === 'user' || m.role === 'assistant'))
  const userMsgs = allMsgs.filter(m => m.role === 'user')
  if (!userMsgs.length) return []
  const latest = userMsgs[userMsgs.length - 1].content
  const direct = findInText(latest)
  if (direct.length) return direct

  // Fallback multi-turn bila pesan terbaru singkat / merujuk kata ganti ("dia", "-nya", "beliau", "ini", "tersebut")
  if (latest.length < 120 || /\b(dia|beliau|dosen\s+(itu|tadi|tersebut)|ini|itu|tadi|nya)\b/i.test(latest)) {
    for (let i = userMsgs.length - 2; i >= Math.max(0, userMsgs.length - 4); i--) {
      const prevHits = findInText(userMsgs[i].content)
      if (prevHits.length) return prevHits.slice(0, 2)
    }
    // Bila user belum pernah menulis namanya tapi TRIA baru saja membahas 1-2 dosen di jawaban sebelumnya
    for (let i = allMsgs.length - 2; i >= Math.max(0, allMsgs.length - 3); i--) {
      if (allMsgs[i].role !== 'assistant') continue
      const asstHits = findInText(allMsgs[i].content.slice(0, 600))
      if (asstHits.length) return asstHits.slice(0, 2)
    }
  }
  return []
}

/** Tool 1: Dossier 100% lengkap seorang dosen FSTI lintas seluruh tahun. */
export function toolLecturerDossier(sintaId, { inPeriod, periode }) {
  const prof = getLecturer(sintaId)
  if (!prof) return null
  const sdmLookup = buildSdmIndex()
  const sdm = sdmLookup(prof.sinta, prof.prodi.slug)
  const sv = prof.sinta || {}
  const meNorm = normName(prof.name)
  const isLeader = it => normName(it.leader) === meNorm

  const out = [`### Dossier Lengkap Dosen: ${prof.name} (${prof.config?.fullName || prof.name})`]
  out.push(
    `- Prodi: ${prof.prodi.name} (${prof.prodi.code}, Jurusan ${prof.prodi.jurusan}) | SINTA ID: ${prof.sintaId}` +
    ` | Pendidikan: ${sdm.pendidikan || '-'} | Jabfung: ${sdm.jabfung || '-'} | Status Pegawai: ${sdm.statusPegawai || '-'} (${sdm.ikatanKerja || '-'}) | Status Aktif: ${sdm.statusAktif || '-'}`
  )
  if (sdm.homebaseIssue) out.push(`- Catatan Homebase PDDikti: ${sdm.homebaseIssue}`)
  if (sdm.pddikti?.studyHistory?.length) {
    const studies = sdm.pddikti.studyHistory
      .map(s => `${s.jenjang || ''} ${s.nama_prodi || ''} — ${s.nama_pt || ''} (lulus ${s.tahun_lulus || '-'})`.trim())
      .join('; ')
    out.push(`- Riwayat Pendidikan PDDikti: ${studies}`)
  }
  const kws = topKeywords(prof.expertise?.keywords, 12)
  if (kws.length) out.push(`- Kata Kunci Kepakaran: ${kws.join(', ')}`)
  out.push(
    `- Statistik Kumulatif SINTA: Google Scholar ${sv.stats?.googleArticles ?? 0} artikel, ${sv.stats?.googleCitations ?? 0} sitasi, h-index ${sv.stats?.googleHIndex ?? '-'} | ` +
    `Scopus ${sv.stats?.scopusArticles ?? 0} artikel, ${sv.stats?.scopusCitations ?? 0} sitasi, h-index ${sv.stats?.scopusHIndex ?? '-'} | ` +
    `WoS ${sv.stats?.wosArticles ?? 0} artikel`
  )

  // Penelitian (SEMUA TAHUN)
  const allRes = [...(sv.research || [])].sort((a, b) => (parseInt(b.year) || 0) - (parseInt(a.year) || 0))
  const bimaResAll = allRes.filter(r => classifyFundingSource(r.source).bucket === 'external')
  const bimaResPeriod = bimaResAll.filter(r => inPeriod(r.year))
  out.push(
    `- Ringkasan Penelitian: Total semua tahun = ${allRes.length} judul (BIMA/Eksternal semua tahun = ${bimaResAll.length}: Ketua ${bimaResAll.filter(isLeader).length}, Anggota ${bimaResAll.filter(r => !isLeader(r)).length}) | ` +
    `Pada periode aktif (${periode.short}) = ${allRes.filter(r => inPeriod(r.year)).length} judul (BIMA/Eksternal = ${bimaResPeriod.length})`
  )
  if (allRes.length) {
    out.push(`  Daftar lengkap seluruh penelitian ${prof.name} (semua tahun):`)
    for (const r of allRes) {
      const cls = classifyFundingSource(r.source)
      const role = isLeader(r) ? 'KETUA' : `ANGGOTA (Ketua: ${r.leader || '-'})`
      const pTag = inPeriod(r.year) ? `[Periode aktif ${periode.short}]` : '[Di luar periode filter]'
      out.push(
        `  • ${r.year || '-'} ${pTag} | Sumber: ${cls.tag} | Skema: ${r.grantType || r.grantCategory || '-'} | Dana: ${formatRupiahFull(r.fundingAmount)} | Peran: ${role}` +
        `${r.members?.length ? ` | Anggota: ${r.members.join(', ')}` : ''} | Judul: ${r.title}`
      )
    }
  }

  // PkM (SEMUA TAHUN)
  const allSvc = [...(sv.services || [])].sort((a, b) => (parseInt(b.year) || 0) - (parseInt(a.year) || 0))
  const bimaSvcAll = allSvc.filter(s => classifyFundingSource(s.source).bucket === 'external')
  out.push(
    `- Ringkasan Pengabdian (PkM): Total semua tahun = ${allSvc.length} kegiatan (BIMA/Eksternal semua tahun = ${bimaSvcAll.length}) | ` +
    `Pada periode aktif (${periode.short}) = ${allSvc.filter(s => inPeriod(s.year)).length} kegiatan`
  )
  if (allSvc.length) {
    out.push(`  Daftar lengkap seluruh PkM ${prof.name} (semua tahun):`)
    for (const s of allSvc) {
      const cls = classifyFundingSource(s.source)
      const role = isLeader(s) ? 'KETUA' : `ANGGOTA (Ketua: ${s.leader || '-'})`
      const pTag = inPeriod(s.year) ? `[Periode aktif ${periode.short}]` : '[Di luar periode filter]'
      out.push(
        `  • ${s.year || '-'} ${pTag} | Sumber: ${cls.tag} | Skema: ${s.grantType || s.grantCategory || '-'} | Dana: ${formatRupiahFull(s.fundingAmount)} | Peran: ${role}` +
        `${s.members?.length ? ` | Anggota: ${s.members.join(', ')}` : ''} | Judul: ${s.title}`
      )
    }
  }

  // Publikasi (SEMUA TAHUN dari publications.json)
  const pubWorks = (prodiRegistry[prof.prodi.slug]?.publications?.works || [])
    .filter(w => (w.authors || []).map(String).includes(String(prof.sintaId)))
    .sort((a, b) => (parseInt(b.year) || 0) - (parseInt(a.year) || 0) || (b.citedByOpenAlex || 0) - (a.citedByOpenAlex || 0))
  out.push(`- Publikasi tercatat di SITRIA (SINTA + OpenAlex): Total semua tahun = ${pubWorks.length} karya | Periode aktif (${periode.short}) = ${pubWorks.filter(w => inPeriod(w.year)).length} karya`)
  for (const w of pubWorks.slice(0, 60)) {
    const cat = describePubCategories(w)
    const pTag = inPeriod(w.year) ? `[${periode.short}]` : '[Luar periode]'
    out.push(
      `  • ${w.year || '-'} ${pTag} | [${cat.label}] | Venue: ${w.venue || '-'}${w.citedByOpenAlex ? ` | Sitasi: ${w.citedByOpenAlex}` : ''}${w.doi ? ` | DOI: ${w.doi}` : ''} | ${w.title}`
    )
  }
  if (pubWorks.length > 60) out.push(`  • ... (${pubWorks.length - 60} publikasi lama lainnya)`)

  // HKI & Buku
  const hki = sv.ipr?.list || []
  if (hki.length) {
    out.push(`- Daftar HKI (${hki.length} item, gabungan SINTA + PDDikti):`)
    for (const h of hki) {
      out.push(`  • ${h.year || 'Tanpa tahun'} | ${h.jenis || h.category || 'HKI'} (${(h.sources || []).join('+')}) | ${h.title}`)
    }
  } else {
    out.push(`- HKI: 0 tercatat.`)
  }

  const books = sv.books || []
  if (books.length) {
    out.push(`- Daftar Buku (${books.length} judul):`)
    for (const b of books) {
      out.push(`  • ${b.year || '-'} | Penerbit: ${b.publisher || '-'}${b.isbn ? ` | ISBN: ${b.isbn}` : ''} | ${b.title}`)
    }
  } else {
    out.push(`- Buku: 0 tercatat.`)
  }

  // Pengajaran & Bimbingan TA
  if (sdm.pddikti) {
    const st = sdm.pddikti.stats || {}
    out.push(`- Pengajaran PDDikti: ${st.totalUniqueCourses || 0} mata kuliah unik, ${st.totalClassesTaught || 0} kelas pada ${st.totalSemestersTaught || 0} semester.`)
    for (const sem of (sdm.pddikti.teachingBySemester || []).slice(0, 6)) {
      const mk = [...new Set((sem.classes || []).map(c => `${c.nama_matkul} (${c.kode_matkul || '-'})`))].join(', ')
      out.push(`  • Semester ${sem.semester}: ${mk}`)
    }
  } else {
    out.push(`- Pengajaran PDDikti: belum tersinkron untuk prodi ${prof.prodi.name}.`)
  }

  if (sdm.supervision?.totalSupervised) {
    const sup = sdm.supervision
    out.push(
      `- Bimbingan Tugas Akhir (Repository ITK): total ${sup.totalSupervised} mahasiswa ` +
      `(Pembimbing 1: ${sup.byRole?.['Pembimbing 1'] || 0}, Pembimbing 2: ${sup.byRole?.['Pembimbing 2'] || 0}; per tahun: ${Object.entries(sup.byYear || {}).sort((a, b) => b[0].localeCompare(a[0])).map(([y, n]) => `${y}=${n}`).join(', ')}).`
    )
    for (const t of (sup.theses || []).slice(0, 25)) {
      out.push(`  • ${t.year || '-'} | ${t.slot || 'Pembimbing'} | Mhs: ${(t.students || []).join(', ') || '-'} | ${t.title}`)
    }
    if ((sup.theses || []).length > 25) out.push(`  • ... (${sup.theses.length - 25} judul bimbingan lainnya)`)
  }

  // Mitra kolaborasi di FSTI (semua tahun)
  const partnerCount = new Map()
  const fstiByNorm = new Map(allLecturers().map(l => [normName(l.name), l]))
  for (const act of [...allRes, ...allSvc]) {
    for (const person of [act.leader, ...(act.members || [])]) {
      const np = normName(person)
      if (!np || np === meNorm) continue
      const hit = fstiByNorm.get(np)
      const label = hit ? `${hit.name} (${hit.prodi.name})` : `${person} (luar FSTI)`
      partnerCount.set(label, (partnerCount.get(label) || 0) + 1)
    }
  }
  if (partnerCount.size) {
    const topPartners = [...partnerCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10)
    out.push(`- Mitra Kolaborasi Penelitian/PkM: ${topPartners.map(([n, c]) => `${n}: ${c} judul`).join('; ')}`)
  }

  return out.join('\n')
}

/** Tool 2: Daftar lengkap HKI & Buku dalam cakupan. */
export function toolHkiAndBooks({ scopeProdi, scopeLabel, inPeriod, periode, includeAllYears = false }) {
  const hkiMap = new Map()
  const bookMap = new Map()
  for (const p of scopeProdi) {
    for (const l of prodiRegistry[p.slug]?.sintaData?.lecturers || []) {
      for (const h of l.ipr?.list || []) {
        if (!includeAllYears && !inPeriod(h.year)) continue
        const k = normTitle(h.title)
        if (!k) continue
        if (!hkiMap.has(k)) {
          hkiMap.set(k, { title: h.title, year: h.year || 'Tanpa tahun', jenis: h.jenis || h.category || 'HKI', lecturers: [l.name], prodi: [p.name] })
        } else {
          const cur = hkiMap.get(k)
          if (!cur.lecturers.includes(l.name)) cur.lecturers.push(l.name)
          if (!cur.prodi.includes(p.name)) cur.prodi.push(p.name)
        }
      }
      for (const b of l.books || []) {
        if (!includeAllYears && !inPeriod(b.year)) continue
        const k = titleKey(b.title, b.year)
        if (!bookMap.has(k)) {
          bookMap.set(k, { title: b.title, year: b.year || '-', publisher: b.publisher || '-', isbn: b.isbn || '', lecturers: [l.name], prodi: [p.name] })
        } else {
          const cur = bookMap.get(k)
          if (!cur.lecturers.includes(l.name)) cur.lecturers.push(l.name)
          if (!cur.prodi.includes(p.name)) cur.prodi.push(p.name)
        }
      }
    }
  }
  const labelPeriod = includeAllYears ? 'Semua tahun' : periode.short
  const out = [`### Detail HKI & Buku (${scopeLabel} · ${labelPeriod})`]
  const hkiList = [...hkiMap.values()].sort((a, b) => String(b.year).localeCompare(String(a.year)))
  out.push(`Total HKI unik: ${hkiList.length}`)
  for (const h of hkiList.slice(0, 120)) {
    out.push(`- [HKI] ${h.year} | ${h.jenis} | ${h.title} | Dosen: ${h.lecturers.join(', ')} (${h.prodi.join(', ')})`)
  }
  const bookList = [...bookMap.values()].sort((a, b) => String(b.year).localeCompare(String(a.year)))
  out.push(`Total Buku unik: ${bookList.length}`)
  for (const b of bookList.slice(0, 100)) {
    out.push(`- [Buku] ${b.year} | Penerbit: ${b.publisher}${b.isbn ? ` | ISBN: ${b.isbn}` : ''} | ${b.title} | Dosen: ${b.lecturers.join(', ')} (${b.prodi.join(', ')})`)
  }
  return out.join('\n')
}

/** Tool 3: Pengajaran PDDikti & Bimbingan TA Repository ITK. */
export function toolTeachingAndSupervision({ keywords = [] }) {
  const out = [`### Data Pengajaran PDDikti & Bimbingan TA Repository ITK`]
  const readyTeachProdi = prodiList.filter(p => prodiRegistry[p.slug]?.pddiktiData?.lecturers?.length || prodiRegistry[p.slug]?.supervisionData?.lecturers?.length)
  if (!readyTeachProdi.length) {
    out.push('Belum ada data pengajaran PDDikti atau bimbingan TA yang tersinkron.')
    return out.join('\n')
  }
  out.push(`Cakupan data tersedia saat ini: ${readyTeachProdi.map(p => p.name).join(', ')} (prodi lain di FSTI belum disinkronkan data pengajaran PDDikti/Repository-nya).`)

  const courseHolders = new Map() // nama_matkul -> Set("Nama Dosen (Prodi)")
  const matchingTheses = []

  for (const p of readyTeachProdi) {
    const reg = prodiRegistry[p.slug]
    const supByName = new Map((reg.supervisionData?.lecturers || []).map(s => [normName(s.name), s]))
    out.push(`\nRekap per Dosen — ${p.name}:`)
    for (const l of reg.pddiktiData?.lecturers || []) {
      const sup = supByName.get(normName(l.name))
      const recentCourses = [...new Set((l.teachingHistory || []).slice(0, 18).map(c => c.nama_matkul).filter(Boolean))].slice(0, 8)
      for (const c of l.teachingHistory || []) {
        if (!c.nama_matkul) continue
        if (!courseHolders.has(c.nama_matkul)) courseHolders.set(c.nama_matkul, new Set())
        courseHolders.get(c.nama_matkul).add(`${l.name} (${p.code})`)
      }
      out.push(
        `- ${l.name} | ${l.profile?.jabatan_akademik || '-'} | ${l.stats?.totalUniqueCourses || 0} matkul unik, ${l.stats?.totalClassesTaught || 0} kelas (${l.stats?.totalSemestersTaught || 0} smt)` +
        `${sup ? ` | Bimbingan TA: ${sup.totalSupervised || 0} mhs (P1: ${sup.byRole?.['Pembimbing 1'] || 0}, P2: ${sup.byRole?.['Pembimbing 2'] || 0})` : ''}` +
        `${recentCourses.length ? ` | Contoh matkul: ${recentCourses.join(', ')}` : ''}`
      )
    }
    for (const s of reg.supervisionData?.lecturers || []) {
      for (const t of s.theses || []) {
        const hay = `${t.title} ${(t.students || []).join(' ')} ${s.name}`.toLowerCase()
        if (!keywords.length || keywords.some(k => hay.includes(k))) {
          matchingTheses.push({ prodi: p.code, lecturer: s.name, ...t })
        }
      }
    }
  }

  if (keywords.length) {
    const matchedCourses = [...courseHolders.entries()].filter(([mk]) => keywords.some(k => mk.toLowerCase().includes(k)))
    if (matchedCourses.length) {
      out.push(`\nMata kuliah yang cocok dengan kata kunci (${keywords.join(', ')}):`)
      for (const [mk, holders] of matchedCourses.slice(0, 30)) {
        out.push(`- ${mk}: diampu oleh ${[...holders].join(', ')}`)
      }
    }
    if (matchingTheses.length) {
      out.push(`\nJudul Tugas Akhir di Repository ITK yang cocok (${Math.min(matchingTheses.length, 35)} dari ${matchingTheses.length}):`)
      for (const t of matchingTheses.slice(0, 35)) {
        out.push(`- ${t.year || '-'} | ${t.prodi} | ${t.lecturer} (${t.slot || 'Pembimbing'}) | Mhs: ${(t.students || []).join(', ') || '-'} | ${t.title}`)
      }
    }
  }
  return out.join('\n')
}

/** Tool 4: Rekap Kualifikasi SDM, DTPS Akreditasi & Rasio LKPS per Prodi. */
export function toolDtpsAccreditation({ scopeProdi, inPeriod, periode }) {
  const sdmLookup = buildSdmIndex()
  const out = [`### Rekap DTPS, Kualifikasi SDM & Rasio LKPS (periode ${periode.short})`]
  for (const p of scopeProdi) {
    const reg = prodiRegistry[p.slug]
    const lecs = reg?.sintaData?.lecturers || []
    const res = new Map(), svc = new Map()
    let fund = 0, s3 = 0, s2 = 0, tb = 0, lkGb = 0, jabKnown = 0, pns = 0, pppk = 0
    const s3Names = [], tbNames = [], lkGbNames = []

    for (const l of lecs) {
      const sdm = sdmLookup(l, p.slug)
      if (sdm.isS3) { s3++; s3Names.push(l.name) }
      else if (/s2|magister/i.test(sdm.pendidikan || '')) s2++
      if (sdm.isTugasBelajar) { tb++; tbNames.push(l.name) }
      if (sdm.jabfung) {
        jabKnown++
        if (/guru\s*besar|profesor|lektor\s*kepala/i.test(sdm.jabfung)) {
          lkGb++
          lkGbNames.push(`${l.name} (${sdm.jabfung})`)
        }
      }
      if (/^pns$/i.test(sdm.statusPegawai || '')) pns++
      else if (/pppk/i.test(sdm.statusPegawai || '')) pppk++

      for (const r of (l.research || []).filter(x => inPeriod(x.year))) {
        const k = titleKey(r.title, r.year)
        if (!res.has(k)) { res.set(k, r); fund += r.fundingAmount || 0 }
      }
      for (const s of (l.services || []).filter(x => inPeriod(x.year))) {
        const k = titleKey(s.title, s.year)
        if (!svc.has(k)) { svc.set(k, s); fund += s.fundingAmount || 0 }
      }
    }

    // Cek selisih daftar SITRIA vs pddiktiHomebase
    const hbList = reg?.pddiktiHomebase?.lecturers || []
    const sitriaNorms = new Set(lecs.map(l => normName(l.name)))
    const hbNorms = new Set(hbList.flatMap(h => [normName(h.name), normName(h.pddiktiName)].filter(Boolean)))
    const notInPddikti = lecs.filter(l => !hbNorms.has(normName(l.name))).map(l => l.name)
    const notInSitria = hbList.filter(h => !sitriaNorms.has(normName(h.name)) && !sitriaNorms.has(normName(h.pddiktiName))).map(h => h.name)

    const dtps = lecs.length || 1
    out.push(
      `- **${p.name} (${p.code})**: DTPS=${lecs.length} | S3=${s3} (${((s3 / dtps) * 100).toFixed(1)}%: ${s3Names.join(', ') || 'belum ada'}), S2=${s2} | ` +
      `PNS=${pns}, PPPK=${pppk}${tb ? ` | Tugas Belajar=${tb} (${tbNames.join(', ')})` : ''}` +
      `${jabKnown ? ` | LK/GB terdata=${lkGb}/${jabKnown}${lkGbNames.length ? ` (${lkGbNames.join(', ')})` : ''}` : ''} | ` +
      `Rasio Penelitian/DTPS=${(res.size / dtps).toFixed(2)} (${res.size} judul) | Rasio PkM/DTPS=${(svc.size / dtps).toFixed(2)} (${svc.size} kegiatan) | ` +
      `Dana/DTPS=${formatRupiahFull(fund / dtps)} (Total ${formatRupiahFull(fund)})`
    )
    if (hbList.length && (notInPddikti.length || notInSitria.length)) {
      out.push(
        `  Catatan sinkron homebase PDDikti ${p.name} (smt ${reg.pddiktiHomebase?.metadata?.semester || '-'}):` +
        `${notInPddikti.length ? ` tidak di homebase PDDikti = [${notInPddikti.join(', ')}];` : ''}` +
        `${notInSitria.length ? ` ada di homebase PDDikti tapi belum di SITRIA = [${notInSitria.join(', ')}]` : ''}`
      )
    }
  }
  return out.join('\n')
}

/** Tool 5: Rekap Hibah BIMA / Eksternal Lintas Semua Tahun (agar pertanyaan historis di luar periode filter tetap terjawab). */
export function toolExternalGrantsAllYears({ scopeProdi, scopeLabel, inPeriod, periode }) {
  const map = new Map()
  for (const p of scopeProdi) {
    for (const l of prodiRegistry[p.slug]?.sintaData?.lecturers || []) {
      for (const [kind, arr] of [['Penelitian', l.research || []], ['PkM', l.services || []]]) {
        for (const x of arr) {
          const cls = classifyFundingSource(x.source)
          if (cls.bucket !== 'external') continue
          const k = `${kind}|${titleKey(x.title, x.year)}`
          if (!map.has(k)) {
            map.set(k, {
              kind,
              year: x.year || '-',
              inActivePeriod: inPeriod(x.year),
              sourceTag: cls.tag,
              grantType: x.grantType || x.grantCategory || '-',
              fundingAmount: x.fundingAmount || 0,
              leader: x.leader || '-',
              members: x.members || [],
              prodi: [p.name],
              fstiLecturers: [l.name],
              title: x.title,
            })
          } else {
            const cur = map.get(k)
            if (!cur.prodi.includes(p.name)) cur.prodi.push(p.name)
            if (!cur.fstiLecturers.includes(l.name)) cur.fstiLecturers.push(l.name)
          }
        }
      }
    }
  }
  const list = [...map.values()].sort((a, b) => (parseInt(b.year) || 0) - (parseInt(a.year) || 0) || b.fundingAmount - a.fundingAmount)
  const inP = list.filter(x => x.inActivePeriod)
  const outP = list.filter(x => !x.inActivePeriod)
  const out = [
    `### Rekap Lengkap Hibah BIMA & Eksternal (${scopeLabel})`,
    `Total pada periode filter aktif (${periode.short}): ${inP.length} kegiatan (${formatRupiahFull(inP.reduce((s, x) => s + x.fundingAmount, 0))}) | Di luar periode filter aktif (historis): ${outP.length} kegiatan (${formatRupiahFull(outP.reduce((s, x) => s + x.fundingAmount, 0))}).`,
  ]
  if (outP.length) {
    out.push(`Daftar hibah BIMA/Eksternal historis DI LUAR periode filter aktif (${periode.short}):`)
    for (const x of outP) {
      out.push(
        `- [Historis ${x.year} — di luar filter ${periode.short}] ${x.kind} | ${x.sourceTag} | Skema: ${x.grantType} | Dana: ${formatRupiahFull(x.fundingAmount)} | ` +
        `Ketua: ${x.leader}${x.members.length ? ` | Anggota: ${x.members.join(', ')}` : ''} | Dosen FSTI: ${x.fstiLecturers.join(', ')} (${x.prodi.join(', ')}) | ${x.title}`
      )
    }
  }
  return out.join('\n')
}

/** Tool 6: Pencarian kata kunci spesifik di seluruh 3.072+ karya lintas semua tahun & seluruh FSTI. */
export function toolKeywordDeepSearch(keywords, { scopeProdi, inPeriod, periode }) {
  if (!keywords.length) return null
  const scopeSlugs = new Set(scopeProdi.map(p => p.slug))
  const nameById = new Map()
  for (const p of prodiList.filter(x => x.hasData)) {
    for (const l of prodiRegistry[p.slug]?.sintaData?.lecturers || []) nameById.set(String(l.sintaId), l.name)
  }

  const hits = new Map()
  const scoreText = text => {
    const low = String(text || '').toLowerCase()
    let sc = 0
    for (const kw of keywords) if (low.includes(kw)) sc += kw.length >= 6 ? 2 : 1
    return sc
  }

  for (const p of prodiList.filter(x => x.hasData)) {
    const inScope = scopeSlugs.has(p.slug)
    const reg = prodiRegistry[p.slug]
    for (const w of reg?.publications?.works || []) {
      const sc = scoreText(`${w.title} ${w.venue || ''} ${w.topic || ''}`)
      if (!sc) continue
      const inPer = inPeriod(w.year)
      // Karya publikasi terbaru dalam cakupan sudah ada di konteks utama; utamakan yang berpotensi terpotong atau lintas cakupan/periode
      const k = w.doi ? `doi:${String(w.doi).toLowerCase()}` : `w:${titleKey(w.title, w.year)}`
      if (!hits.has(k)) {
        const cat = describePubCategories(w)
        hits.set(k, {
          score: sc + (inScope ? 1 : 0) + (inPer ? 1 : 0),
          inScope,
          inPer,
          line: `Publikasi | ${w.year || '-'} | ${inScope ? p.name : `Luar filter cakupan (${p.name})`} | ${inPer ? periode.short : 'Luar filter periode'} | [${cat.label}] | Venue: ${w.venue || '-'}${w.citedByOpenAlex ? ` | Sitasi: ${w.citedByOpenAlex}` : ''} | ${w.title} | Penulis: ${(w.authors || []).map(id => nameById.get(String(id))).filter(Boolean).join('; ')}`,
        })
      }
    }
    for (const l of reg?.sintaData?.lecturers || []) {
      for (const [kind, arr] of [['Penelitian', l.research || []], ['PkM', l.services || []]]) {
        for (const x of arr) {
          const inPer = inPeriod(x.year)
          if (inScope && inPer) continue // sudah 100% ada di Daftar Lengkap Kegiatan Penelitian & PkM
          const sc = scoreText(`${x.title} ${x.grantType || ''}`)
          if (!sc) continue
          const k = `${kind}|${titleKey(x.title, x.year)}`
          if (!hits.has(k)) {
            const cls = classifyFundingSource(x.source)
            hits.set(k, {
              score: sc,
              inScope,
              inPer,
              line: `${kind} [Di luar filter aktif: ${p.name}, tahun ${x.year || '-'}] | Sumber: ${cls.tag} | Skema: ${x.grantType || '-'} | Dana: ${formatRupiahFull(x.fundingAmount)} | Ketua: ${x.leader || '-'}${x.members?.length ? ` | Anggota: ${x.members.join(', ')}` : ''} | ${x.title}`,
            })
          }
        }
      }
    }
  }

  const top = [...hits.values()].sort((a, b) => b.score - a.score).slice(0, 45)
  if (!top.length) return null
  return [
    `### Pencarian Kata Kunci Lintas Database (${keywords.join(', ')})`,
    ...top.map(x => `- ${x.line}`),
  ].join('\n')
}

/** Tool 7: Rincian contoh karya OpenAlex belum di SINTA & hibah ketua tanpa dana untuk Audit Kualitas Data. */
export function toolDataQualityDetails({ scopeProdi, scopeLabel, inPeriod, periode }) {
  const out = [`### Rincian Bukti Audit Kualitas Data (${scopeLabel} · ${periode.short})`]
  for (const p of scopeProdi) {
    const reg = prodiRegistry[p.slug]
    const nameById = new Map((reg?.sintaData?.lecturers || []).map(l => [String(l.sintaId), l.name]))
    const oaWorks = (reg?.publications?.works || []).filter(w => w.onlyOpenAlex && inPeriod(w.year))
    if (oaWorks.length) {
      out.push(`\nKarya OpenAlex belum masuk SINTA — ${p.name} (${oaWorks.length} karya):`)
      for (const w of oaWorks.slice(0, 25)) {
        const authors = (w.authors || []).map(id => nameById.get(String(id))).filter(Boolean).join(', ')
        out.push(`- ${w.year || '-'} | ${authors || '-'} | Venue: ${w.venue || '-'}${w.doi ? ` | DOI: ${w.doi}` : ''} | ${w.title}`)
      }
      if (oaWorks.length > 25) out.push(`- ... (${oaWorks.length - 25} karya lainnya di ${p.name})`)
    }
    for (const l of reg?.sintaData?.lecturers || []) {
      const me = normName(l.name)
      const noFundActs = [...(l.research || []), ...(l.services || [])].filter(a => inPeriod(a.year) && normName(a.leader) === me && !a.fundingAmount)
      for (const a of noFundActs) {
        out.push(`- [Hibah Ketua Tanpa Nominal Dana] ${p.name} | ${l.name} | ${a.year || '-'} | ${a.grantType || '-'} | ${a.title}`)
      }
    }
  }
  return out.join('\n')
}

function extractKeywords(text) {
  return [...new Set(
    String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length >= 4 && !/^\d{4}$/.test(w) && !QUERY_STOPWORDS.has(w))
  )].slice(0, 6)
}

/**
 * Menjalankan tool query lokal yang relevan secara otomatis sebelum mengirim prompt ke model.
 * Mengembalikan suplemen teks terstruktur + label langkah yang ditampilkan di UI proses TRIA.
 */
export function runSmartRetrieval({ messages, scopeProdi, scopeLabel, inPeriod, periode }) {
  const userMsgs = (messages || []).filter(m => m.role === 'user' && m.content)
  const latestQ = userMsgs.length ? userMsgs[userMsgs.length - 1].content : ''
  const blocks = []
  const labels = []

  // 1. Dossier lengkap dosen bila pertanyaan menyebut nama dosen
  const matchedLecturers = detectLecturers(messages)
  if (matchedLecturers.length) {
    labels.push(`profil lengkap ${matchedLecturers.map(l => l.name).join(', ')}`)
    for (const l of matchedLecturers) {
      const d = toolLecturerDossier(l.sintaId, { inPeriod, periode })
      if (d) blocks.push(d)
    }
  }

  // 2. Hibah BIMA / Eksternal (termasuk rekam historis lintas tahun agar tidak luput bila dosen dapat BIMA di luar tahun filter)
  if (/\b(bima|simlitabmas|eksternal|external|kompetitif\s+nasional|\bpdp\b|\bpfr\b|\bpps\b|kemdiktisaintek|dikti|drtpm)\b/i.test(latestQ)) {
    labels.push('rekap hibah BIMA/eksternal')
    blocks.push(toolExternalGrantsAllYears({ scopeProdi, scopeLabel, inPeriod, periode }))
  }

  // 3. HKI / Paten / Hak Cipta / Buku
  if (/\b(hki|paten|hak\s*cipta|kekayaan\s*intelektual|buku|monograf|isbn|penerbit)\b/i.test(latestQ)) {
    labels.push('daftar HKI & buku')
    const wantAll = /\b(semua\s+tahun|kumulatif|seluruh|pernah)\b/i.test(latestQ)
    blocks.push(toolHkiAndBooks({ scopeProdi, scopeLabel, inPeriod, periode, includeAllYears: wantAll }))
  }

  // 4. Pengajaran PDDikti & Bimbingan Tugas Akhir Repository ITK
  const kws = extractKeywords(latestQ)
  if (/\b(ajar|mengajar|pengajaran|mata\s*kuliah|matkul|sks|kelas|semester|bimbingan|pembimbing|skripsi|tugas\s*akhir|\bta\b|tesis|mahasiswa|repository)\b/i.test(latestQ)) {
    labels.push('data pengajaran & bimbingan TA')
    blocks.push(toolTeachingAndSupervision({ keywords: kws }))
  }

  // 5. DTPS / Akreditasi / LKPS / Kualifikasi SDM (S3, Jabfung, Tugas Belajar, Homebase)
  if (/\b(dtps|lkps|akreditasi|borang|iaps|ban-?pt|lam\s*infokom|lamsama|jabfung|jabatan\s*fungsional|guru\s*besar|profesor|lektor|asisten\s*ahli|\bs3\b|doktor|kualifikasi|tugas\s*belajar|pppk|\bpns\b|homebase)\b/i.test(latestQ)) {
    labels.push('rekap DTPS & kualifikasi SDM')
    blocks.push(toolDtpsAccreditation({ scopeProdi, inPeriod, periode }))
  }

  // 5b. Rincian Audit Kualitas Data (judul karya OpenAlex belum di SINTA & hibah tanpa nominal dana)
  if (/\b(audit|kualitas\s*data|belum\s+di\s+sinta|openalex|tanpa\s+(nominal\s+)?dana|perbaikan\s+data|kelengkapan\s+data)\b/i.test(latestQ)) {
    labels.push('rincian audit kualitas data')
    blocks.push(toolDataQualityDetails({ scopeProdi, scopeLabel, inPeriod, periode }))
  }

  // 6. Pencarian kata kunci lintas seluruh 3.072+ karya (menutup publikasi di luar batas MAX_PUB_LINES atau lintas tahun)
  if (kws.length && (!matchedLecturers.length || kws.length >= 2)) {
    const deep = toolKeywordDeepSearch(kws, { scopeProdi, inPeriod, periode })
    if (deep) {
      if (!labels.length) labels.push(`pencarian kata kunci (${kws.slice(0, 3).join(', ')})`)
      blocks.push(deep)
    }
  }

  if (!blocks.length) return { supplement: '', labels: [] }
  return {
    supplement: `\n\n# HASIL QUERY PRESISI DATABASE SITRIA (DIAMBIL KHUSUS UNTUK PERTANYAAN INI)\n${blocks.join('\n\n')}`,
    labels,
  }
}
