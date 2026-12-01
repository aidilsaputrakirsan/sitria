// Filter global SITRIA: cakupan (FSTI / jurusan / prodi) + periode.
//
// Disimpan di query URL agar terbawa antarhalaman, bertahan saat refresh,
// dan bisa dibagikan sebagai tautan:
//   ?prodi=sistem-informasi   (atau slug jurusan: jteib / jsad; kosong = semua FSTI)
//   &periode=ts5              (ts3 [default] | ts5 | all | 2024)
//
// TS mengikuti istilah borang akreditasi: TS = tahun berjalan, TS-1, TS-2, dst.

import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { prodiList, jurusanList } from '../data/prodi/index.js'

export const TS = new Date().getFullYear()
export const DEFAULT_PERIODE = 'ts3'
export const FILTER_KEYS = ['prodi', 'periode']

export function parsePeriode(key) {
  if (key === 'all') {
    return { key, from: null, to: null, label: 'Semua tahun', short: 'Semua tahun', years: null }
  }
  if (/^\d{4}$/.test(key || '')) {
    const y = Number(key)
    return { key, from: y, to: y, label: `Tahun ${y}`, short: String(y), years: 1 }
  }
  const n = key === 'ts5' ? 5 : 3
  const from = TS - (n - 1)
  return {
    key: n === 5 ? 'ts5' : 'ts3',
    from,
    to: TS,
    label: `${n} tahun terakhir (TS-${n - 1} s.d. TS: ${from}–${TS})`,
    short: `${from}–${TS}`,
    years: n,
  }
}

export const periodeOptions = [
  { value: 'ts3', label: `3 tahun terakhir · ${TS - 2}–${TS}` },
  { value: 'ts5', label: `5 tahun terakhir · ${TS - 4}–${TS}` },
  { value: 'all', label: 'Semua tahun (kumulatif)' },
  ...Array.from({ length: 8 }, (_, i) => TS - i).map(y => ({ value: String(y), label: `Tahun ${y}${y === TS ? ' (TS)' : ` (TS-${TS - y})`}` })),
]

export function useFilters() {
  const route = useRoute()
  const router = useRouter()

  function update(patch) {
    const query = { ...route.query }
    for (const [k, v] of Object.entries(patch)) {
      if (v === undefined || v === null || v === '') delete query[k]
      else query[k] = v
    }
    router.replace({ query })
  }

  // ---- Cakupan ----
  const scope = computed({
    get: () => {
      const v = route.query.prodi || ''
      const valid = v === '' || jurusanList.some(j => j.slug === v) || prodiList.some(p => p.slug === v && p.hasData)
      return valid ? v : ''
    },
    set: v => update({ prodi: v }),
  })

  const selectedJurusan = computed(() => jurusanList.find(j => j.slug === scope.value) || null)
  const selectedProdi = computed(() => prodiList.find(p => p.slug === scope.value) || null)

  /** Prodi tersinkron yang masuk cakupan. */
  const scopeProdi = computed(() => {
    const ready = prodiList.filter(p => p.hasData)
    if (selectedProdi.value) return [selectedProdi.value]
    if (selectedJurusan.value) return ready.filter(p => p.jurusanSlug === selectedJurusan.value.slug)
    return ready
  })
  const prodiNames = computed(() => new Set(scopeProdi.value.map(p => p.name)))
  const isAllScope = computed(() => scope.value === '')

  const scopeLabel = computed(() => {
    if (selectedProdi.value) return selectedProdi.value.name
    if (selectedJurusan.value) return `Jurusan ${selectedJurusan.value.short}`
    return 'Semua FSTI'
  })

  /**
   * Untuk tampilan yang butuh SATU prodi (DTPS, Pemetaan Roadmap, Pengajaran):
   * pakai prodi terpilih; jika cakupan masih jurusan/FSTI, pakai prodi pertama
   * dalam cakupan yang memenuhi `predicate`.
   */
  function singleProdi(predicate = () => true) {
    return computed(() => {
      if (selectedProdi.value) return predicate(selectedProdi.value) ? selectedProdi.value : null
      return scopeProdi.value.find(predicate) || null
    })
  }

  // ---- Periode ----
  const periodeKey = computed({
    get: () => route.query.periode || DEFAULT_PERIODE,
    set: v => update({ periode: v === DEFAULT_PERIODE ? '' : v }),
  })
  const periode = computed(() => parsePeriode(periodeKey.value))
  const isAllTime = computed(() => periode.value.from === null)

  /** true bila `year` masuk periode terpilih. Item tanpa tahun hanya ikut pada "Semua tahun". */
  function inPeriod(year) {
    const p = periode.value
    if (p.from === null) return true
    const y = parseInt(year)
    return !!y && y >= p.from && y <= p.to
  }

  return {
    scope, selectedJurusan, selectedProdi, scopeProdi, prodiNames, isAllScope, scopeLabel, singleProdi,
    periodeKey, periode, isAllTime, inPeriod,
  }
}
