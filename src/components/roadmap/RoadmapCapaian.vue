<template>
  <div class="space-y-6">
    <!-- Ringkasan -->
    <div v-if="isAllScope" class="grid grid-cols-1 gap-4 md:grid-cols-3">
      <div v-for="s in summaries" :key="s.year" class="card !p-5">
        <p class="text-xs font-semibold text-slate-500">{{ s.label }}</p>
        <p class="mt-2 flex items-baseline gap-1.5">
          <span class="text-3xl font-black tabular-nums text-slate-900">{{ s.achieved }}</span>
          <span class="text-sm font-semibold text-slate-500">dari {{ s.total }} indikator tercapai</span>
        </p>
        <div class="mt-3 flex gap-1" aria-hidden="true">
          <span v-for="r in s.cells" :key="r.key" class="h-1.5 flex-1 rounded-full" :class="r.achieved ? 'bg-emerald-500' : r.pct >= 75 ? 'bg-amber-400' : 'bg-rose-300'" />
        </div>
        <p class="mt-2 text-xs leading-snug text-slate-500">{{ s.hint }}</p>
      </div>
      <div class="card !p-5">
        <p class="text-xs font-semibold text-slate-500">Paling jauh dari target {{ lastDone }}</p>
        <ul class="mt-2 space-y-1.5">
          <li v-for="g in gaps" :key="g.key" class="flex items-center justify-between gap-3 text-sm">
            <span class="min-w-0 truncate text-slate-700">{{ g.short }}</span>
            <span class="shrink-0 tabular-nums font-bold text-rose-700">{{ g.pct }}%</span>
          </li>
          <li v-if="!gaps.length" class="text-sm text-emerald-700">Semua indikator {{ lastDone }} tercapai.</li>
        </ul>
      </div>
    </div>
    <p v-else class="rounded-xl border border-indigo-100 bg-indigo-50/60 px-4 py-3 text-sm leading-relaxed text-slate-600">
      Target pada Tabel 5 berlaku untuk <strong class="text-slate-900">tingkat fakultas</strong>. Untuk {{ scopeLabel }}
      ditampilkan realisasinya dan porsinya terhadap seluruh luaran FSTI pada tahun yang sama.
      <button type="button" class="font-semibold text-blue-700 hover:underline" @click="scope = ''">Lihat seluruh FSTI</button>
    </p>

    <!-- Tabel realisasi vs target -->
    <section class="card !p-0 overflow-hidden">
      <div class="flex flex-wrap items-start justify-between gap-3 p-5 pb-4">
        <div>
          <h2 class="text-lg font-black text-slate-900">Realisasi vs target luaran</h2>
          <p class="mt-0.5 text-xs text-slate-500">
            {{ doc.kpiSource }} · {{ scopeLabel }} · <template v-if="isAllScope">angka = realisasi / target · </template>klik angka untuk melihat daftar luarannya
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <router-link
            :to="{ name: 'Asisten', query: { ...$route.query, q: `Analisis capaian target luaran Roadmap FSTI untuk ${scopeLabel} dan beri rekomendasi konkret untuk menutup indikator yang masih jauh dari target.` } }"
            class="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-violet-200 hover:text-violet-700"
          >
            <Icon name="brain" class="h-4 w-4" /> Tanya TRIA
          </router-link>
          <ExportButton :action="exportExcel" />
        </div>
      </div>
      <div class="overflow-x-auto">
        <table class="table-sticky-first w-full min-w-[760px] text-sm">
          <thead>
            <tr class="border-y border-slate-100 bg-slate-50/70 text-left text-xs font-semibold text-slate-500">
              <th scope="col" class="px-5 py-2.5">Indikator</th>
              <th v-for="y in years" :key="y" scope="col" class="px-3 py-2.5 text-right" :class="y === TS && 'text-blue-700'">
                {{ y }}<span v-if="y === TS" class="ml-1 font-medium">(berjalan)</span>
              </th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="r in rows" :key="r.key" class="align-top">
              <th scope="row" class="px-5 py-3 text-left font-normal">
                <span class="block font-semibold text-slate-800">{{ r.label }}</span>
                <span class="text-[11px] font-semibold text-slate-500">{{ r.aspect }}</span>
              </th>
              <td v-for="c in r.cells" :key="c.year" class="px-3 py-3 text-right" :class="c.year === TS && 'bg-blue-50/40'">
                <span v-if="c.status === 'upcoming'" class="text-xs text-slate-500">
                  <template v-if="c.target !== null">target {{ c.target }}</template><template v-else>–</template>
                </span>
                <button
                  v-else
                  type="button"
                  class="group inline-flex w-full flex-col items-end rounded-lg px-1.5 py-1 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                  :aria-label="`${r.label} ${c.year}: ${c.actual}${c.target !== null ? ' dari target ' + c.target : ''}. Lihat daftar`"
                  @click="openCell(r, c)"
                >
                  <span class="tabular-nums">
                    <strong class="text-base font-black" :class="valueClass(c)">{{ c.actual }}</strong>
                    <span v-if="c.target !== null" class="text-xs text-slate-500"> / {{ c.target }}</span>
                  </span>
                  <span v-if="c.target !== null" class="mt-1 block h-1 w-16 overflow-hidden rounded-full bg-slate-100">
                    <span class="block h-full rounded-full" :class="barClass(c)" :style="{ width: Math.min(c.pct, 100) + '%' }" />
                  </span>
                  <span v-else-if="c.share !== null" class="whitespace-nowrap text-[11px] text-slate-500">{{ c.share }}% dari FSTI</span>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-100 px-5 py-3 text-[11px] text-slate-500">
        <span class="inline-flex items-center gap-1.5"><span class="h-2 w-2 rounded-full bg-emerald-500" />tercapai</span>
        <span class="inline-flex items-center gap-1.5"><span class="h-2 w-2 rounded-full bg-amber-400" />≥ 75% target</span>
        <span class="inline-flex items-center gap-1.5"><span class="h-2 w-2 rounded-full bg-rose-400" />&lt; 75% target</span>
        <span class="inline-flex items-center gap-1.5"><span class="h-2 w-2 rounded-full bg-blue-500" />tahun berjalan (data belum lengkap)</span>
        <span>Tabel selalu menampilkan masa roadmap {{ years[0] }}–{{ years[years.length - 1] }}; filter periode tidak dipakai di tab ini.</span>
      </div>
    </section>

    <details class="card !p-5 group">
      <summary class="cursor-pointer list-none text-sm font-bold text-slate-800">
        <span class="inline-flex items-center gap-2"><Icon name="info" class="h-4 w-4 text-slate-500" /> Cara realisasi dihitung</span>
      </summary>
      <ul class="mt-3 space-y-2 text-xs leading-relaxed text-slate-600">
        <li v-for="r in rows" :key="r.key"><strong class="text-slate-800">{{ r.label }}:</strong> {{ r.rule }}</li>
        <li>Satu karya yang ditulis beberapa dosen FSTI dihitung sekali (DOI sama, atau judul + tahun sama). Tahun = tahun terbit/pencatatan.</li>
        <li>Sumber tidak selalu lengkap: jurnal nasional tanpa peringkat SINTA dan karya yang belum tercatat di SINTA/OpenAlex tidak terhitung. Pemisahan luaran penelitian vs PkM adalah perkiraan dari nama jurnal/judul.</li>
      </ul>
    </details>

    <SideDrawer :open="!!active" :title="active ? `${active.row.label} · ${active.cell.year}` : ''" :subtitle="drawerSubtitle" @close="active = null">
      <ul class="divide-y divide-slate-100">
        <li v-for="(o, i) in activeItems" :key="i" class="py-3">
          <p class="text-sm font-medium text-slate-800">{{ readableTitle(o.title) }}</p>
          <p class="mt-1 text-xs text-slate-500">{{ [o.venue, o.detail, o.prodi.join(', ')].filter(Boolean).join(' · ') }}</p>
          <p v-if="o.people.length" class="mt-0.5 text-xs text-slate-500">{{ o.people.join(', ') }}</p>
        </li>
        <li v-if="!activeItems.length" class="py-8 text-center text-sm text-slate-500">Belum ada luaran yang tercatat.</li>
      </ul>
      <template #footer>
        <p class="text-[11px] leading-relaxed text-slate-500">{{ active?.row.rule }}</p>
      </template>
    </SideDrawer>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { prodiRegistry, prodiList } from '../../data/prodi/index.js'
import { useFilters, TS } from '../../composables/useFilters.js'
import { collectOutputs, kpiTable, kpiYearSummary, readableTitle } from '../../lib/roadmap.js'
import { downloadWorkbook, standardInfo, safeFilename } from '../../utils/exportExcel.js'
import Icon from '../ui/Icon.vue'
import ExportButton from '../ui/ExportButton.vue'
import SideDrawer from '../ui/SideDrawer.vue'

const props = defineProps({ doc: { type: Object, required: true } })
const { scope, scopeProdi, scopeLabel, isAllScope } = useFilters()

const readyProdi = computed(() => prodiList.filter(p => p.hasData))
const fstiOutputs = computed(() => collectOutputs(prodiRegistry, readyProdi.value))
const outputs = computed(() => (isAllScope.value ? fstiOutputs.value : collectOutputs(prodiRegistry, scopeProdi.value)))

const years = computed(() => Object.keys(props.doc.kpiTargets[0]?.targets || {}).map(Number))
const rows = computed(() => kpiTable(props.doc.kpiTargets, outputs.value, {
  ts: TS, withTarget: isAllScope.value, fstiOutputs: fstiOutputs.value,
}))

// Tahun terakhir yang sudah selesai (TS-1) dan tahun berjalan
const lastDone = computed(() => years.value.filter(y => y < TS).pop() ?? null)
const summaries = computed(() => {
  const list = []
  for (const [year, label, hint] of [
    [lastDone.value, `Tahun ${lastDone.value} (TS-1)`, 'Tahun penuh terakhir. Angka bisa masih bertambah bila ada luaran yang terlambat tercatat.'],
    [TS, `Tahun berjalan ${TS}`, 'Tahun belum selesai dan pencatatan SINTA/OpenAlex berjeda, jadi wajar bila masih di bawah target.'],
  ]) {
    if (!year || !years.value.includes(year)) continue
    const s = kpiYearSummary(rows.value, year)
    list.push({ ...s, label, hint, cells: rows.value.map(r => ({ key: r.key, ...r.cells.find(c => c.year === year) })) })
  }
  return list
})

const SHORT = { jurnalNasional: 'Jurnal nasional', jurnalInternasional: 'Jurnal internasional', prosidingInternasional: 'Prosiding internasional', prosidingNasional: 'Prosiding nasional', pkmJurnalNasional: 'PkM di jurnal nasional', pkmProsidingNasional: 'PkM di prosiding nasional', hki: 'HKI', buku: 'Buku' }
const gaps = computed(() => rows.value
  .map(r => ({ key: r.key, short: SHORT[r.key] || r.label, ...r.cells.find(c => c.year === lastDone.value) }))
  .filter(c => c.pct !== null && c.pct !== undefined && !c.achieved)
  .sort((a, b) => a.pct - b.pct)
  .slice(0, 4))

const valueClass = c => (c.status === 'running' ? 'text-blue-700' : c.target === null ? 'text-slate-900' : c.achieved ? 'text-emerald-700' : c.pct >= 75 ? 'text-amber-700' : 'text-rose-700')
const barClass = c => (c.status === 'running' ? 'bg-blue-500' : c.achieved ? 'bg-emerald-500' : c.pct >= 75 ? 'bg-amber-400' : 'bg-rose-400')

// ── Drawer bukti ──
const active = ref(null)
function openCell(row, cell) { active.value = { row, cell } }
const activeItems = computed(() => !active.value ? [] : outputs.value
  .filter(o => o.kpi === active.value.row.key && o.year === active.value.cell.year)
  .sort((a, b) => a.title.localeCompare(b.title)))
const drawerSubtitle = computed(() => {
  if (!active.value) return ''
  const c = active.value.cell
  return `${activeItems.value.length} luaran · ${scopeLabel.value}${c.target !== null ? ` · target ${c.target}` : ''}`
})

// ── Ekspor ──
async function exportExcel() {
  const ys = years.value
  const cols = [{ header: 'Aspek', key: 'aspect', width: 16 }, { header: 'Indikator', key: 'label', width: 40 }]
  for (const y of ys) {
    if (isAllScope.value) cols.push({ header: `Target ${y}`, key: `t${y}`, width: 10, type: 'number' })
    cols.push({ header: `Realisasi ${y}`, key: `a${y}`, width: 11, type: 'number' })
  }
  const tableRows = rows.value.map(r => {
    const row = { aspect: r.aspect, label: r.label }
    for (const c of r.cells) { row[`t${c.year}`] = c.target ?? ''; row[`a${c.year}`] = c.actual ?? '' }
    return row
  })
  const LABEL = Object.fromEntries(rows.value.map(r => [r.key, r.label]))
  const evidence = outputs.value
    .filter(o => o.year && o.year >= ys[0] && o.year <= TS)
    .sort((a, b) => a.kpi.localeCompare(b.kpi) || a.year - b.year || a.title.localeCompare(b.title))
  const info = standardInfo({ scope: scopeLabel.value, periode: `Masa roadmap ${ys[0]}–${ys[ys.length - 1]} (${TS} = tahun berjalan)`, source: 'SINTA + OpenAlex + PDDikti', key: 'publications' })
  await downloadWorkbook(safeFilename(`Capaian_Roadmap_FSTI_${scopeLabel.value}`), [
    {
      name: 'Target vs Realisasi',
      title: `Target luaran Roadmap FSTI vs realisasi — ${scopeLabel.value}`,
      info: [...info, `Acuan target: ${props.doc.metadata?.title || 'Roadmap FSTI'} ${props.doc.kpiSource || ''}`],
      columns: cols,
      rows: tableRows,
      notes: rows.value.map(r => `${r.label}: ${r.rule}`),
    },
    {
      name: 'Bukti Luaran',
      title: `Daftar luaran yang dihitung — ${scopeLabel.value}`,
      info,
      columns: [
        { header: 'Indikator', key: 'kpi', width: 30 },
        { header: 'Tahun', key: 'year', width: 8, type: 'number' },
        { header: 'Judul', key: 'title', width: 70 },
        { header: 'Terbitan / jenis', key: 'venue', width: 36 },
        { header: 'Peringkat / sumber', key: 'detail', width: 16 },
        { header: 'Prodi', key: 'prodi', width: 14 },
        { header: 'Dosen FSTI', key: 'people', width: 40 },
      ],
      rows: evidence.map(o => ({ kpi: LABEL[o.kpi], year: o.year, title: o.title, venue: o.venue, detail: o.detail, prodi: o.prodi.join(', '), people: o.people.join('; ') })),
    },
  ])
}
</script>
