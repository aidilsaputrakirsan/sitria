<template>
  <div class="space-y-6">
    <PageHeader
      title="Ringkasan Tridarma FSTI"
      :meta="headerMeta"
      interactive
    >
      <template #description>
        Satu tempat untuk memantau penelitian, pengabdian, pengajaran, dan pendanaan
        dosen, langsung dari data resmi.
      </template>
    </PageHeader>

    <div v-if="!slugs.length" class="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
      <p class="font-semibold text-slate-700">Data SINTA untuk {{ scopeName }} belum disinkron.</p>
      <p class="mt-1 text-sm text-slate-500">Lihat status tiap prodi pada bagian Cakupan Data di bawah.</p>
    </div>

    <!-- KPI utama: setiap angka hanya muncul sekali di halaman ini -->
    <FadeContent v-if="slugs.length" :stagger="0.08" :duration="0.6" class-name="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <KpiCard
        v-for="kpi in kpis"
        :key="kpi.key"
        :label="kpi.label"
        :value="kpi.value"
        :kind="kpi.kind"
        :hint="kpi.hint"
        :icon="kpi.icon"
        :accent="kpi.accent"
      />
    </FadeContent>

    <!-- Roadmap FSTI: tahap berjalan, capaian target, cakupan pemetaan -->
    <router-link v-if="slugs.length && roadmap" :to="{ name: 'Roadmap', query: $route.query }" class="group block">
      <SpotlightCard theme="light" spotlight-color="#0f766e" :intensity="0.08" class-name="!p-5 !rounded-2xl">
        <div class="grid grid-cols-1 gap-5 md:grid-cols-[auto_1fr_1fr_1fr] md:items-center">
          <div class="flex items-center gap-3">
            <IconTile name="roadmap" color="#0f766e" size="lg" />
            <div>
              <h2 class="text-base font-bold text-slate-800">Roadmap FSTI</h2>
              <p class="text-[11px] text-slate-500">2025–2029</p>
            </div>
          </div>
          <div v-for="m in roadmap" :key="m.label" class="min-w-0 border-slate-100 md:border-l md:pl-5">
            <p class="text-xs text-slate-500">{{ m.label }}</p>
            <p class="truncate text-sm font-bold text-slate-900" :title="m.value">{{ m.value }}</p>
            <p class="truncate text-[11px] text-slate-500" :title="m.hint">{{ m.hint }}</p>
          </div>
        </div>
      </SpotlightCard>
    </router-link>

    <!-- Per darma: metrik pendalaman yang tidak diulang dari KPI di atas -->
    <section v-if="slugs.length">
      <div class="mb-4 flex items-end justify-between gap-3">
        <h2 class="text-lg font-black text-slate-900">Per Darma</h2>
        <p class="text-xs text-slate-500">Klik kartu untuk membuka detail</p>
      </div>
      <FadeContent :stagger="0.1" :duration="0.6" :delay="0.1" class-name="grid grid-cols-1 gap-4 md:grid-cols-3">
        <router-link v-for="card in tridarmaCards" :key="card.key" :to="card.to" class="group block h-full">
          <SpotlightCard theme="light" :spotlight-color="card.accent" :intensity="0.1" class-name="h-full !p-6 !rounded-2xl">
            <div class="mb-5 flex items-center gap-3">
              <IconTile :icon="card.icon" :color="card.accent" size="lg" />
              <div>
                <h3 class="text-base font-bold text-slate-800">{{ card.title }}</h3>
                <p class="text-[11px] text-slate-500">{{ card.source }}</p>
              </div>
            </div>
            <dl v-if="card.metrics.length" class="space-y-2.5">
              <div v-for="m in card.metrics" :key="m.label" class="flex items-center justify-between gap-3">
                <dt class="text-xs text-slate-500">{{ m.label }}</dt>
                <dd class="text-sm font-bold tabular-nums text-slate-800">{{ m.value }}</dd>
              </div>
            </dl>
            <p v-else class="text-xs text-slate-500">Belum ada data untuk prodi ini.</p>
            <div class="mt-5 flex items-center border-t border-slate-100 pt-4 text-xs font-bold text-slate-500 transition-colors group-hover:text-blue-600">
              Lihat detail
              <Icon name="arrow-right" class="ml-1 h-3.5 w-3.5" />
            </div>
          </SpotlightCard>
        </router-link>
      </FadeContent>
    </section>

    <!-- Perbandingan antar-prodi (saat cakupan FSTI / Jurusan) -->
    <ProdiBenchmark v-if="slugs.length > 1" />

    <!-- Cakupan data per jurusan -->
    <section>
      <div class="mb-4 flex items-end justify-between gap-3">
        <h2 class="text-lg font-black text-slate-900">Cakupan Data per Jurusan</h2>
        <p class="text-xs text-slate-500">{{ readyCount }} dari {{ prodiList.length }} prodi FSTI sudah tersinkron</p>
      </div>
      <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div
          v-for="j in coverage"
          :key="j.slug"
          class="rounded-2xl border bg-white p-5 transition-colors"
          :class="selectedJurusan?.slug === j.slug ? 'border-blue-300' : 'border-slate-200'"
        >
          <div class="mb-3 flex items-start justify-between gap-3">
            <div>
              <h3 class="font-bold text-slate-800">{{ j.name }}</h3>
              <p class="text-xs text-slate-500">{{ j.short }} · {{ j.prodi.length }} prodi · {{ j.lecturers }} dosen terdata</p>
            </div>
            <button
              @click="selectJurusan(j.slug)"
              class="shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold text-blue-600 hover:bg-blue-50"
            >Lihat</button>
          </div>
          <ul class="divide-y divide-slate-100">
            <li v-for="p in j.prodi" :key="p.slug" class="flex items-center justify-between gap-3 py-2">
              <button
                class="min-w-0 truncate text-left text-sm"
                :class="p.hasData ? 'font-medium text-slate-700 hover:text-blue-700' : 'cursor-default text-slate-500'"
                @click="p.hasData && selectProdi(p)"
              >{{ p.name }}</button>
              <span class="flex shrink-0 items-center gap-2 text-xs">
                <span v-if="p.lecturerCount" class="tabular-nums text-slate-500">{{ p.lecturerCount }} dosen</span>
                <span class="rounded-md px-2 py-0.5 font-semibold" :class="STATUS[p.status].cls">{{ STATUS[p.status].label }}</span>
              </span>
            </li>
          </ul>
        </div>
      </div>
      <p class="mt-3 text-xs text-slate-500">
        Daftar dosen mengikuti web resmi FSTI &amp; homebase PDDikti, dengan SINTA ID dicocokkan otomatis.
      </p>
    </section>
  </div>
</template>

<script setup>
import Icon from '../components/ui/Icon.vue'
import IconTile from '../components/ui/IconTile.vue'
import { icon } from '../components/ui/icons.js'
import { computed } from 'vue'
import { useFilters } from '../composables/useFilters.js'
import { prodiRegistry, prodiList, jurusanList, sharedData } from '../data/prodi/index.js'
import { TS } from '../composables/useFilters.js'
import { collectOutputs, kpiTable, kpiYearSummary, currentStage, mergeMappings, countByPillar } from '../lib/roadmap.js'
import { formatNumber, formatCurrencyShort, syncLabel } from '../utils/format.js'
import PageHeader from '../components/ui/PageHeader.vue'
import KpiCard from '../components/ui/KpiCard.vue'
import ProdiBenchmark from '../components/ProdiBenchmark.vue'
import SpotlightCard from '../components/vue-bits/SpotlightCard.vue'
import FadeContent from '../components/vue-bits/FadeContent.vue'

// === Cakupan & periode: dari filter global (URL) ===
const { scope, selectedJurusan, selectedProdi, scopeProdi, scopeLabel, periode, isAllTime, inPeriod } = useFilters()
const slugs = computed(() => scopeProdi.value.map(p => p.slug))
const scopeName = computed(() => (scope.value === '' ? 'FSTI' : scopeLabel.value))

function selectJurusan(slug) { scope.value = slug }
function selectProdi(p) { scope.value = p.slug }

const STATUS = {
  ready: { label: 'Tersinkron', cls: 'bg-emerald-50 text-emerald-700' },
  roster: { label: 'Menunggu sinkron SINTA', cls: 'bg-amber-50 text-amber-700' },
  empty: { label: 'Belum ada data', cls: 'bg-slate-100 text-slate-500' },
}
const readyCount = prodiList.filter(p => p.hasData).length
const coverage = jurusanList.map(j => {
  const prodi = prodiList.filter(p => p.jurusanSlug === j.slug)
  return { ...j, prodi, lecturers: prodi.reduce((n, p) => n + p.lecturerCount, 0) }
})

// === Agregasi ===
const agg = computed(() => {
  const a = {
    dosen: 0, research: 0, service: 0, researchFunding: 0, serviceFunding: 0,
    articles: 0, citations: 0, scopus: 0, scopusTop: 0, sinta: 0, sintaTop: 0, ipr: 0,
    activeServiceLecturers: 0,
    pddiktiLecturers: 0, classes: 0, supervisionRoles: 0, thesesAsMain: 0, hasTeaching: false,
  }
  const seen = { research: new Map(), service: new Map() }
  slugs.value.forEach(slug => {
    const d = prodiRegistry[slug]
    if (!d?.sintaData) return
    const s = d.sintaData.prodiSummary || {}
    a.dosen += s.lecturerCount || 0
    ;(d.sintaData.lecturers || []).forEach(l => {
      // Judul unik lintas prodi (judul|tahun), sama dengan cara hitung menu Pendanaan,
      // agar judul kolaborasi antarprodi tidak terhitung dua kali.
      const res = (l.research || []).filter(r => inPeriod(r.year))
      const svc = (l.services || []).filter(r => inPeriod(r.year))
      res.forEach(r => { if (r.title) seen.research.set(`${r.title}|${r.year || ''}`, r.fundingAmount || 0) })
      svc.forEach(r => { if (r.title) seen.service.set(`${r.title}|${r.year || ''}`, r.fundingAmount || 0) })
      a.articles += l.stats?.googleArticles || l.stats?.articles || 0
      a.citations += l.stats?.googleCitations || 0
      const sc = l.documents?.scopus || {}
      const si = l.documents?.sinta || {}
      if (isAllTime.value || !sc.scopusList) {
        a.scopus += sc.total || 0
        a.scopusTop += (sc.q1 || 0) + (sc.q2 || 0)
      } else {
        const list = sc.scopusList.filter(x => inPeriod(x.year))
        a.scopus += list.length
        a.scopusTop += list.filter(x => ['Q1', 'Q2'].includes((x.q || '').toUpperCase())).length
      }
      if (isAllTime.value || !si.sintaList) {
        a.sinta += si.total || 0
        a.sintaTop += (si.s1 || 0) + (si.s2 || 0)
      } else {
        const list = si.sintaList.filter(x => inPeriod(x.year))
        a.sinta += list.length
        a.sintaTop += list.filter(x => ['S1', 'S2'].includes((x.rank || '').toUpperCase())).length
      }
      a.ipr += l.ipr?.total || 0
      if (isAllTime.value ? (l.servicesTotal || l.services?.length || 0) > 0 : svc.length > 0) a.activeServiceLecturers++
    })
    if (d.pddiktiData) {
      a.hasTeaching = true
      a.pddiktiLecturers += d.pddiktiData.lecturers?.length || 0
      d.pddiktiData.lecturers.forEach(l => { a.classes += l.stats?.totalClassesTaught || 0 })
    }
    ;(d.supervisionData?.lecturers || []).forEach(l => {
      a.supervisionRoles += l.totalSupervised || 0
      a.thesesAsMain += l.byRole?.['Pembimbing 1'] || 0
    })
  })
  const sum = (m) => [...m.values()].reduce((x, y) => x + y, 0)
  a.research = seen.research.size
  a.service = seen.service.size
  a.researchFunding = sum(seen.research)
  a.serviceFunding = sum(seen.service)
  return a
})

const headerMeta = computed(() => {
  if (!slugs.value.length) return `${scopeName.value} · belum ada prodi tersinkron`
  const scopeText = !selectedProdi.value ? `${scopeName.value} (${slugs.value.length} prodi tersinkron)` : scopeName.value
  return `${formatNumber(agg.value.dosen)} dosen · ${scopeText} · ${periode.value.short} · ${syncLabel('SINTA')}`
})

// === Ikon ===
const PubIcon = icon('book')
const ResearchIcon = icon('research')
const ServiceIcon = icon('community')
const FundIcon = icon('funding')
const TeachIcon = icon('teaching')

// === KPI ===
const kpis = computed(() => [
  { key: 'pub', label: 'Publikasi', value: agg.value.articles, icon: PubIcon, accent: '#4f46e5', hint: `Kumulatif · ${formatNumber(agg.value.citations)} sitasi (Google Scholar)` },
  { key: 'res', label: 'Penelitian', value: agg.value.research, icon: ResearchIcon, accent: '#2563eb', hint: `Judul unik di SINTA · ${periode.value.short}` },
  { key: 'pkm', label: 'Pengabdian', value: agg.value.service, icon: ServiceIcon, accent: '#059669', hint: `Kegiatan PkM di SINTA · ${periode.value.short}` },
  { key: 'fund', label: 'Total Pendanaan', value: agg.value.researchFunding + agg.value.serviceFunding, kind: 'currency', icon: FundIcon, accent: '#d97706', hint: `Hibah penelitian + pengabdian · ${periode.value.short}` },
])

// === Roadmap FSTI (ringkas; rincian di menu Roadmap) ===
const roadmapDoc = sharedData.roadmap_fsti || null
// Target Tabel 5 berlaku di tingkat fakultas, jadi capaiannya selalu dihitung untuk seluruh FSTI
const roadmapKpi = roadmapDoc
  ? kpiYearSummary(kpiTable(roadmapDoc.kpiTargets, collectOutputs(prodiRegistry, prodiList.filter(p => p.hasData)), { ts: TS }), TS - 1)
  : null
const roadmap = computed(() => {
  if (!roadmapDoc) return null
  const stage = currentStage(roadmapDoc.researchStages, TS)
  const m = mergeMappings(prodiRegistry, scopeProdi.value, 'research', 'FSTI')
  const c = m ? countByPillar(m.items.filter(it => inPeriod(it.year)), m.pillars) : null
  return [
    { label: `Tahap penelitian ${TS}`, value: stage?.phase || '-', hint: stage ? `Tema: ${stage.theme}` : '' },
    { label: `Target luaran ${roadmapKpi.year} (FSTI)`, value: `${roadmapKpi.achieved} dari ${roadmapKpi.total} indikator tercapai`, hint: 'Tabel 5 roadmap vs SINTA, OpenAlex, PDDikti' },
    { label: `Judul penelitian terpetakan ke pilar`, value: c ? `${c.mapped} dari ${c.total} (${pct(c.mapped, c.total)})` : '-', hint: `${scopeName.value} · ${periode.value.short}` },
  ]
})

// === Kartu per darma ===
const pct = (part, total) => (total ? `${Math.round((part / total) * 100)}%` : '0%')
const tridarmaCards = computed(() => {
  const a = agg.value
  return [
    {
      key: 'pengajaran', title: 'Pengajaran', to: '/pengajaran', icon: TeachIcon, accent: '#0891b2', source: 'PDDikti & Repository ITK',
      metrics: a.hasTeaching ? [
        { label: 'Dosen terdata PDDikti', value: formatNumber(a.pddiktiLecturers) },
        { label: 'Kelas diampu (kumulatif)', value: formatNumber(a.classes) },
        { label: 'TA sebagai Pembimbing 1', value: formatNumber(a.thesesAsMain) },
      ] : [],
    },
    {
      key: 'penelitian', title: 'Penelitian', to: '/penelitian', icon: ResearchIcon, accent: '#2563eb', source: 'SINTA',
      metrics: [
        { label: 'Artikel Scopus (Q1–Q2)', value: `${formatNumber(a.scopus)} (${formatNumber(a.scopusTop)})` },
        { label: 'Artikel SINTA (S1–S2)', value: `${formatNumber(a.sinta)} (${formatNumber(a.sintaTop)})` },
        { label: 'HKI terdaftar (kumulatif)', value: formatNumber(a.ipr) },
        { label: 'Dana penelitian', value: formatCurrencyShort(a.researchFunding) },
      ],
    },
    {
      key: 'pengabdian', title: 'Pengabdian', to: '/pengabdian', icon: ServiceIcon, accent: '#059669', source: 'SINTA',
      metrics: [
        { label: 'Dosen aktif PkM', value: `${formatNumber(a.activeServiceLecturers)} dari ${formatNumber(a.dosen)} (${pct(a.activeServiceLecturers, a.dosen)})` },
        { label: 'Rata-rata PkM per dosen', value: a.dosen ? (a.service / a.dosen).toLocaleString('id-ID', { maximumFractionDigits: 1 }) : '0' },
        { label: 'Dana pengabdian', value: formatCurrencyShort(a.serviceFunding) },
      ],
    },
  ]
})
</script>
