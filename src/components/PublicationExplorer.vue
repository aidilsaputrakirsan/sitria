<template>
  <div class="space-y-6">
    <!-- Belum ada data -->
    <div v-if="!hasData" class="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
      <IconTile name="book" color="#4f46e5" size="xl" class="mx-auto mb-4" />
      <p class="font-semibold text-slate-700">Data publikasi gabungan belum tersedia untuk cakupan ini</p>
      <p class="mt-1 text-sm text-slate-500">Jalankan <code class="rounded bg-slate-100 px-1.5 py-0.5 text-xs">python scripts/openalex_sync.py</code> lalu <code class="rounded bg-slate-100 px-1.5 py-0.5 text-xs">npm run upload-data</code>.</p>
    </div>

    <template v-else>
      <!-- KPI -->
      <div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard label="Karya unik" :value="kpi.total" accent="#4f46e5" :icon="icons.book"
                 :hint="`${scopeLabel} · ${periode.short} · tanpa duplikat antar-sumber`" />
        <KpiCard label="Terverifikasi ≥2 sumber" :value="kpi.verified" :icon="icons.check" accent="#059669"
                 :hint="`${pct(kpi.verified, kpi.total)} tercatat di SINTA dan OpenAlex`" />
        <KpiCard label="Open access" :value="kpi.oa" :icon="icons.external" accent="#0891b2"
                 :hint="`${pct(kpi.oa, kpi.withOa)} dari karya yang terindeks OpenAlex`" />
        <KpiCard label="Belum tercatat di SINTA" :value="kpi.onlyOa" :icon="icons.alert" accent="#d97706"
                 hint="Ada di OpenAlex, belum masuk profil SINTA dosen" />
      </div>

      <!-- Cakupan sumber -->
      <div class="card">
        <div class="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 class="text-sm font-bold text-slate-800">Karya ditemukan di sumber mana?</h3>
            <p class="text-xs text-slate-500">Satu karya bisa tercatat di beberapa sumber; angka tidak dijumlahkan.</p>
          </div>
          <button
            v-if="sourceFilter"
            type="button"
            class="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            @click="sourceFilter = ''"
          >
            <Icon name="close" class="h-3.5 w-3.5" /> Hapus filter sumber
          </button>
        </div>
        <ul class="space-y-2.5">
          <li v-for="s in sourceBars" :key="s.key">
            <button
              type="button"
              class="group grid w-full grid-cols-[7.5rem_1fr_3.5rem] items-center gap-3 rounded-lg px-1 py-0.5 text-left"
              :aria-pressed="sourceFilter === s.key"
              :aria-label="`Tampilkan hanya karya dari ${s.label} (${s.count})`"
              @click="sourceFilter = sourceFilter === s.key ? '' : s.key"
            >
              <span class="flex items-center gap-2 text-xs font-semibold" :class="sourceFilter && sourceFilter !== s.key ? 'text-slate-400' : 'text-slate-700'">
                <span class="h-2.5 w-2.5 rounded-full" :style="{ background: s.color }" />{{ s.label }}
              </span>
              <span class="h-2.5 overflow-hidden rounded-full bg-slate-100">
                <span
                  class="block h-full rounded-full transition-[width,opacity] duration-500"
                  :style="{ width: `${(s.count / maxSource) * 100}%`, background: s.color, opacity: sourceFilter && sourceFilter !== s.key ? 0.3 : 1 }"
                />
              </span>
              <span class="text-right text-xs font-bold tabular-nums text-slate-700">{{ formatNumber(s.count) }}</span>
            </button>
          </li>
        </ul>
      </div>

      <!-- Daftar karya -->
      <div class="card space-y-4">
        <div class="flex flex-wrap items-center gap-2">
          <div class="relative min-w-[14rem] flex-1">
            <Icon name="search" class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              v-model="query"
              type="search"
              placeholder="Cari judul, jurnal, topik, atau nama dosen…"
              aria-label="Cari publikasi"
              class="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-800 placeholder-slate-400 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>
          <div class="flex flex-wrap gap-1.5" role="group" aria-label="Saring karya">
            <button
              v-for="c in chips"
              :key="c.key"
              type="button"
              class="rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors"
              :class="chip === c.key ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900'"
              :aria-pressed="chip === c.key"
              @click="chip = c.key"
            >
              {{ c.label }} <span class="tabular-nums opacity-80">{{ c.count }}</span>
            </button>
          </div>
          <label class="ml-auto flex items-center gap-2 text-xs text-slate-500">
            Urutkan
            <select v-model="sort" class="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-700">
              <option value="year">Terbaru</option>
              <option value="cited">Sitasi OpenAlex</option>
              <option value="title">Judul A–Z</option>
            </select>
          </label>
          <ExportButton :label="`Unduh ${filtered.length} karya`" :action="exportExcel" />
        </div>

        <p v-if="chip === 'onlyOa'" class="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
          <Icon name="info" class="mt-0.5 h-4 w-4 shrink-0" />
          Karya ini terindeks OpenAlex dengan afiliasi ITK tetapi belum muncul di profil SINTA dosen.
          Akreditasi memakai data SINTA, jadi dosen terkait bisa menyinkronkan profil Google Scholar / Garuda / Scopus-nya di SINTA.
        </p>

        <p class="text-xs text-slate-500">{{ formatNumber(filtered.length) }} karya</p>

        <ul class="divide-y divide-slate-100">
          <li v-for="w in visible" :key="w.key" class="py-3.5">
            <div class="flex items-start gap-3">
              <div class="min-w-0 flex-1">
                <p class="text-sm font-semibold leading-snug text-slate-800">{{ w.title }}</p>
                <p class="mt-1 text-xs text-slate-500">
                  <span class="font-semibold tabular-nums text-slate-600">{{ w.year || 'Tanpa tahun' }}</span>
                  <template v-if="w.venue"> · <span class="italic">{{ w.venue }}</span></template>
                  <template v-if="w.topic"> · {{ w.topic }}</template>
                </p>
                <p class="mt-1 text-xs text-slate-600">
                  <template v-for="(a, i) in w.authorList" :key="a.sintaId">
                    <span v-if="i" class="text-slate-400">, </span>
                    <router-link
                      :to="{ name: 'DosenProfil', params: { sintaId: a.sintaId } }"
                      class="font-medium hover:text-blue-700 hover:underline"
                    >{{ a.name }}</router-link>
                  </template>
                  <span v-if="w.authorCount > w.authorList.length" class="text-slate-400"> · {{ w.authorCount }} penulis</span>
                </p>
                <div class="mt-2 flex flex-wrap items-center gap-1.5">
                  <span
                    v-for="s in w.sources"
                    :key="s"
                    class="rounded-md px-1.5 py-0.5 text-[11px] font-semibold"
                    :style="{ background: SOURCES[s].color + '18', color: SOURCES[s].ink }"
                  >{{ SOURCES[s].label }}</span>
                  <span v-for="c in w.categories.filter(c => /Q\d|S\d/.test(c))" :key="c" class="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600">{{ c.replace('Scopus ', '').replace('SINTA ', '') }}</span>
                  <span v-if="w.isOa" class="rounded-md bg-cyan-50 px-1.5 py-0.5 text-[11px] font-semibold text-cyan-800">Open access</span>
                  <span v-if="w.international" class="rounded-md bg-violet-50 px-1.5 py-0.5 text-[11px] font-semibold text-violet-800" :title="w.countries.join(', ')">Kolaborasi internasional</span>
                </div>
              </div>
              <div class="flex shrink-0 flex-col items-end gap-1.5">
                <span v-if="w.citedByOpenAlex" class="text-xs font-bold tabular-nums text-slate-700" title="Jumlah sitasi menurut OpenAlex">
                  {{ w.citedByOpenAlex }} <span class="font-medium text-slate-500">sitasi</span>
                </span>
                <a
                  v-if="w.doi"
                  :href="`https://doi.org/${w.doi}`"
                  target="_blank"
                  rel="noopener"
                  class="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                  :aria-label="`Buka DOI ${w.doi}`"
                >
                  DOI <Icon name="external" class="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </li>
        </ul>

        <p v-if="!filtered.length" class="py-8 text-center text-sm text-slate-500">Tidak ada karya yang cocok dengan pencarian atau filter.</p>

        <div v-if="visible.length < filtered.length" class="text-center">
          <button
            type="button"
            class="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:border-slate-300 hover:bg-slate-50"
            @click="limit += 40"
          >
            Tampilkan {{ Math.min(40, filtered.length - visible.length) }} lagi
            <span class="font-medium text-slate-500">({{ formatNumber(filtered.length - visible.length) }} tersisa)</span>
          </button>
        </div>
      </div>

      <p class="text-xs leading-relaxed text-slate-500">
        Penggabungan: karya dianggap sama bila DOI-nya sama, atau judulnya sama/sangat mirip (judul Google Scholar yang terpotong dicocokkan sebagai awalan).
        Sitasi OpenAlex ditampilkan terpisah dan tidak dijumlahkan dengan sitasi Scopus/Scholar. Karya tanpa tahun hanya tampil pada "Semua tahun".
      </p>
    </template>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { prodiRegistry } from '../data/prodi/index.js'
import { allLecturers } from '../data/lecturers.js'
import { useFilters } from '../composables/useFilters.js'
import { formatNumber } from '../utils/format.js'
import { downloadWorkbook, standardInfo, safeFilename } from '../utils/exportExcel.js'
import { icon } from './ui/icons.js'
import Icon from './ui/Icon.vue'
import IconTile from './ui/IconTile.vue'
import KpiCard from './ui/KpiCard.vue'
import ExportButton from './ui/ExportButton.vue'

const { scopeProdi, scopeLabel, periode, inPeriod } = useFilters()

const icons = { book: icon('book'), check: icon('check'), external: icon('external'), alert: icon('alert') }

const SOURCES = {
  scopus: { label: 'Scopus', color: '#ea580c', ink: '#9a3412' },
  sinta: { label: 'SINTA', color: '#2563eb', ink: '#1e40af' },
  garuda: { label: 'Garuda', color: '#059669', ink: '#065f46' },
  scholar: { label: 'Google Scholar', color: '#475569', ink: '#334155' },
  openalex: { label: 'OpenAlex', color: '#7c3aed', ink: '#5b21b6' },
}

const lecturerName = computed(() => {
  const m = new Map()
  for (const l of allLecturers()) m.set(l.sintaId, l.name.split(',')[0])
  return m
})

const hasData = computed(() => scopeProdi.value.some(p => prodiRegistry[p.slug]?.publications))

// Karya unik dalam cakupan. Satu karya bisa ada di beberapa prodi (penulis lintas prodi) → gabung.
const normT = t => (t || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, ' ').trim()
const works = computed(() => {
  const map = new Map()
  for (const p of scopeProdi.value) {
    for (const w of prodiRegistry[p.slug]?.publications?.works || []) {
      if (!inPeriod(w.year)) continue
      const key = w.doi ? `doi:${w.doi.toLowerCase()}` : `${normT(w.title)}|${w.year || ''}`
      const prev = map.get(key)
      if (prev) {
        prev.sources = [...new Set([...prev.sources, ...w.sources])]
        prev.authors = [...new Set([...prev.authors, ...w.authors])]
        prev.categories = [...new Set([...prev.categories, ...w.categories])]
        prev.onlyOpenAlex = prev.onlyOpenAlex && w.onlyOpenAlex
      } else {
        map.set(key, { ...w, key, sources: [...w.sources], authors: [...w.authors], categories: [...(w.categories || [])] })
      }
    }
  }
  const order = Object.keys(SOURCES)
  return [...map.values()].map(w => {
    const countries = w.countries || []
    return {
      ...w,
      sources: w.sources.sort((a, b) => order.indexOf(a) - order.indexOf(b)),
      authorList: w.authors.map(id => ({ sintaId: id, name: lecturerName.value.get(id) || id })),
      isOa: !!w.openAccess && w.openAccess !== 'closed',
      international: countries.some(c => c !== 'ID'),
      countries,
      search: normT([w.title, w.venue, w.topic, ...w.authors.map(id => lecturerName.value.get(id))].join(' ')),
    }
  })
})

const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : '0%')

const kpi = computed(() => {
  const ws = works.value
  const withOa = ws.filter(w => w.sources.includes('openalex'))
  return {
    total: ws.length,
    verified: ws.filter(w => w.sources.includes('openalex') && w.sources.length > 1).length,
    withOa: withOa.length,
    oa: withOa.filter(w => w.isOa).length,
    onlyOa: ws.filter(w => w.onlyOpenAlex).length,
  }
})

const sourceBars = computed(() =>
  Object.entries(SOURCES).map(([key, s]) => ({ key, ...s, count: works.value.filter(w => w.sources.includes(key)).length }))
)
const maxSource = computed(() => Math.max(1, ...sourceBars.value.map(s => s.count)))

// ── Filter daftar ──
const query = ref('')
const chip = ref('all')
const sourceFilter = ref('')
const sort = ref('year')
const limit = ref(40)

const CHIP_TESTS = {
  all: () => true,
  verified: w => w.sources.includes('openalex') && w.sources.length > 1,
  onlyOa: w => w.onlyOpenAlex,
  oa: w => w.isOa,
  intl: w => w.international,
}
const chips = computed(() => [
  { key: 'all', label: 'Semua' },
  { key: 'verified', label: 'Terverifikasi' },
  { key: 'onlyOa', label: 'Belum di SINTA' },
  { key: 'oa', label: 'Open access' },
  { key: 'intl', label: 'Internasional' },
].map(c => ({ ...c, count: formatNumber(works.value.filter(CHIP_TESTS[c.key]).length) })))

const filtered = computed(() => {
  const q = normT(query.value)
  const list = works.value.filter(w =>
    CHIP_TESTS[chip.value](w)
    && (!sourceFilter.value || w.sources.includes(sourceFilter.value))
    && (!q || w.search.includes(q)))
  const by = {
    year: (a, b) => (b.year || 0) - (a.year || 0) || (b.citedByOpenAlex || 0) - (a.citedByOpenAlex || 0),
    cited: (a, b) => (b.citedByOpenAlex || 0) - (a.citedByOpenAlex || 0) || (b.year || 0) - (a.year || 0),
    title: (a, b) => a.title.localeCompare(b.title),
  }[sort.value]
  return list.sort(by)
})
const visible = computed(() => filtered.value.slice(0, limit.value))
watch([query, chip, sourceFilter, sort, scopeProdi, periode], () => (limit.value = 40))

async function exportExcel() {
  await downloadWorkbook(safeFilename(`Publikasi_${scopeLabel.value}_${periode.value.short}`), [{
    name: 'Publikasi',
    title: `Publikasi dosen — ${scopeLabel.value}`,
    info: standardInfo({ scope: scopeLabel.value, periode: periode.value.label, source: 'SINTA + OpenAlex', key: 'publications' }),
    columns: [
      { header: 'Judul', key: 'title', width: 70 },
      { header: 'Tahun', key: 'year', width: 8, type: 'number' },
      { header: 'Dosen FSTI', key: 'authors', width: 40 },
      { header: 'Jurnal / Prosiding', key: 'venue', width: 36 },
      { header: 'Sumber', key: 'sources', width: 28 },
      { header: 'Peringkat', key: 'rank', width: 14 },
      { header: 'DOI', key: 'doi', width: 30 },
      { header: 'Open access', key: 'oa', width: 12 },
      { header: 'Sitasi OpenAlex', key: 'cited', width: 12, type: 'number' },
      { header: 'Negara mitra', key: 'countries', width: 16 },
    ],
    rows: filtered.value.map(w => ({
      title: w.title,
      year: w.year || '',
      authors: w.authorList.map(a => a.name).join('; '),
      venue: w.venue || '',
      sources: w.sources.map(s => SOURCES[s].label).join(', '),
      rank: w.categories.filter(c => /Q\d|S\d/.test(c)).join(', '),
      doi: w.doi || '',
      oa: w.openAccess || '',
      cited: w.citedByOpenAlex || 0,
      countries: w.countries.filter(c => c !== 'ID').join(', '),
    })),
    notes: ['Karya digabung bila DOI sama atau judul sama/sangat mirip. Sitasi OpenAlex tidak dijumlahkan dengan sumber lain.'],
  }])
}
</script>
