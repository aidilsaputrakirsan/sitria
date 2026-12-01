// Penyusun workbook rekap LKPS dari data SINTA dosen DTPS.
//
// Struktur tabel mengikuti Tabel 3.b LKPS (IAPS 4.0 BAN-PT): Penelitian DTPS,
// PkM DTPS, Publikasi Ilmiah DTPS, dan Luaran lainnya, kolom TS-2, TS-1, TS.
// Instrumen LAM (mis. LAM INFOKOM) memakai nomor tabel berbeda; isinya sama,
// jadi tim akreditasi tinggal menyalin angka ke template resmi.
//
// Setiap angka punya lembar "Bukti" berisi daftar judul agar bisa diverifikasi asesor.

const SOURCE_ROWS = [
  { key: 'pt', label: 'Perguruan Tinggi / Mandiri' },
  { key: 'dn', label: 'Lembaga Dalam Negeri (di luar PT)' },
  { key: 'ln', label: 'Lembaga Luar Negeri' },
  { key: 'xx', label: 'Sumber tidak teridentifikasi' },
]

function classifySource(src) {
  const s = (src || '').toUpperCase()
  if (!s) return 'xx'
  if (s.includes('INTERNAL') || s.includes('MANDIRI')) return 'pt'
  if (s.includes('LUAR NEGERI') || s.includes('INTERNATIONAL') || s.includes('FOREIGN')) return 'ln'
  if (s.includes('BIMA') || s.includes('SIMLITABMAS') || s.includes('DIKTI') || s.includes('BRIN') || s.includes('KEMEN')) return 'dn'
  return 'xx'
}
const sourceLabel = k => SOURCE_ROWS.find(r => r.key === k).label

const PUB_ROWS = [
  { key: 'nas_non', label: 'Jurnal nasional tidak terakreditasi', manual: true },
  { key: 'nas_akr', label: 'Jurnal nasional terakreditasi (SINTA 1–6)' },
  { key: 'int', label: 'Jurnal internasional', manual: true },
  { key: 'int_rep', label: 'Jurnal internasional bereputasi (Scopus Q1–Q4)' },
  { key: 'sem_lok', label: 'Seminar wilayah/lokal/perguruan tinggi', manual: true },
  { key: 'sem_nas', label: 'Seminar nasional', manual: true },
  { key: 'sem_int', label: 'Seminar internasional (Scopus tanpa kuartil, umumnya prosiding)' },
  { key: 'media_w', label: 'Tulisan di media massa wilayah', manual: true },
  { key: 'media_n', label: 'Tulisan di media massa nasional', manual: true },
  { key: 'media_i', label: 'Tulisan di media massa internasional', manual: true },
]

/**
 * @param {Object} o
 * @param {Array<{name, homebase, isHomebase, sintaLecturer}>} o.dtps  dosen DTPS terpilih
 * @param {string} o.prodiName
 * @param {number} o.ts  tahun TS
 * @param {string[]} o.info  baris keterangan standar
 */
export function buildLkpsSheets({ dtps, prodiName, ts, info }) {
  const years = [ts - 2, ts - 1, ts]
  const yearCols = [
    { header: `TS-2 (${years[0]})`, key: 'y0', width: 12, type: 'number' },
    { header: `TS-1 (${years[1]})`, key: 'y1', width: 12, type: 'number' },
    { header: `TS (${years[2]})`, key: 'y2', width: 12, type: 'number' },
    { header: 'Jumlah', key: 'sum', width: 12, type: 'number' },
  ]
  const yIdx = y => years.indexOf(parseInt(y))
  const inTs = y => yIdx(y) >= 0

  // --- Kumpulkan item unik (judul|tahun) lintas DTPS ---
  const research = new Map()
  const services = new Map()
  const pubs = new Map()
  const books = new Map()
  const hki = new Map()   // judul ternormalisasi → item (HKI bersama dihitung sekali)

  const addTo = (map, key, base, dosen) => {
    const cur = map.get(key)
    if (cur) cur.dosen.add(dosen)
    else map.set(key, { ...base, dosen: new Set([dosen]) })
  }

  for (const d of dtps) {
    const l = d.sintaLecturer
    if (!l) continue
    ;(l.research || []).forEach(r => {
      if (r.title && inTs(r.year)) addTo(research, `${r.title}|${r.year}`, { ...r, src: classifySource(r.source) }, d.name)
    })
    ;(l.services || []).forEach(r => {
      if (r.title && inTs(r.year)) addTo(services, `${r.title}|${r.year}`, { ...r, src: classifySource(r.source) }, d.name)
    })
    ;(l.documents?.sinta?.sintaList || []).forEach(p => {
      if (p.title && inTs(p.year)) addTo(pubs, `s|${p.title}|${p.year}`, { title: p.title, year: p.year, cat: 'nas_akr', rank: p.rank || '' }, d.name)
    })
    ;(l.documents?.scopus?.scopusList || []).forEach(p => {
      if (!p.title || !inTs(p.year)) return
      const q = (p.q || '').toUpperCase()
      const cat = /^Q[1-4]$/.test(q) ? 'int_rep' : 'sem_int'
      addTo(pubs, `q|${p.title}|${p.year}`, { title: p.title, year: p.year, cat, rank: q || 'Tanpa kuartil' }, d.name)
    })
    ;(l.books || []).forEach(b => {
      if (b.title && inTs(b.year)) addTo(books, `${b.title}|${b.year}`, { title: b.title, year: b.year }, d.name)
    })
    ;(l.ipr?.list || []).forEach(h => {
      const key = (h.title || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
      if (key) addTo(hki, key, { title: h.title, category: h.category, jenis: h.jenis || '', year: h.year || '', sources: (h.sources || []).join(' + ') }, d.name)
    })
  }

  // --- Tabel rekap per sumber dana ---
  const bySource = map => {
    const rows = SOURCE_ROWS.map(s => ({ label: s.label, key: s.key, y0: 0, y1: 0, y2: 0, sum: 0, dana: 0 }))
    for (const it of map.values()) {
      const row = rows.find(r => r.key === it.src)
      row[`y${yIdx(it.year)}`]++
      row.sum++
      row.dana += it.fundingAmount || 0
    }
    const visible = rows.filter(r => r.key !== 'xx' || r.sum > 0)
    visible.forEach((r, i) => (r.no = String.fromCharCode(97 + i)))
    const total = { no: '', label: 'Jumlah', y0: 0, y1: 0, y2: 0, sum: 0, dana: 0 }
    visible.forEach(r => ['y0', 'y1', 'y2', 'sum', 'dana'].forEach(k => (total[k] += r[k])))
    return { rows: visible, total }
  }
  const resTbl = bySource(research)
  const svcTbl = bySource(services)

  const sourceCols = [
    { header: 'No', key: 'no', width: 5 },
    { header: 'Sumber Pembiayaan', key: 'label', width: 38 },
    ...yearCols,
    { header: 'Total Dana', key: 'dana', width: 18, type: 'currency' },
  ]
  const sourceNotes = [
    'Pemetaan sumber dana dari SINTA: INTERNAL SOURCE → Perguruan Tinggi/Mandiri; BIMA/SIMLITABMAS → Lembaga Dalam Negeri. SINTA belum mencatat hibah luar negeri; isi manual bila ada.',
    'Satu judul dihitung sekali walau dikerjakan beberapa DTPS. Daftar judul ada di lembar Bukti.',
  ]

  // --- Publikasi ---
  const pubRows = PUB_ROWS.map((p, i) => ({ no: i + 1, label: p.label, key: p.key, manual: p.manual, y0: p.manual ? '' : 0, y1: p.manual ? '' : 0, y2: p.manual ? '' : 0, sum: p.manual ? '' : 0 }))
  for (const p of pubs.values()) {
    const row = pubRows.find(r => r.key === p.cat)
    row[`y${yIdx(p.year)}`]++
    row.sum++
  }
  const pubTotal = { no: '', label: 'Jumlah (yang terisi otomatis)', y0: 0, y1: 0, y2: 0, sum: 0 }
  pubRows.filter(r => !r.manual).forEach(r => ['y0', 'y1', 'y2', 'sum'].forEach(k => (pubTotal[k] += r[k])))

  // --- Luaran lainnya ---
  const bookRow = { no: 1, label: 'Buku (tercatat di SINTA)', y0: 0, y1: 0, y2: 0, sum: 0 }
  for (const b of books.values()) { bookRow[`y${yIdx(b.year)}`]++; bookRow.sum++ }
  const hkiRow = (no, label, cat) => {
    const row = { no, label, y0: 0, y1: 0, y2: 0, sum: 0 }
    for (const h of hki.values()) {
      if (h.category !== cat || !inTs(h.year)) continue
      row[`y${yIdx(h.year)}`]++
      row.sum++
    }
    return row
  }
  const hkiNoYear = [...hki.values()].filter(h => !parseInt(h.year)).length
  const luaranRows = [
    bookRow,
    hkiRow(2, 'HKI: Hak Cipta', 'hakCipta'),
    hkiRow(3, 'HKI: Paten', 'paten'),
    hkiRow(4, 'HKI lainnya', 'other'),
  ]

  // --- DTPS & rasio ---
  const nDtps = dtps.length || 1
  const dtpsRows = dtps.map((d, i) => ({
    no: i + 1,
    name: d.name,
    fullName: d.fullName || d.name,
    homebase: d.homebase,
    status: d.isHomebase ? 'Homebase' : 'Lintas prodi',
    sinta: d.sintaLecturer ? 'Ada' : 'Tidak ditemukan',
  }))
  const ratioRows = [
    { label: 'Jumlah DTPS', val: dtps.length },
    { label: `Penelitian ${years[0]}–${years[2]} (judul unik)`, val: research.size },
    { label: 'Rasio penelitian / DTPS (3 tahun)', val: +(research.size / nDtps).toFixed(2) },
    { label: `PkM ${years[0]}–${years[2]} (judul unik)`, val: services.size },
    { label: 'Rasio PkM / DTPS (3 tahun)', val: +(services.size / nDtps).toFixed(2) },
    { label: 'Total dana penelitian + PkM', val: resTbl.total.dana + svcTbl.total.dana, currency: true },
    { label: 'Rata-rata dana / DTPS / tahun', val: Math.round((resTbl.total.dana + svcTbl.total.dana) / nDtps / 3), currency: true },
    { label: 'Publikasi terakreditasi/bereputasi (otomatis)', val: pubTotal.sum },
  ]

  const evidence = (map, kind) => [...map.values()]
    .sort((a, b) => b.year - a.year || a.title.localeCompare(b.title))
    .map((it, i) => kind === 'pub'
      ? { no: i + 1, title: it.title, year: it.year, cat: PUB_ROWS.find(p => p.key === it.cat).label, rank: it.rank, dosen: [...it.dosen].join('; ') }
      : { no: i + 1, title: it.title, year: it.year, ts: ['TS-2', 'TS-1', 'TS'][yIdx(it.year)], leader: it.leader || '', members: (it.members || []).join('; '), dosen: [...it.dosen].join('; '), scheme: it.grantType || it.grantCategory || '', source: sourceLabel(it.src), dana: it.fundingAmount || 0 })

  const actCols = [
    { header: 'No', key: 'no', width: 5 },
    { header: 'Judul', key: 'title', width: 60 },
    { header: 'Tahun', key: 'year', width: 8 },
    { header: 'TS', key: 'ts', width: 7 },
    { header: 'Ketua', key: 'leader', width: 26 },
    { header: 'Anggota', key: 'members', width: 34 },
    { header: 'DTPS terlibat', key: 'dosen', width: 30 },
    { header: 'Skema', key: 'scheme', width: 26 },
    { header: 'Sumber Pembiayaan', key: 'source', width: 26 },
    { header: 'Dana', key: 'dana', width: 16, type: 'currency' },
  ]

  const tsNote = `TS = ${ts}, TS-1 = ${ts - 1}, TS-2 = ${ts - 2}. TS mengikuti akhir periode yang dipilih di SITRIA.`

  return [
    {
      name: 'Ringkasan DTPS',
      title: `Rekap LKPS — ${prodiName}`,
      info,
      columns: [
        { header: 'Indikator', key: 'label', width: 46 },
        { header: 'Nilai', key: 'val', width: 20, type: 'number' },
      ],
      rows: ratioRows.map(r => ({ label: r.label, val: r.currency ? `Rp ${Math.round(r.val).toLocaleString('id-ID')}` : r.val })),
      notes: [tsNote, 'Daftar DTPS lengkap ada di lembar "Daftar DTPS". Dosen lintas prodi ikut terhitung hanya bila dicentang di SITRIA.'],
    },
    {
      name: 'Daftar DTPS',
      title: `Daftar DTPS — ${prodiName}`,
      info,
      columns: [
        { header: 'No', key: 'no', width: 5 },
        { header: 'Nama Dosen', key: 'name', width: 32 },
        { header: 'Nama dengan Gelar', key: 'fullName', width: 46 },
        { header: 'Homebase', key: 'homebase', width: 24 },
        { header: 'Status', key: 'status', width: 14 },
        { header: 'Profil SINTA', key: 'sinta', width: 16 },
      ],
      rows: dtpsRows,
    },
    {
      name: 'Penelitian DTPS',
      title: 'Penelitian DTPS (format Tabel 3.b.1 LKPS)',
      info,
      columns: sourceCols,
      rows: resTbl.rows,
      totalRow: resTbl.total,
      notes: [tsNote, ...sourceNotes],
    },
    {
      name: 'PkM DTPS',
      title: 'PkM DTPS (format Tabel 3.b.2 LKPS)',
      info,
      columns: sourceCols,
      rows: svcTbl.rows,
      totalRow: svcTbl.total,
      notes: [tsNote, ...sourceNotes],
    },
    {
      name: 'Publikasi DTPS',
      title: 'Publikasi Ilmiah DTPS (format Tabel 3.b.3 LKPS)',
      info,
      columns: [{ header: 'No', key: 'no', width: 5 }, { header: 'Jenis Publikasi', key: 'label', width: 52 }, ...yearCols],
      rows: pubRows,
      totalRow: pubTotal,
      notes: [
        tsNote,
        'Baris yang kosong tidak tersedia di SINTA (jurnal tidak terakreditasi, jurnal internasional non-Scopus, seminar lokal/nasional, media massa) dan perlu diisi manual.',
        'Scopus tanpa kuartil dimasukkan ke "Seminar internasional" karena umumnya prosiding. Periksa di lembar Bukti Publikasi.',
      ],
    },
    {
      name: 'Luaran Lainnya',
      title: 'Luaran Penelitian/PkM Lainnya',
      info,
      columns: [{ header: 'No', key: 'no', width: 5 }, { header: 'Jenis Luaran', key: 'label', width: 40 }, ...yearCols],
      rows: luaranRows,
      notes: [
        tsNote,
        'HKI = gabungan SINTA dan PDDikti (judul sama dihitung sekali); tahun diambil dari PDDikti.',
        `${hkiNoYear} HKI tanpa tahun tidak masuk kolom TS; periksa di lembar Bukti HKI.`,
      ],
    },
    { name: 'Bukti Penelitian', title: 'Bukti: daftar judul penelitian DTPS', info, columns: actCols, rows: evidence(research, 'act') },
    { name: 'Bukti PkM', title: 'Bukti: daftar judul PkM DTPS', info, columns: actCols, rows: evidence(services, 'act') },
    {
      name: 'Bukti Publikasi',
      title: 'Bukti: daftar publikasi DTPS',
      info,
      columns: [
        { header: 'No', key: 'no', width: 5 },
        { header: 'Judul', key: 'title', width: 70 },
        { header: 'Tahun', key: 'year', width: 8 },
        { header: 'Jenis', key: 'cat', width: 40 },
        { header: 'Peringkat', key: 'rank', width: 14 },
        { header: 'DTPS', key: 'dosen', width: 34 },
      ],
      rows: evidence(pubs, 'pub'),
    },
    {
      name: 'Bukti HKI',
      title: 'Bukti: daftar HKI DTPS (semua tahun)',
      info,
      columns: [
        { header: 'No', key: 'no', width: 5 },
        { header: 'Judul', key: 'title', width: 70 },
        { header: 'Tahun', key: 'year', width: 8 },
        { header: 'TS', key: 'ts', width: 7 },
        { header: 'Jenis', key: 'jenis', width: 22 },
        { header: 'Sumber', key: 'sources', width: 16 },
        { header: 'DTPS', key: 'dosen', width: 34 },
      ],
      rows: [...hki.values()]
        .sort((a, b) => (b.year || '0').localeCompare(a.year || '0'))
        .map((h, i) => ({ no: i + 1, title: h.title, year: h.year, ts: inTs(h.year) ? ['TS-2', 'TS-1', 'TS'][yIdx(h.year)] : '', jenis: h.jenis || (h.category === 'hakCipta' ? 'Hak cipta' : h.category === 'paten' ? 'Paten' : 'Lainnya'), sources: h.sources, dosen: [...h.dosen].join('; ') })),
    },
  ]
}
