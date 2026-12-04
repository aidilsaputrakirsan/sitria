<template>
  <div class="space-y-6">
    <PageHeader
      title="Dosen &amp; Pakar"
      description="Direktori profil lengkap tridarma dosen, tabel rekap lintas darma, dan pencarian pakar berdasarkan ide penelitian."
      :meta="meta"
    />

    <TabNav v-model="activeTab" :tabs="tabs" />

    <div v-if="activeTab === 'direktori'" class="space-y-5">
      <div class="flex flex-wrap items-center gap-3">
        <div class="relative min-w-[220px] flex-1">
          <input
            v-model="q"
            type="search"
            placeholder="Cari nama dosen atau kata kunci keahlian…"
            aria-label="Cari dosen"
            class="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 pl-10 text-sm focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
          <Icon name="search" class="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        </div>
        <label class="flex items-center gap-2 text-xs text-slate-500">
          Urutkan
          <select v-model="sort" class="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700">
            <option value="name">Nama A–Z</option>
            <option value="activity">Aktivitas tertinggi ({{ periode.short }})</option>
            <option value="low">Aktivitas terendah ({{ periode.short }})</option>
            <option value="citations">Sitasi tertinggi (kumulatif)</option>
          </select>
        </label>
        <div class="inline-flex rounded-xl bg-slate-100 p-0.5 text-xs font-semibold" role="group" aria-label="Mode tampilan direktori">
          <button
            type="button"
            class="rounded-lg px-2.5 py-1.5 transition-colors"
            :class="viewMode === 'table' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'"
            :aria-pressed="viewMode === 'table'"
            @click="viewMode = 'table'"
          >Tabel Rekap</button>
          <button
            type="button"
            class="rounded-lg px-2.5 py-1.5 transition-colors"
            :class="viewMode === 'cards' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'"
            :aria-pressed="viewMode === 'cards'"
            @click="viewMode = 'cards'"
          >Kartu</button>
        </div>
        <ExportButton :label="`Unduh ${filtered.length} dosen`" :action="exportDirectory" />
      </div>

      <p class="text-xs text-slate-500">{{ filtered.length }} dosen · {{ scopeLabel }} · {{ periode.short }}</p>

      <!-- Mode Tabel Rekap Lintas Darma -->
      <div v-if="viewMode === 'table' && filtered.length" class="card !p-0 overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full min-w-[760px] text-sm">
            <thead>
              <tr class="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th class="px-4 py-3 text-left">Dosen &amp; Prodi</th>
                <th class="px-3 py-3 text-center">Penelitian</th>
                <th class="px-3 py-3 text-center">Pengabdian</th>
                <th class="px-3 py-3 text-center">Scopus</th>
                <th class="px-3 py-3 text-center">SINTA</th>
                <th class="px-3 py-3 text-center">Sitasi <span class="font-normal text-slate-500">(kum.)</span></th>
                <th class="px-3 py-3 text-center">H-Index</th>
                <th class="px-4 py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="l in filtered" :key="l.sintaId" class="hover:bg-slate-50">
                <td class="px-4 py-3">
                  <router-link :to="{ name: 'DosenProfil', params: { sintaId: l.sintaId } }" class="flex items-center gap-3 group">
                    <img v-if="l.photo" :src="l.photo" alt="" class="h-9 w-9 shrink-0 rounded-full border border-slate-100 object-cover" referrerpolicy="no-referrer" loading="lazy" />
                    <div v-else class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-500">{{ initials(l.name) }}</div>
                    <div class="min-w-0">
                      <p class="truncate font-semibold text-slate-800 group-hover:text-blue-700 group-hover:underline">{{ l.name }}</p>
                      <p class="truncate text-xs text-slate-500">{{ l.prodi.name }}</p>
                    </div>
                  </router-link>
                </td>
                <td class="px-3 py-3 text-center font-semibold tabular-nums text-blue-700">{{ l.act.research }}</td>
                <td class="px-3 py-3 text-center font-semibold tabular-nums text-emerald-700">{{ l.act.service }}</td>
                <td class="px-3 py-3 text-center font-semibold tabular-nums text-indigo-700">{{ l.act.scopus }}</td>
                <td class="px-3 py-3 text-center font-semibold tabular-nums text-sky-700">{{ l.act.sinta }}</td>
                <td class="px-3 py-3 text-center font-semibold tabular-nums text-rose-700">{{ l.act.citations }}</td>
                <td class="px-3 py-3 text-center font-semibold tabular-nums text-purple-700">{{ l.act.hIndex }}</td>
                <td class="px-4 py-3 text-right">
                  <span v-if="l.act.total === 0" class="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">Tanpa aktivitas</span>
                  <span v-else class="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">Aktif</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Mode Kartu -->
      <div v-else-if="filtered.length" class="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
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
import { downloadWorkbook, standardInfo, safeFilename } from '../utils/exportExcel.js'
import PageHeader from '../components/ui/PageHeader.vue'
import TabNav from '../components/ui/TabNav.vue'
import ExportButton from '../components/ui/ExportButton.vue'
import ExpertiseFinder from '../components/ExpertiseFinder.vue'

const { prodiNames, scopeLabel, periode, inPeriod } = useFilters()
const meta = syncLabel('SINTA')
const activeTab = ref('direktori')
const viewMode = ref('table')
const tabs = [
  { key: 'direktori', label: 'Direktori & Rekap', icon: icon('idcard') },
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
    const scopus = (s.documents?.scopus?.scopusList || []).filter(x => inPeriod(x.year)).length
    const sinta = (s.documents?.sinta?.sintaList || []).filter(x => inPeriod(x.year)).length
    const pubs = scopus + sinta
    const citations = s.stats?.googleCitations || s.stats?.citations || 0
    const hIndex = s.stats?.googleHIndex || s.stats?.hIndex || 0
    return { ...l, act: { research, service, scopus, sinta, pubs, citations, hIndex, total: research + service + pubs } }
  }))

const filtered = computed(() => {
  const term = q.value.trim().toLowerCase()
  let list = withActivity.value
  if (term) list = list.filter(l => l.name.toLowerCase().includes(term) || l.prodi.name.toLowerCase().includes(term) || (keywordsById.get(l.sintaId) || '').includes(term))
  if (sort.value === 'activity') list = [...list].sort((a, b) => b.act.total - a.act.total)
  if (sort.value === 'low') list = [...list].sort((a, b) => a.act.total - b.act.total)
  if (sort.value === 'citations') list = [...list].sort((a, b) => b.act.citations - a.act.citations)
  return list
})

const initials = n => n.split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase()

async function exportDirectory() {
  const info = standardInfo({ scope: scopeLabel.value, periode: periode.value.label })
  await downloadWorkbook(safeFilename(`Rekap_Tridarma_Dosen_${scopeLabel.value}_${periode.value.short}`), [
    {
      name: 'Rekap Dosen',
      title: `Rekap Tridarma per Dosen — ${scopeLabel.value}`,
      info,
      columns: [
        { header: 'No', key: 'no', width: 5 },
        { header: 'Nama Dosen', key: 'name', width: 30 },
        { header: 'Prodi', key: 'prodi', width: 24 },
        { header: 'SINTA ID', key: 'sintaId', width: 12 },
        { header: 'Penelitian', key: 'research', width: 11, type: 'number' },
        { header: 'Pengabdian', key: 'service', width: 11, type: 'number' },
        { header: 'Scopus', key: 'scopus', width: 10, type: 'number' },
        { header: 'SINTA', key: 'sinta', width: 10, type: 'number' },
        { header: 'Sitasi (Kumulatif)', key: 'citations', width: 16, type: 'number' },
        { header: 'H-Index', key: 'hIndex', width: 10, type: 'number' },
      ],
      rows: filtered.value.map((l, i) => ({
        no: i + 1,
        name: l.name,
        prodi: l.prodi.name,
        sintaId: l.sintaId,
        ...l.act,
      })),
    },
  ])
}
</script>
