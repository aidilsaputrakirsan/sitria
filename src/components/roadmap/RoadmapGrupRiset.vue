<template>
  <div class="space-y-6">
    <!-- Kolaborasi lintas prodi (target tahap 2025: grup riset interdisipliner) -->
    <section class="card">
      <div class="flex flex-wrap items-start justify-between gap-4">
        <div class="max-w-2xl">
          <h2 class="text-lg font-black text-slate-900">Kolaborasi lintas prodi</h2>
          <p class="mt-1 text-sm leading-relaxed text-slate-600">
            Grup riset dibentuk untuk meninggalkan budaya kerja sektoral. Indikator paling dekat yang tersedia di data:
            judul penelitian/PkM yang tim pelaksananya berasal dari minimal dua prodi FSTI.
          </p>
          <p class="mt-1 text-xs text-slate-500">{{ scopeLabel }} · {{ periode.short }}</p>
        </div>
        <dl class="grid grid-cols-2 gap-4 text-right">
          <div v-for="k in collabStats" :key="k.label">
            <dt class="text-xs font-semibold text-slate-500">{{ k.label }}</dt>
            <dd class="text-2xl font-black tabular-nums text-slate-900">{{ k.cross }}<span class="text-sm font-semibold text-slate-500"> / {{ k.total }}</span></dd>
            <dd class="text-[11px] text-slate-500">{{ k.pct }}% lintas prodi</dd>
          </div>
        </dl>
      </div>
      <div v-if="pairs.length" class="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4 text-xs">
        <span class="font-semibold text-slate-500">Pasangan tersering:</span>
        <span v-for="p in pairs" :key="p.pair.join()" class="rounded-lg bg-slate-100 px-2 py-1 font-semibold text-slate-700">
          {{ p.pair.map(codeOf).join(' + ') }} <span class="text-slate-500">· {{ p.count }}</span>
        </span>
      </div>
    </section>

    <!-- Kartu grup riset -->
    <section>
      <div class="mb-3 flex flex-wrap items-end justify-between gap-2">
        <h2 class="text-lg font-black text-slate-900">Lima grup riset interdisipliner</h2>
        <p class="text-xs text-slate-500">{{ doc.groupsSource }}</p>
      </div>
      <div class="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <article v-for="g in groupCards" :key="g.code" class="card !p-5 flex flex-col">
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="rounded-md bg-slate-900 px-1.5 py-0.5 text-[11px] font-bold text-white">{{ g.code }}</span>
                <span v-for="p in g.pillars" :key="p" class="rounded-md px-1.5 py-0.5 text-[11px] font-bold" :style="{ background: PILLAR_COLOR[p] + '1a', color: PILLAR_COLOR[p] }">{{ p }}</span>
                <span v-if="g.myRole" class="rounded-md bg-blue-50 px-1.5 py-0.5 text-[11px] font-bold text-blue-700">{{ selectedProdi.code }}: {{ g.myRole }}</span>
              </div>
              <h3 class="mt-2 text-base font-bold leading-snug text-slate-900">{{ g.name }}</h3>
              <p class="text-xs italic text-slate-500">{{ g.nameEn }}</p>
            </div>
          </div>

          <div class="mt-3 space-y-1.5 text-xs">
            <p class="flex flex-wrap items-center gap-1">
              <span class="w-20 shrink-0 font-semibold text-slate-500">Inti</span>
              <span v-for="n in g.lead" :key="n" class="rounded bg-slate-800 px-1.5 py-0.5 font-semibold text-white" :title="n">{{ codeOf(n) }}</span>
            </p>
            <p class="flex flex-wrap items-center gap-1">
              <span class="w-20 shrink-0 font-semibold text-slate-500">Kolaborator</span>
              <span v-for="n in g.collaborators" :key="n" class="rounded border border-slate-300 px-1.5 py-0.5 font-semibold text-slate-700" :title="n">{{ codeOf(n) }}</span>
            </p>
          </div>

          <dl class="mt-4 grid grid-cols-3 gap-3 rounded-xl bg-slate-50 p-3 text-center">
            <div>
              <dt class="text-[11px] font-semibold text-slate-500">Dosen prodi anggota</dt>
              <dd class="text-lg font-black tabular-nums text-slate-900">{{ g.lecturers }}</dd>
            </div>
            <div>
              <dt class="text-[11px] font-semibold text-slate-500">Penelitian lintas prodi</dt>
              <dd class="text-lg font-black tabular-nums text-slate-900">{{ g.research.length }}</dd>
            </div>
            <div>
              <dt class="text-[11px] font-semibold text-slate-500">PkM lintas prodi</dt>
              <dd class="text-lg font-black tabular-nums text-slate-900">{{ g.services.length }}</dd>
            </div>
          </dl>
          <p v-if="g.pairs.length" class="mt-2 text-[11px] text-slate-500">
            Terkuat: {{ g.pairs.map(p => `${p.pair.map(codeOf).join('+')} (${p.count})`).join(', ') }}
          </p>

          <details class="mt-3 text-xs leading-relaxed text-slate-600">
            <summary class="cursor-pointer font-semibold text-slate-700">Fokus & target luaran</summary>
            <p class="mt-2"><strong class="text-slate-800">Penelitian:</strong> {{ g.researchFocus }}</p>
            <p class="mt-1.5"><strong class="text-slate-800">PkM:</strong> {{ g.serviceFocus }}</p>
            <p class="mt-1.5"><strong class="text-slate-800">Target luaran:</strong> {{ g.outputs }}</p>
          </details>

          <div class="mt-auto pt-4">
            <button type="button" class="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 hover:underline disabled:cursor-default disabled:text-slate-400 disabled:no-underline"
              :disabled="!g.research.length && !g.services.length" @click="openGroup(g)">
              Lihat {{ g.research.length + g.services.length }} judul kolaborasi <Icon name="arrow-right" class="h-3.5 w-3.5" />
            </button>
          </div>
        </article>
      </div>
      <p class="mt-3 text-xs leading-relaxed text-slate-500">
        Keanggotaan dosen per grup belum ditetapkan dalam data, jadi angka di atas memakai prodi anggota grup sebagai pendekatan:
        sebuah judul dihitung untuk grup bila timnya memuat dosen dari minimal dua prodi anggota grup tersebut.
      </p>
    </section>

    <!-- Tabel 4: matriks keterlibatan prodi -->
    <section class="card !p-0 overflow-hidden">
      <div class="p-5 pb-3">
        <h2 class="text-lg font-black text-slate-900">Matriks keterlibatan 10 program studi</h2>
        <p class="mt-0.5 text-xs text-slate-500">Tabel 4 dokumen roadmap<template v-if="!isAllScope"> · baris yang disorot masuk cakupan {{ scopeLabel }}</template></p>
      </div>
      <div class="overflow-x-auto">
        <table class="table-sticky-first w-full min-w-[640px] text-sm">
          <thead>
            <tr class="border-y border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500">
              <th scope="col" class="px-5 py-2 text-left">Prodi</th>
              <th v-for="g in doc.groups" :key="g.code" scope="col" class="px-3 py-2 text-center" :title="g.name">{{ g.code }}</th>
              <th scope="col" class="px-5 py-2 text-right">Jumlah grup</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="row in involvement" :key="row.prodi.slug" :class="row.inScope ? 'bg-blue-50/40' : ''">
              <th scope="row" class="px-5 py-2 text-left font-semibold text-slate-700">{{ row.prodi.name }}</th>
              <td v-for="c in row.cells" :key="c.code" class="px-3 py-2 text-center">
                <span v-if="c.role === 'lead'" class="rounded bg-slate-800 px-1.5 py-0.5 text-[11px] font-bold text-white">Inti</span>
                <span v-else-if="c.role === 'collab'" class="rounded border border-slate-300 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600">Kolaborator</span>
                <span v-else class="text-slate-300" aria-label="tidak terlibat">·</span>
              </td>
              <td class="px-5 py-2 text-right tabular-nums text-slate-700">{{ row.count }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <SideDrawer :open="!!activeGroup" :title="activeGroup ? `${activeGroup.code} · kolaborasi lintas prodi` : ''" :subtitle="activeGroup ? `${activeGroup.research.length} penelitian, ${activeGroup.services.length} PkM · ${periode.short}` : ''" @close="activeGroup = null">
      <ul class="divide-y divide-slate-100">
        <li v-for="a in activeList" :key="a.kind + a.key" class="py-3">
          <p class="text-sm font-medium text-slate-800">{{ readableTitle(a.title) }}</p>
          <p class="mt-1 text-xs text-slate-500">
            <span class="font-semibold text-slate-600">{{ a.kind === 'services' ? 'PkM' : 'Penelitian' }}</span> · {{ a.year || 'Tanpa tahun' }}
            <span v-if="a.grantCategory"> · {{ a.grantCategory }}</span>
          </p>
          <p class="mt-1 flex flex-wrap gap-1 text-xs">
            <router-link v-for="l in a.lecturers" :key="l.sintaId" :to="{ name: 'DosenProfil', params: { sintaId: l.sintaId } }" class="rounded bg-slate-100 px-1.5 py-0.5 text-slate-700 hover:text-blue-700">
              {{ l.name }} <span class="text-slate-500">· {{ codeOf(slugName[l.prodi]) }}</span>
            </router-link>
          </p>
        </li>
      </ul>
    </SideDrawer>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { prodiRegistry, prodiList } from '../../data/prodi/index.js'
import { useFilters } from '../../composables/useFilters.js'
import { activityIndex, crossProdi, topPairs, readableTitle, PILLAR_COLOR } from '../../lib/roadmap.js'
import Icon from '../ui/Icon.vue'
import SideDrawer from '../ui/SideDrawer.vue'

const props = defineProps({ doc: { type: Object, required: true } })
const { scopeProdi, scopeLabel, selectedProdi, isAllScope, periode, inPeriod } = useFilters()

const byName = Object.fromEntries(prodiList.map(p => [p.name, p]))
const slugName = Object.fromEntries(prodiList.map(p => [p.slug, p.name]))
const codeOf = name => byName[name]?.code || byName[slugName[name]]?.code || name
const slugsOf = names => names.map(n => byName[n]?.slug).filter(Boolean)

// Indeks kegiatan dibangun dari seluruh prodi tersinkron, lalu disaring periode & cakupan
const readyProdi = prodiList.filter(p => p.hasData)
const allResearch = activityIndex(prodiRegistry, readyProdi, 'research')
const allServices = activityIndex(prodiRegistry, readyProdi, 'services')
const scopeSlugs = computed(() => new Set(scopeProdi.value.map(p => p.slug)))
const inScope = a => inPeriod(a.year) && a.prodi.some(s => scopeSlugs.value.has(s))
const research = computed(() => allResearch.filter(inScope))
const services = computed(() => allServices.filter(inScope))
const fstiSlugs = readyProdi.map(p => p.slug)

const collabStats = computed(() => [['Penelitian', research.value], ['PkM', services.value]].map(([label, list]) => {
  const cross = crossProdi(list, fstiSlugs).length
  return { label, cross, total: list.length, pct: list.length ? Math.round((cross / list.length) * 100) : 0 }
}))
const pairs = computed(() => topPairs(crossProdi([...research.value, ...services.value], fstiSlugs), fstiSlugs, 5))

const groupCards = computed(() => {
  const mine = selectedProdi.value?.name
  return props.doc.groups.map(g => {
    const slugs = slugsOf([...g.lead, ...g.collaborators])
    const r = crossProdi(research.value, slugs)
    const s = crossProdi(services.value, slugs)
    return {
      ...g,
      research: r,
      services: s,
      pairs: topPairs([...r, ...s], slugs, 2),
      lecturers: slugs.reduce((n, slug) => n + (prodiList.find(p => p.slug === slug)?.lecturerCount || 0), 0),
      myRole: mine ? (g.lead.includes(mine) ? 'Inti' : g.collaborators.includes(mine) ? 'Kolaborator' : null) : null,
    }
  }).sort((a, b) => (!!b.myRole - !!a.myRole) || (b.myRole === 'Inti') - (a.myRole === 'Inti'))
})

const involvement = computed(() => prodiList.map(p => {
  const cells = props.doc.groups.map(g => ({ code: g.code, role: g.lead.includes(p.name) ? 'lead' : g.collaborators.includes(p.name) ? 'collab' : null }))
  return { prodi: p, cells, count: cells.filter(c => c.role).length, inScope: !isAllScope.value && scopeSlugs.value.has(p.slug) }
}))

const activeGroup = ref(null)
function openGroup(g) { activeGroup.value = g }
const activeList = computed(() => !activeGroup.value ? [] : [...activeGroup.value.research, ...activeGroup.value.services]
  .sort((a, b) => (Number(b.year) || 0) - (Number(a.year) || 0)))
</script>
