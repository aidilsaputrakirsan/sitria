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
