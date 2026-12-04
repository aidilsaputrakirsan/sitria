<template>
  <section class="card space-y-4">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <div class="flex items-center gap-2">
          <span class="inline-flex h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_0_3px_rgba(16,185,129,0.2)]" aria-hidden="true"></span>
          <h2 class="text-base font-bold text-slate-900">Alur Pengolahan Data SITRIA (Live)</h2>
        </div>
        <p class="mt-0.5 text-xs text-slate-500">
          Arahkan kursor atau klik salah satu kotak untuk menelusuri aliran data · klik tujuan di kanan untuk membuka menunya.
        </p>
      </div>
      <button
        v-if="pinned"
        type="button"
        class="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:border-slate-300 hover:text-slate-900"
        @click="pinned = null"
      >Tampilkan semua jalur</button>
    </div>

    <!-- Stage Headers (Desktop) -->
    <div class="hidden lg:grid lg:grid-cols-4 gap-8 px-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
      <span>1. Sumber Resmi</span>
      <span>2. Penyelarasan &amp; Verifikasi</span>
      <span>3. Analitik &amp; Pemetaan</span>
      <span>4. Siap Pakai</span>
    </div>

    <!-- Diagram Canvas -->
    <div class="relative">
      <!-- Animated SVG Connectors (Desktop) -->
      <svg
        class="pointer-events-none absolute inset-0 hidden h-full w-full lg:block"
        viewBox="0 0 1000 360"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <g v-for="e in renderedEdges" :key="e.id">
          <!-- Base track -->
          <path
            :d="e.d"
            fill="none"
            :stroke="e.active ? e.color : (isDark ? '#2a303c' : '#e2e8f0')"
            :stroke-width="e.active ? 2.2 : 1.4"
            :stroke-opacity="e.dim ? 0.2 : (e.active ? 0.45 : 0.7)"
            vector-effect="non-scaling-stroke"
          />
          <!-- Animated flow dash -->
          <path
            :d="e.d"
            fill="none"
            :stroke="e.color"
            :stroke-width="e.active ? 2.6 : 1.8"
            :stroke-opacity="e.dim ? 0.12 : (e.active ? 1 : 0.65)"
            stroke-dasharray="6 8"
            stroke-linecap="round"
            vector-effect="non-scaling-stroke"
            class="flow-line"
            :class="{ 'is-fast': e.active }"
          />
        </g>
      </svg>

      <!-- 4 Columns -->
      <div class="relative z-10 grid grid-cols-1 gap-5 lg:h-[360px] lg:grid-cols-4 lg:gap-8">
        <!-- Stage 1: Sumber Resmi -->
        <div class="flex flex-col justify-between gap-2.5">
          <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500 lg:hidden">1. Sumber Resmi</p>
          <button
            v-for="n in stages[0]"
            :key="n.id"
            type="button"
            class="flow-node flex items-center gap-2.5 rounded-xl border bg-white px-3 py-2 text-left transition-all"
            :class="nodeStateClass(n.id)"
            @mouseenter="hovered = n.id"
            @mouseleave="hovered = null"
            @click="togglePin(n.id)"
          >
            <span class="h-2.5 w-2.5 shrink-0 rounded-full" :style="{ background: n.color }"></span>
            <span class="min-w-0 flex-1">
              <span class="block truncate text-xs font-bold text-slate-800">{{ n.title }}</span>
              <span class="block truncate text-[11px] text-slate-500">{{ n.stat }}</span>
            </span>
          </button>
        </div>

        <!-- Stage 2: Penyelarasan -->
        <div class="flex flex-col justify-around gap-3">
          <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500 lg:hidden">2. Penyelarasan &amp; Verifikasi</p>
          <button
            v-for="n in stages[1]"
            :key="n.id"
            type="button"
            class="flow-node rounded-xl border bg-white p-3.5 text-left transition-all"
            :class="nodeStateClass(n.id)"
            @mouseenter="hovered = n.id"
            @mouseleave="hovered = null"
            @click="togglePin(n.id)"
          >
            <div class="flex items-center gap-2">
              <span class="h-2 w-2 shrink-0 rounded-full" :style="{ background: n.color }"></span>
              <span class="text-xs font-bold text-slate-800">{{ n.title }}</span>
            </div>
            <p class="mt-1 text-[11px] leading-snug text-slate-500">{{ n.desc }}</p>
          </button>
        </div>

        <!-- Stage 3: Analitik -->
        <div class="flex flex-col justify-around gap-3">
          <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500 lg:hidden">3. Analitik &amp; Pemetaan</p>
          <button
            v-for="n in stages[2]"
            :key="n.id"
            type="button"
            class="flow-node rounded-xl border bg-white p-3.5 text-left transition-all"
            :class="nodeStateClass(n.id)"
            @mouseenter="hovered = n.id"
            @mouseleave="hovered = null"
            @click="togglePin(n.id)"
          >
            <div class="flex items-center gap-2">
              <span class="h-2 w-2 shrink-0 rounded-full" :style="{ background: n.color }"></span>
              <span class="text-xs font-bold text-slate-800">{{ n.title }}</span>
            </div>
            <p class="mt-1 text-[11px] leading-snug text-slate-500">{{ n.desc }}</p>
          </button>
        </div>

        <!-- Stage 4: Siap Pakai (Clickable router-links) -->
        <div class="flex flex-col justify-between gap-2.5">
          <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500 lg:hidden">4. Siap Pakai</p>
          <router-link
            v-for="n in stages[3]"
            :key="n.id"
            :to="n.to"
            class="flow-node group flex items-center justify-between gap-2 rounded-xl border bg-white px-3.5 py-2.5 transition-all"
            :class="nodeStateClass(n.id)"
            @mouseenter="hovered = n.id"
            @mouseleave="hovered = null"
          >
            <span class="min-w-0">
              <span class="block truncate text-xs font-bold text-slate-800 group-hover:text-blue-700">{{ n.title }}</span>
              <span class="block truncate text-[11px] text-slate-500">{{ n.desc }}</span>
            </span>
            <Icon name="arrow-right" class="h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-blue-600" />
          </router-link>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue'
import { prodiList, prodiRegistry, sharedData } from '../data/prodi/index.js'
import { formatNumber } from '../utils/format.js'
import { useTheme } from '../composables/useTheme.js'
import Icon from './ui/Icon.vue'

const { isDark } = useTheme()
const hovered = ref(null)
const pinned = ref(null)
const activeNode = computed(() => hovered.value || pinned.value)

function togglePin(id) {
  pinned.value = pinned.value === id ? null : id
}

// Live metrics dari data SITRIA saat ini
const liveStats = computed(() => {
  const ready = prodiList.filter(p => p.hasData)
  let dosen = 0
  let works = 0
  let ta = 0
  let hbProdi = 0
  let pdProdi = 0
  const seenWorks = new Set()

  prodiList.forEach(p => {
    const r = prodiRegistry[p.slug]
    if (!r) return
    if (r.sintaData) dosen += r.sintaData.lecturers?.length || 0
    if (r.pddiktiHomebase) hbProdi++
    if (r.pddiktiData) pdProdi++
    if (r.supervisionData) ta += (r.supervisionData.lecturers || []).reduce((n, l) => n + (l.totalSupervised || 0), 0)
    ;(r.publications?.works || []).forEach(w => seenWorks.add(w.doi || `${w.title}|${w.year}`))
  })

  const pillars = Object.keys(sharedData.roadmap_fsti?.pillars || {}).length || 4
  return { readyProdi: ready.length, dosen, works: seenWorks.size, ta, hbProdi, pdProdi, pillars }
})

const stages = computed(() => {
  const s = liveStats.value
  return [
    // Stage 1: Sumber Resmi (5 node)
    [
      { id: 'sinta', title: 'SINTA', stat: `${s.readyProdi} prodi · ${formatNumber(s.dosen)} dosen`, color: '#f97316', y: 30 },
      { id: 'pddikti', title: 'PDDikti', stat: `${s.hbProdi} homebase · ${s.pdProdi} ajar`, color: '#2563eb', y: 105 },
      { id: 'openalex', title: 'OpenAlex', stat: `${formatNumber(s.works)} karya terpadu`, color: '#7c3aed', y: 180 },
      { id: 'repo', title: 'Repository ITK', stat: `${formatNumber(s.ta)} bimbingan TA`, color: '#9333ea', y: 255 },
      { id: 'roadmapDoc', title: 'Dokumen Roadmap', stat: `${s.pillars} pilar · 2025–2029`, color: '#0f766e', y: 330 },
    ],
    // Stage 2: Penyelarasan (2 node)
    [
      { id: 'dedup', title: 'Deduplikasi & Gabung Karya', desc: 'Judul kolaborasi dihitung 1×; karya SINTA + OpenAlex tanpa duplikat.', color: '#3b82f6', y: 95 },
      { id: 'validate', title: 'Validasi Homebase & Profil', desc: 'Selaraskan DTPS, status tugas belajar, HKI, dan pengajaran dosen.', color: '#0891b2', y: 265 },
    ],
    // Stage 3: Analitik (2 node)
    [
      { id: 'mapping', title: 'Pemetaan Roadmap & Pakar', desc: 'Klasifikasi pilar strategis, grup riset, dan kata kunci kepakaran.', color: '#059669', y: 95 },
      { id: 'auditAi', title: 'Audit Mutu & Konteks AI', desc: 'Deteksi celah data SINTA/PDDikti & siapkan basis analisis TRIA.', color: '#7c3aed', y: 265 },
    ],
    // Stage 4: Siap Pakai (4 node)
    [
      { id: 'outDash', title: 'Ringkasan & Perbandingan', desc: 'KPI, tren dana, & matriks prodi', color: '#2563eb', to: '/dashboard', y: 40 },
      { id: 'outLkps', title: 'DTPS, LKPS, & Audit Data', desc: 'Simulasi borang & ekspor Excel', color: '#4f46e5', to: '/sdm-pakar', y: 133 },
      { id: 'outRoad', title: 'Roadmap & Bukti AMI', desc: 'Capaian target & pemetaan pilar', color: '#0f766e', to: '/roadmap', y: 226 },
      { id: 'outTria', title: 'Asisten AI (TRIA)', desc: 'Tanya data → grafik & tabel Excel', color: '#7c3aed', to: '/tria', y: 320 },
    ],
  ]
})

const EDGES = [
  // Stage 1 -> Stage 2
  { from: 'sinta', to: 'dedup', color: '#f97316' },
  { from: 'sinta', to: 'validate', color: '#f97316' },
  { from: 'pddikti', to: 'validate', color: '#2563eb' },
  { from: 'openalex', to: 'dedup', color: '#7c3aed' },
  { from: 'repo', to: 'validate', color: '#9333ea' },
  { from: 'roadmapDoc', to: 'mapping', color: '#0f766e', direct: true },
  // Stage 2 -> Stage 3
  { from: 'dedup', to: 'mapping', color: '#3b82f6' },
  { from: 'dedup', to: 'auditAi', color: '#3b82f6' },
  { from: 'validate', to: 'auditAi', color: '#0891b2' },
  // Stage 3 -> Stage 4
  { from: 'mapping', to: 'outDash', color: '#059669' },
  { from: 'mapping', to: 'outRoad', color: '#0f766e' },
  { from: 'mapping', to: 'outTria', color: '#059669' },
  { from: 'auditAi', to: 'outDash', color: '#7c3aed' },
  { from: 'auditAi', to: 'outLkps', color: '#4f46e5' },
  { from: 'auditAi', to: 'outTria', color: '#7c3aed' },
]

// Posisi X tiap kolom dalam viewBox 1000
const COL_X = [
  { l: 0, r: 228 },
  { l: 258, r: 486 },
  { l: 514, r: 742 },
  { l: 772, r: 1000 },
]

const nodeMeta = computed(() => {
  const m = {}
  stages.value.forEach((col, ci) => {
    col.forEach(n => { m[n.id] = { col: ci, y: n.y } })
  })
  return m
})

// Hitung semua node & edge yang terhubung (upstream + downstream) dari activeNode
const connected = computed(() => {
  const start = activeNode.value
  if (!start) return { nodes: null, edges: null }
  const nodes = new Set([start])
  const edges = new Set()

  // Downstream
  const qDown = [start]
  while (qDown.length) {
    const cur = qDown.shift()
    EDGES.forEach((e, idx) => {
      if (e.from === cur && !edges.has(idx)) {
        edges.add(idx)
        nodes.add(e.to)
        qDown.push(e.to)
      }
    })
  }
  // Upstream
  const qUp = [start]
  while (qUp.length) {
    const cur = qUp.shift()
    EDGES.forEach((e, idx) => {
      if (e.to === cur && !edges.has(idx)) {
        edges.add(idx)
        nodes.add(e.from)
        qUp.push(e.from)
      }
    })
  }
  return { nodes, edges }
})

const renderedEdges = computed(() => {
  const meta = nodeMeta.value
  const c = connected.value
  return EDGES.map((e, idx) => {
    const a = meta[e.from]
    const b = meta[e.to]
    if (!a || !b) return null
    const x1 = COL_X[a.col].r
    const y1 = a.y
    const x2 = COL_X[b.col].l
    const y2 = b.y
    const dx = (x2 - x1) * 0.55
    const d = e.direct
      ? `M ${x1} ${y1} C ${x1 + 140} ${y1 + 25}, ${x2 - 120} ${y2 + 60}, ${x2} ${y2}`
      : `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`
    const active = !!c.edges && c.edges.has(idx)
    const dim = !!c.edges && !c.edges.has(idx)
    return { id: `${e.from}-${e.to}`, d, color: e.color, active, dim }
  }).filter(Boolean)
})

function nodeStateClass(id) {
  const c = connected.value
  if (!c.nodes) return 'border-slate-200 hover:border-blue-300 hover:shadow-sm'
  if (id === activeNode.value) return 'border-blue-500 ring-2 ring-blue-500/20 shadow-sm'
  if (c.nodes.has(id)) return 'border-blue-300 shadow-sm'
  return 'border-slate-200 opacity-35'
}
</script>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  .flow-line {
    animation: flowDash 2.4s linear infinite;
  }
  .flow-line.is-fast {
    animation-duration: 1.1s;
  }
}
@keyframes flowDash {
  from { stroke-dashoffset: 28; }
  to { stroke-dashoffset: 0; }
}
</style>
