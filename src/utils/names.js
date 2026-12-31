// Normalisasi nama dosen untuk pencocokan lintas sumber (SITRIA, SINTA, PDDikti).
const MUHAMMAD = new Set(['m', 'muh', 'moh', 'mhd', 'muhamad', 'muhammad', 'mohammad', 'mohamad', 'mochammad',
  'mochamad', 'muchammad', 'muchamad', 'mohammed', 'muhammed'])

// Samakan dengan norm_name() di scripts/build_lecturers_from_fsti.py
export const normName = s => (s || '')
  .replace(/,.*$/, '')                                        // gelar di belakang koma
  .replace(/(\s+[A-Za-z]{1,5}\.([A-Za-z]{1,5}\.?)*)+\s*$/, '') // gelar tanpa koma, mis. "Nama S.Si. M.Si."
  .toLowerCase()
  .replace(/\b(prof|dr|ir|drs|dra|eng)\b\.?/g, ' ')
  .normalize('NFKD').replace(/[^a-z\s]/g, ' ')
  .replace(/\s+/g, ' ')
  .trim()
  .split(' ')
  .map((w, i) => (i === 0 && MUHAMMAD.has(w) ? 'muhammad' : w))
  .filter((w, i, a) => !(w.length === 1 && i === a.length - 1 && a.length > 1))
  .join(' ')

// ---------------------------------------------------------------------------
// Nama untuk TAMPILAN: tanpa gelar, kapitalisasi rapi. Sumber data menulis nama berbeda-beda
// ("Darmansyah, S.Si., M.Ti." / "DARMANSYAH" / "Ir. Riovan Styx Roring, S.T."), jadi semua nama
// diseragamkan saat data dimuat (lihat applyDisplayNames di src/data/prodi/index.js).
// Inisial nama satu huruf ("Alif S.") dipertahankan; yang dibuang hanya token gelar.
const PREFIX_TITLES = /^(prof|dr|ir|drs|dra|eng|hj?)\.?$/i
const isDegree = t => /\./.test(t) && (/\.[A-Za-z]/.test(t) || t.replace(/\./g, '').length >= 2) && t.replace(/\./g, '').length <= 7

export function displayName(raw) {
  if (!raw) return raw
  let n = String(raw).split(',')[0].trim()           // gelar di belakang koma
  let words = n.split(/\s+/)
  while (words.length > 1 && isDegree(words[words.length - 1])) words.pop()   // "Nama S.Si. M.Si."
  while (words.length > 1 && PREFIX_TITLES.test(words[0])) words.shift()      // "Dr. Eng. Nama"
  n = words.join(' ')
  if (n === n.toUpperCase()) {                         // "DARMANSYAH" -> "Darmansyah"
    n = n.toLowerCase().replace(/(^|[\s'-])([a-z])/g, (m, a, b) => a + b.toUpperCase())
  }
  return n
}

// Scraper SINTA kadang menempelkan nama skema ke nama ketua, mis.
// "Dwi Nur Amalia PENILAIAN INTERNAL ( RKS )". Dibersihkan agar pencocokan DTPS benar.
// Varian lain: "Nama PENELITIAN", "Nama INSTITUSI", "Nama MANDIRI ( PMK )". Nama ditulis huruf
// campuran sedangkan sisa skema KAPITAL, jadi nama dipotong mulai kata KAPITAL pertama
// (sama dengan clean_leader() di scripts/build_roadmap_mapping.py). Nama yang seluruhnya KAPITAL dibiarkan.
const LEADER_NOISE = /\s+(PENILAIAN\s+)?(INTERNAL|EKSTERNAL|EXTERNAL|BIMA|SIMLITABMAS)\b.*$/
export function cleanLeader(name) {
  const n = name.replace(LEADER_NOISE, '').trim()
  const words = n.split(/\s+/)
  const caps = words.map(w => { const c = w.replace(/[^A-Za-z]/g, ''); return c.length >= 3 && c === c.toUpperCase() })
  for (let i = 1; i < words.length; i++) {
    if (caps[i] && !caps.slice(0, i).some(Boolean)) return words.slice(0, i).join(' ')
  }
  return n
}
