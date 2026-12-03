<template>
  <div class="space-y-8">
    <section v-for="track in tracks" :key="track.key">
      <div class="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 class="text-lg font-black text-slate-900">{{ track.title }}</h2>
          <p class="text-xs text-slate-500">{{ track.subtitle }}</p>
        </div>
        <p class="text-xs text-slate-500">{{ track.source }}</p>
      </div>
      <ol class="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
        <li
          v-for="s in track.stages"
          :key="s.year"
          class="relative flex flex-col rounded-2xl border bg-white p-4"
          :class="s.status === 'running' ? 'border-blue-400 ring-2 ring-blue-100' : s.status === 'upcoming' ? 'border-dashed border-slate-300' : 'border-slate-200'"
          :aria-current="s.status === 'running' ? 'step' : undefined"
        >
          <div class="flex items-center justify-between gap-2">
            <span class="text-xl font-black tabular-nums" :class="s.status === 'upcoming' ? 'text-slate-500' : 'text-slate-900'">{{ s.year }}</span>
            <span class="rounded-full px-2 py-0.5 text-[11px] font-bold" :class="STATUS[s.status].cls">{{ STATUS[s.status].label }}</span>
          </div>
          <p class="mt-2 text-sm font-bold leading-snug text-slate-800">{{ s.phase }}</p>
          <p class="mt-0.5 text-[11px] font-semibold text-slate-500">{{ s.strategy }}</p>
          <p class="mt-2 text-xs font-semibold text-blue-800">Tema: {{ s.theme }}</p>
          <ul class="mt-2 space-y-1 text-xs leading-relaxed text-slate-600">
            <li v-for="f in s.focus" :key="f" class="flex gap-1.5"><span class="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-slate-400" aria-hidden="true" />{{ f }}</li>
          </ul>
          <p class="mt-2 text-xs leading-relaxed text-slate-700"><span class="font-semibold">Target:</span> {{ s.target }}</p>

          <div v-if="s.metric" class="mt-auto pt-3">
            <component
              :is="s.metric.to ? 'router-link' : 'div'"
              :to="s.metric.to"
              class="block rounded-xl bg-slate-50 p-3 transition-colors"
              :class="s.metric.to && 'hover:bg-blue-50'"
            >
              <p class="text-[11px] font-semibold text-slate-500">{{ s.metric.label }}</p>
              <p class="mt-0.5 text-lg font-black tabular-nums text-slate-900">{{ s.metric.value }}</p>
              <p class="text-[11px] leading-snug text-slate-500">{{ s.metric.hint }}</p>
            </component>
          </div>
        </li>
      </ol>
    </section>

    <p class="rounded-2xl border border-slate-200 bg-white p-4 text-sm leading-relaxed text-slate-600">
      <strong class="text-slate-800">Monitoring & evaluasi.</strong> {{ doc.monev }}
      Indikator pada kartu dihitung dari data SITRIA untuk {{ scopeLabel }}; kartu tahun mendatang menampilkan posisi tahun berjalan ({{ TS }}) sebagai titik awal.
    </p>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { prodiRegistry, prodiList } from '../../data/prodi/index.js'
import { useFilters, TS } from '../../composables/useFilters.js'
import { activityIndex, crossProdi, collectOutputs, isExternalFunding, stageStatus } from '../../lib/roadmap.js'

const props = defineProps({ doc: { type: Object, required: true } })
const route = useRoute()
const { scopeProdi, scopeLabel } = useFilters()

const STATUS = {
  done: { label: 'Selesai', cls: 'bg-slate-100 text-slate-600' },
  running: { label: 'Berjalan', cls: 'bg-blue-600 text-white' },
  upcoming: { label: 'Mendatang', cls: 'bg-white text-slate-500 ring-1 ring-slate-200' },
}

const readyProdi = prodiList.filter(p => p.hasData)
const fstiSlugs = readyProdi.map(p => p.slug)
const allResearch = activityIndex(prodiRegistry, readyProdi, 'research')
const allServices = activityIndex(prodiRegistry, readyProdi, 'services')
const scopeSlugs = computed(() => new Set(scopeProdi.value.map(p => p.slug)))
const inScope = a => a.prodi.some(s => scopeSlugs.value.has(s))
const research = computed(() => allResearch.filter(inScope))
const services = computed(() => allServices.filter(inScope))
const outputs = computed(() => collectOutputs(prodiRegistry, scopeProdi.value))

const sameYear = (list, y) => list.filter(a => Number(a.year) === y)
const link = (name, tab) => ({ name, query: { ...route.query, ...(tab ? { tab } : {}) } })
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0)

// Indikator per tahap penelitian. Tahun mendatang: pakai TS sebagai titik awal.
function researchMetric(stage) {
  const y = stage.year > TS ? TS : stage.year
  const prefix = stage.year > TS ? `Posisi ${TS}` : `Tahun ${y}`
  const rs = sameYear(research.value, y)
  switch (stage.indicator) {
    case 'collab': {
      const n = crossProdi(rs, fstiSlugs).length
      return { label: `${prefix}: penelitian lintas prodi`, value: `${n} dari ${rs.length}`, hint: `${pct(n, rs.length)}% judul melibatkan ≥2 prodi FSTI`, to: link('Roadmap', 'grup') }
    }
    case 'externalFunding': {
      const n = rs.filter(isExternalFunding).length
      return { label: `${prefix}: penelitian dana eksternal`, value: `${n} dari ${rs.length}`, hint: `${pct(n, rs.length)}% bersumber di luar hibah internal ITK (mis. BIMA)`, to: link('Funding') }
    }
    case 'q1q2': {
      const n = outputs.value.filter(o => o.kpi === 'jurnalInternasional' && o.year === y && /Q[12]/.test(o.detail)).length
      return { label: `${prefix}: artikel Scopus Q1–Q2`, value: String(n), hint: 'Publikasi bereputasi tinggi (SINTA + OpenAlex)', to: link('Penelitian', 'publikasi') }
    }
    case 'hki': {
      const n = outputs.value.filter(o => o.kpi === 'hki' && o.year === y).length
      return { label: `${prefix}: HKI tercatat`, value: String(n), hint: 'Hak cipta & paten (SINTA + PDDikti), dasar lisensi/spin-off', to: link('Roadmap', 'capaian') }
    }
    default:
      return null
  }
}

function serviceMetric(stage) {
  const y = stage.year > TS ? TS : stage.year
  const ss = sameYear(services.value, y)
  const cross = crossProdi(ss, fstiSlugs).length
  return {
    label: `${stage.year > TS ? `Posisi ${TS}` : `Tahun ${y}`}: kegiatan PkM`,
    value: String(ss.length),
    hint: `${cross} di antaranya lintas prodi`,
    to: link('Pengabdian'),
  }
}

const tracks = computed(() => [
  {
    key: 'research',
    title: 'Roadmap Penelitian',
    subtitle: `Tema payung “${props.doc.umbrella?.theme}” · dua koridor: ${(props.doc.umbrella?.corridors || []).map(c => c.name).join(' dan ')}`,
    source: props.doc.stagesSource?.research,
    stages: props.doc.researchStages.map(s => ({ ...s, status: stageStatus(s.year, TS), metric: researchMetric(s) })),
  },
  {
    key: 'service',
    title: 'Roadmap Pengabdian kepada Masyarakat',
    subtitle: 'Transformasi menuju Inovasi Sosial berdampak: dari social mapping hingga replikasi model',
    source: props.doc.stagesSource?.service,
    stages: props.doc.serviceStages.map(s => ({ ...s, status: stageStatus(s.year, TS), metric: serviceMetric(s) })),
  },
])
</script>
