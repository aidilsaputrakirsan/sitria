<template>
  <div class="space-y-6">
    <PageHeader
      title="Dosen & Pakar"
      description="Direktori profil lengkap tridarma dosen dan pencarian pakar berdasarkan ide atau kata kunci penelitian."
      :meta="meta"
    />

    <TabNav v-model="activeTab" :tabs="tabs" />

    <div v-if="activeTab === 'direktori'" class="space-y-6">
    <div class="flex flex-wrap items-center gap-3">
      <div class="relative min-w-[240px] flex-1">
        <input
          v-model="q"
          type="search"
          placeholder="Cari nama dosen atau kata kunci keahlian…"
          aria-label="Cari dosen"
          class="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 pl-10 text-sm focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
        />
        <Icon name="search" class="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      </div>
      <label class="flex items-center gap-2 text-sm text-slate-500">
        Urutkan
        <select v-model="sort" class="rounded-lg border border-slate-200 bg-white px-2.5 py-2 font-semibold text-slate-700">
          <option value="name">Nama</option>
          <option value="activity">Aktivitas tertinggi ({{ periode.short }})</option>
          <option value="low">Aktivitas terendah ({{ periode.short }})</option>
        </select>
      </label>
      <p class="text-xs text-slate-500">{{ filtered.length }} dosen · {{ scopeLabel }}</p>
    </div>

    <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
      <router-link
        v-for="l in filtered"
        :key="l.sintaId"
        :to="{ name: 'DosenProfil', params: { sintaId: l.sintaId } }"
        class="group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 transition-colors hover:border-blue-300 hover:bg-blue-50/30"
      >
        <img v-if="l.photo" :src="l.photo" alt="" class="h-12 w-12 shrink-0 rounded-full border border-slate-100 object-cover" referrerpolicy="no-referrer" loading="lazy" />
        <div v-else class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-500">{{ initials(l.name) }}</div>
        <div class="min-w-0 flex-1">
          <p class="truncate font-semibold text-slate-800 group-hover:text-blue-700">{{ l.name }}</p>
          <p class="truncate text-xs text-slate-500">{{ l.prodi.name }}</p>
          <p class="mt-1 text-xs tabular-nums text-slate-500">
            <span title="Penelitian">{{ l.act.research }} penelitian</span> ·
            <span title="Pengabdian">{{ l.act.service }} PkM</span> ·
            <span title="Publikasi Scopus + SINTA">{{ l.act.pubs }} publikasi</span>
          </p>
        </div>
        <span v-if="l.act.total === 0" class="shrink-0 rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700" title="Tidak ada aktivitas tercatat di SINTA pada periode ini">Tanpa aktivitas</span>
      </router-link>
    </div>

    <p v-if="!filtered.length" class="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
      Tidak ada dosen yang cocok.
    </p>
    </div>

    <ExpertiseFinder v-else-if="activeTab === 'pakar'" />
  </div>
</template>

<script setup>
import Icon from '../components/ui/Icon.vue'
import { icon } from '../components/ui/icons.js'
import { ref, computed } from 'vue'
import { allLecturers } from '../data/lecturers.js'
import { prodiRegistry } from '../data/prodi/index.js'
import { useFilters } from '../composables/useFilters.js'
import { syncLabel } from '../utils/format.js'
import PageHeader from '../components/ui/PageHeader.vue'
import TabNav from '../components/ui/TabNav.vue'
import ExpertiseFinder from '../components/ExpertiseFinder.vue'

const { prodiNames, scopeLabel, periode, inPeriod } = useFilters()
const meta = syncLabel('SINTA')
const activeTab = ref('direktori')
const tabs = [
  { key: 'direktori', label: 'Direktori Dosen', icon: icon('idcard') },
  { key: 'pakar', label: 'Cari Pakar', icon: icon('expert') },
]
const q = ref('')
const sort = ref('name')

// Kata kunci keahlian per SINTA ID, supaya pencarian juga cocok dengan topik
const keywordsById = new Map()
Object.values(prodiRegistry).forEach(r => (r?.expertiseData?.profiles || []).forEach(p => keywordsById.set(String(p.id), Object.keys(p.keywords || {}).join(' '))))

const withActivity = computed(() => allLecturers()
  .filter(l => prodiNames.value.has(l.prodi.name))
  .map(l => {
    const s = l.sinta
    const research = (s.research || []).filter(r => inPeriod(r.year)).length
    const service = (s.services || []).filter(r => inPeriod(r.year)).length
    const pubs = (s.documents?.scopus?.scopusList || []).filter(x => inPeriod(x.year)).length
      + (s.documents?.sinta?.sintaList || []).filter(x => inPeriod(x.year)).length
    return { ...l, act: { research, service, pubs, total: research + service + pubs } }
  }))

const filtered = computed(() => {
  const term = q.value.trim().toLowerCase()
  let list = withActivity.value
  if (term) list = list.filter(l => l.name.toLowerCase().includes(term) || (keywordsById.get(l.sintaId) || '').includes(term))
  if (sort.value === 'activity') list = [...list].sort((a, b) => b.act.total - a.act.total)
  if (sort.value === 'low') list = [...list].sort((a, b) => a.act.total - b.act.total)
  return list
})

const initials = n => n.split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase()
</script>
