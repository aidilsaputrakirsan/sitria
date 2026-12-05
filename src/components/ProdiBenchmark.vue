<template>
  <section v-if="rows.length > 1" class="card !p-0 overflow-hidden">
    <div class="flex flex-wrap items-start justify-between gap-3 p-5 pb-4">
      <div>
        <h2 class="text-lg font-black text-slate-900">Perbandingan Antar-Prodi</h2>
        <p class="mt-0.5 text-xs text-slate-500">
          {{ scopeLabel }} · {{ periode.short }} · klik judul kolom untuk mengurutkan, klik nama prodi untuk memfokuskan cakupan
        </p>
      </div>
      <ExportButton label="Unduh matriks (Excel)" :action="exportExcel" />
    </div>

    <div class="overflow-x-auto">
      <!-- ui-lint-allow-table: matriks dengan kolom sticky sendiri -->
      <table class="w-full min-w-[820px] text-sm">
        <thead>
          <tr class="border-y border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
            <th class="sticky left-0 z-10 bg-slate-50 px-5 py-3 text-left">
              <button type="button" class="inline-flex items-center gap-1 hover:text-slate-900" @click="toggleSort('name')">
                Program Studi <span class="text-[10px]">{{ sortMark('name') }}</span>
              </button>
            </th>
            <th v-for="col in numCols" :key="col.key" class="px-3 py-3 text-right">
              <button type="button" class="inline-flex items-center justify-end gap-1 hover:text-slate-900" @click="toggleSort(col.key)">
                {{ col.label }} <span class="text-[10px]">{{ sortMark(col.key) }}</span>
              </button>
            </th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          <tr v-for="r in sorted" :key="r.slug" class="group hover:bg-slate-50/80">
            <td class="sticky left-0 z-10 bg-white group-hover:bg-slate-50 px-5 py-3 shadow-[2px_0_4px_-2px_rgba(15,23,42,0.06)]">
              <button
                type="button"
                class="text-left font-semibold text-slate-800 hover:text-blue-700 hover:underline"
                @click="scope = r.slug"
              >{{ r.name }}</button>
              <p class="text-[11px] text-slate-500">{{ r.jurusanShort }}</p>
            </td>
            <td class="px-3 py-3 text-right tabular-nums text-slate-700">{{ r.dosen }}</td>
            <td class="px-3 py-3 text-right tabular-nums">
              <span class="font-semibold text-slate-800">{{ r.pubs }}</span>
              <span class="block text-[11px] text-slate-500">{{ r.pubsPerDosen.toFixed(1) }}/dsn</span>
            </td>
            <td class="px-3 py-3 text-right tabular-nums">
              <span class="font-semibold text-indigo-700">{{ r.scopusTop }}</span>
              <span class="block text-[11px] text-slate-500">dari {{ r.scopus }} Scopus</span>
            </td>
            <td class="px-3 py-3 text-right tabular-nums">
              <span class="font-semibold text-slate-800">{{ r.research }}</span>
              <span class="block text-[11px] text-slate-500">{{ r.resPerDosen.toFixed(1) }}/dsn</span>
            </td>
            <td class="px-3 py-3 text-right tabular-nums">
              <span class="font-semibold text-slate-800">{{ r.service }}</span>
              <span class="block text-[11px] text-slate-500">{{ r.pkmActivePct }}% dosen aktif</span>
            </td>
            <td class="px-3 py-3 text-right tabular-nums">
              <span class="font-semibold text-slate-800">{{ formatCurrencyShort(r.funding) }}</span>
              <span class="block text-[11px] text-slate-500">{{ formatCurrencyShort(r.fundingPerDosen) }}/dsn</span>
            </td>
            <td class="px-3 py-3 text-right tabular-nums">
              <span
                class="inline-flex rounded-md px-2 py-0.5 text-xs font-bold"
                :class="r.roadmapPct >= 75 ? 'bg-emerald-50 text-emerald-700' : r.roadmapPct >= 50 ? 'bg-amber-50 text-amber-800' : 'bg-slate-100 text-slate-600'"
              >{{ r.roadmapTotal ? `${r.roadmapPct}%` : '–' }}</span>
              <span v-if="r.roadmapTotal" class="block text-[11px] text-slate-500">{{ r.roadmapMapped }}/{{ r.roadmapTotal }}</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue'
import { prodiRegistry, jurusanList } from '../data/prodi/index.js'
import { useFilters } from '../composables/useFilters.js'
import { mergeMappings, countByPillar } from '../lib/roadmap.js'
import { formatCurrencyShort } from '../utils/format.js'
import { downloadWorkbook, standardInfo, safeFilename } from '../utils/exportExcel.js'
import ExportButton from './ui/ExportButton.vue'

const { scope, scopeProdi, scopeLabel, periode, isAllTime, inPeriod } = useFilters()

const sortKey = ref('fundingPerDosen')
const sortDir = ref('desc')

const numCols = [
  { key: 'dosen', label: 'Dosen' },
  { key: 'pubsPerDosen', label: 'Publikasi' },
  { key: 'scopusTop', label: 'Scopus Q1–Q2' },
  { key: 'resPerDosen', label: 'Penelitian' },
  { key: 'pkmActivePct', label: 'Pengabdian' },
  { key: 'fundingPerDosen', label: 'Pendanaan' },
  { key: 'roadmapPct', label: 'Roadmap FSTI' },
]

function toggleSort(key) {
  if (sortKey.value === key) sortDir.value = sortDir.value === 'desc' ? 'asc' : 'desc'
  else {
    sortKey.value = key
    sortDir.value = key === 'name' ? 'asc' : 'desc'
  }
}
const sortMark = key => (sortKey.value !== key ? '' : sortDir.value === 'desc' ? '▼' : '▲')

const jurusanShortBySlug = Object.fromEntries(jurusanList.map(j => [j.slug, j.short]))

const rows = computed(() => scopeProdi.value.map(p => {
  const d = prodiRegistry[p.slug]
  const lecturers = d?.sintaData?.lecturers || []
  const dosen = lecturers.length || p.lecturerCount || 0

  const resMap = new Map()
  const svcMap = new Map()
  let scopus = 0
  let scopusTop = 0
  let sinta = 0
  let activePkm = 0

  lecturers.forEach(l => {
    const res = (l.research || []).filter(r => inPeriod(r.year))
    const svc = (l.services || []).filter(r => inPeriod(r.year))
    res.forEach(r => { if (r.title) resMap.set(`${r.title}|${r.year || ''}`, r.fundingAmount || 0) })
    svc.forEach(r => { if (r.title) svcMap.set(`${r.title}|${r.year || ''}`, r.fundingAmount || 0) })
    if (isAllTime.value ? (l.servicesTotal || l.services?.length || 0) > 0 : svc.length > 0) activePkm++

    const sc = l.documents?.scopus || {}
    const si = l.documents?.sinta || {}
    if (isAllTime.value || !sc.scopusList) {
      scopus += sc.total || 0
      scopusTop += (sc.q1 || 0) + (sc.q2 || 0)
    } else {
      const list = sc.scopusList.filter(x => inPeriod(x.year))
      scopus += list.length
      scopusTop += list.filter(x => ['Q1', 'Q2'].includes((x.q || '').toUpperCase())).length
    }
    if (isAllTime.value || !si.sintaList) {
      sinta += si.total || 0
    } else {
      sinta += si.sintaList.filter(x => inPeriod(x.year)).length
    }
  })

  const sum = m => [...m.values()].reduce((a, b) => a + b, 0)
  const research = resMap.size
  const service = svcMap.size
  const funding = sum(resMap) + sum(svcMap)
  const pubs = scopus + sinta

  const m = mergeMappings(prodiRegistry, [p], 'research', 'FSTI')
  const rc = m ? countByPillar(m.items.filter(it => inPeriod(it.year)), m.pillars) : null
  const roadmapMapped = rc?.mapped || 0
  const roadmapTotal = rc?.total || 0
  const roadmapPct = roadmapTotal ? Math.round((roadmapMapped / roadmapTotal) * 100) : 0

  return {
    slug: p.slug,
    name: p.name,
    jurusanShort: jurusanShortBySlug[p.jurusanSlug] || '',
    dosen,
    pubs,
    pubsPerDosen: dosen ? pubs / dosen : 0,
    scopus,
    scopusTop,
    research,
    resPerDosen: dosen ? research / dosen : 0,
    service,
    pkmActivePct: dosen ? Math.round((activePkm / dosen) * 100) : 0,
    funding,
    fundingPerDosen: dosen ? funding / dosen : 0,
    roadmapMapped,
    roadmapTotal,
    roadmapPct,
  }
}))

const sorted = computed(() => {
  const k = sortKey.value
  const dir = sortDir.value === 'asc' ? 1 : -1
  return [...rows.value].sort((a, b) => {
    if (k === 'name') return a.name.localeCompare(b.name) * dir
    return ((a[k] || 0) - (b[k] || 0)) * dir
  })
})

async function exportExcel() {
  const info = standardInfo({ scope: scopeLabel.value, periode: periode.value.label })
  await downloadWorkbook(safeFilename(`Perbandingan_Prodi_${scopeLabel.value}_${periode.value.short}`), [
    {
      name: 'Perbandingan Prodi',
      title: `Matriks Perbandingan Antar-Prodi — ${scopeLabel.value}`,
      info,
      columns: [
        { header: 'Program Studi', key: 'name', width: 26 },
        { header: 'Jurusan', key: 'jurusanShort', width: 10 },
        { header: 'Dosen', key: 'dosen', width: 8, type: 'number' },
        { header: 'Publikasi (Scopus+SINTA)', key: 'pubs', width: 16, type: 'number' },
        { header: 'Publikasi/Dosen', key: 'pubsPerDosen', width: 14, type: 'number' },
        { header: 'Scopus Q1–Q2', key: 'scopusTop', width: 12, type: 'number' },
        { header: 'Penelitian', key: 'research', width: 11, type: 'number' },
        { header: 'Penelitian/Dosen', key: 'resPerDosen', width: 15, type: 'number' },
        { header: 'Pengabdian', key: 'service', width: 11, type: 'number' },
        { header: 'Dosen Aktif PkM (%)', key: 'pkmActivePct', width: 16, type: 'number' },
        { header: 'Total Pendanaan', key: 'funding', width: 18, type: 'currency' },
        { header: 'Dana/Dosen', key: 'fundingPerDosen', width: 18, type: 'currency' },
        { header: 'Cakupan Roadmap (%)', key: 'roadmapPct', width: 16, type: 'number' },
      ],
      rows: sorted.value.map(r => ({
        ...r,
        pubsPerDosen: Number(r.pubsPerDosen.toFixed(2)),
        resPerDosen: Number(r.resPerDosen.toFixed(2)),
      })),
    },
  ])
}
</script>
