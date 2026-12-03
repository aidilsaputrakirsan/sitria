<template>
  <div class="space-y-6">
    <PageHeader
      title="Roadmap FSTI 2025–2029"
      description="Arah penelitian dan PkM fakultas, capaian targetnya, dan pemetaan judul dosen terhadap pilar roadmap."
      :meta="meta"
    />

    <!-- Ringkas dokumen: tema payung, koridor, tahap berjalan -->
    <section v-if="doc" class="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <div class="card !p-5 lg:col-span-2">
        <p class="text-xs font-semibold text-slate-500">Tema payung penelitian</p>
        <p class="mt-1 font-display text-xl font-extrabold text-slate-900">{{ doc.umbrella?.theme }}</p>
        <div class="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div v-for="(c, i) in doc.umbrella?.corridors || []" :key="c.name" class="rounded-xl bg-slate-50 p-3">
            <p class="text-xs font-bold text-slate-800">Koridor {{ i + 1 }}: {{ c.name }}</p>
            <p class="mt-1 text-xs leading-relaxed text-slate-600">{{ c.desc }}</p>
          </div>
        </div>
        <p class="mt-3 text-[11px] text-slate-500">
          Acuan: {{ doc.metadata?.title }} · {{ doc.metadata?.documentStatus }}
        </p>
      </div>
      <router-link :to="{ query: { ...$route.query, tab: 'tahapan' } }" class="card !p-5 group block transition-shadow hover:shadow-md">
        <p class="text-xs font-semibold text-slate-500">Tahap berjalan · {{ TS }}</p>
        <dl class="mt-2 space-y-3">
          <div v-for="s in currentStages" :key="s.label">
            <dt class="text-[11px] font-bold text-blue-700">{{ s.label }}</dt>
            <dd class="text-sm font-bold leading-snug text-slate-900">{{ s.stage.phase }}</dd>
            <dd class="text-xs text-slate-600">Tema: {{ s.stage.theme }} · Target: {{ s.stage.target }}</dd>
          </div>
        </dl>
        <p class="mt-3 inline-flex items-center text-xs font-bold text-slate-500 group-hover:text-blue-700">
          Lihat seluruh tahapan <Icon name="arrow-right" class="ml-1 h-3.5 w-3.5" />
        </p>
      </router-link>
    </section>

    <p v-else class="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      <Icon name="alert" class="mt-0.5 h-4 w-4 shrink-0" />
      Isi dokumen roadmap (target, tahapan, grup riset) belum diunggah ke SITRIA. Yang tersedia saat ini hanya pemetaan judul.
      Pengelola: siapkan <code>src/data/shared/roadmap_fsti.json</code> lalu jalankan <code>npm run upload-data</code>.
    </p>

    <TabNav v-model="activeTab" :tabs="tabs" />

    <transition name="tab" mode="out-in">
      <div :key="activeTab">
        <RoadmapCapaian v-if="activeTab === 'capaian'" :doc="doc" />
        <RoadmapPemetaan v-else-if="activeTab === 'pemetaan'" :doc="doc" />
        <RoadmapGrupRiset v-else-if="activeTab === 'grup'" :doc="doc" />
        <RoadmapTahapan v-else-if="activeTab === 'tahapan'" :doc="doc" />
      </div>
    </transition>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { sharedData } from '../data/prodi/index.js'
import { TS } from '../composables/useFilters.js'
import { currentStage } from '../lib/roadmap.js'
import { syncLabel } from '../utils/format.js'
import { icon } from '../components/ui/icons.js'
import Icon from '../components/ui/Icon.vue'
import PageHeader from '../components/ui/PageHeader.vue'
import TabNav from '../components/ui/TabNav.vue'
import RoadmapCapaian from '../components/roadmap/RoadmapCapaian.vue'
import RoadmapPemetaan from '../components/roadmap/RoadmapPemetaan.vue'
import RoadmapGrupRiset from '../components/roadmap/RoadmapGrupRiset.vue'
import RoadmapTahapan from '../components/roadmap/RoadmapTahapan.vue'

// Isi dokumen roadmap (null bila belum diunggah: hanya tab Pemetaan yang bisa tampil)
const doc = sharedData.roadmap_fsti || null
const meta = syncLabel('SINTA')

const tabs = doc
  ? [
      { key: 'capaian', label: 'Capaian Target', icon: icon('target') },
      { key: 'pemetaan', label: 'Pilar & Pemetaan', icon: icon('layers') },
      { key: 'grup', label: 'Grup Riset', icon: icon('expert') },
      { key: 'tahapan', label: 'Tahapan 2025–2029', icon: icon('calendar') },
    ]
  : [{ key: 'pemetaan', label: 'Pilar & Pemetaan', icon: icon('layers') }]
const activeTab = ref(tabs[0].key)

const currentStages = computed(() => [
  { label: 'Penelitian', stage: currentStage(doc?.researchStages, TS) },
  { label: 'Pengabdian', stage: currentStage(doc?.serviceStages, TS) },
].filter(s => s.stage))
</script>

<style scoped>
.tab-enter-active,
.tab-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}
.tab-enter-from {
  opacity: 0;
  transform: translateY(8px);
}
.tab-leave-to {
  opacity: 0;
}
@media (prefers-reduced-motion: reduce) {
  .tab-enter-active, .tab-leave-active { transition: none; }
}
</style>
