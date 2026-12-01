// Penggabung data per dosen lintas sumber.
//   lecturers.json (config)  ──sintaId──▶ sinta_data / expertise_data
//                           ──pddiktiId─▶ pddikti_data / supervision_data
// Nama dipakai sebagai cadangan bila ID tidak ada.

import { prodiRegistry, prodiList } from './prodi/index.js'

export { normName } from '../utils/names.js'
import { normName } from '../utils/names.js'

const byIdOrName = (list, id, idKey, name) =>
  (id && list.find(x => String(x[idKey]) === String(id))) ||
  list.find(x => normName(x.name) === normName(name)) ||
  null

/** Semua dosen tersinkron (punya data SINTA), satu entri per SINTA ID. */
export function allLecturers() {
  const out = []
  const seen = new Set()
  for (const p of prodiList.filter(p => p.hasData)) {
    const reg = prodiRegistry[p.slug]
    for (const s of reg.sintaData?.lecturers || []) {
      const id = String(s.sintaId || '')
      if (!id || seen.has(id)) continue
      seen.add(id)
      out.push({ sintaId: id, name: s.name, photo: s.photo || null, prodi: p, sinta: s })
    }
  }
  return out.sort((a, b) => a.name.localeCompare(b.name))
}

/** Profil lengkap satu dosen, atau null bila SINTA ID tidak dikenal. */
export function getLecturer(sintaId) {
  const base = allLecturers().find(l => l.sintaId === String(sintaId))
  if (!base) return null
  const reg = prodiRegistry[base.prodi.slug]
  const config = byIdOrName(reg.config?.lecturers || [], sintaId, 'sintaId', base.name) || {}

  // PDDikti & bimbingan bisa tersimpan di prodi mana pun (homebase bisa berbeda)
  const all = key => prodiList.flatMap(p => prodiRegistry[p.slug]?.[key]?.lecturers || [])
  const pddikti = byIdOrName(all('pddiktiData'), config.pddiktiId, 'pddiktiId', base.name)
  const supervision = byIdOrName(all('supervisionData'), config.pddiktiId || pddikti?.pddiktiId, 'pddiktiId', base.name)
  // Daftar homebase per prodi (halaman prodi PDDikti): pendidikan, status, ikatan kerja
  let homebase = null
  for (const p of prodiList) {
    const hb = prodiRegistry[p.slug]?.pddiktiHomebase
    const row = (hb?.lecturers || []).find(x => normName(x.name) === normName(base.name) || normName(x.pddiktiName) === normName(base.name))
    if (row) { homebase = { ...row, prodi: p, semester: hb.metadata?.semester }; break }
  }
  const expertise = prodiList
    .flatMap(p => prodiRegistry[p.slug]?.expertiseData?.profiles || [])
    .find(x => String(x.id) === String(sintaId)) || null

  return { ...base, config, pddikti, supervision, expertise, homebase }
}

/** Nama dosen FSTI (ternormalisasi) → SINTA ID, untuk menautkan rekan kolaborasi. */
export function nameIndex() {
  const m = new Map()
  for (const l of allLecturers()) m.set(normName(l.name), l)
  return m
}
