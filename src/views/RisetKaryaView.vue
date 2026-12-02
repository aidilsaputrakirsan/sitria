<template>
  <div class="space-y-6">
    <PageHeader
      title="Penelitian"
      description="Statistik, publikasi terpadu (SINTA + OpenAlex), penelitian & luaran, peta & arah riset (AI), dan pemetaan judul terhadap roadmap."
      :meta="meta"
    />
    <TabNav v-model="activeTab" :tabs="tabs" />

    <!-- Tab Content -->
    <transition name="tab" mode="out-in">
      <div :key="activeTab">
        <SintaStatistics v-if="activeTab === 'statistik'" />
        <PublicationExplorer v-else-if="activeTab === 'publikasi'" />
        <ResearchGallery v-else-if="activeTab === 'gallery'" />
        <ResearchInsight v-else-if="activeTab === 'roadmap'" />
        <template v-else-if="activeTab === 'pemetaan'">
          <SingleProdiNote v-if="mapProdi" :prodi="mapProdi" />
          <RoadmapMapping v-if="mapProdi" :prodiSlug="mapProdi.slug" :key="mapProdi.slug" />
          <p v-else class="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">Belum ada pemetaan roadmap untuk cakupan ini.</p>
        </template>
      </div>
    </transition>
  </div>
</template>

<script setup>
import { icon } from '../components/ui/icons.js'
import { ref, computed } from 'vue'
import { prodiRegistry } from '../data/prodi/index.js'
import { useFilters } from '../composables/useFilters.js'
import SingleProdiNote from '../components/ui/SingleProdiNote.vue'
import { syncLabel } from '../utils/format.js'
import PageHeader from '../components/ui/PageHeader.vue'
import TabNav from '../components/ui/TabNav.vue'
import SintaStatistics from '../components/SintaStatistics.vue'
import ResearchGallery from '../components/ResearchGallery.vue'
import ResearchInsight from '../components/ResearchInsight.vue'
import RoadmapMapping from '../components/RoadmapMapping.vue'
import PublicationExplorer from '../components/PublicationExplorer.vue'

const StatIcon = icon('chart')
const GalleryIcon = icon('gallery')
const MappingIcon = icon('target')

const tabs = [
  { key: 'statistik', label: 'Statistik', icon: StatIcon },
  { key: 'publikasi', label: 'Publikasi Terpadu', icon: icon('book') },
  { key: 'gallery', label: 'Penelitian & Luaran', icon: GalleryIcon },
  // key 'roadmap' dipertahankan agar tautan lama (?tab=roadmap) tetap jalan
  { key: 'roadmap', label: 'Peta & Arah Riset', icon: icon('tria') },
  { key: 'pemetaan', label: 'Pemetaan Roadmap', icon: MappingIcon },
]

const activeTab = ref('statistik')
const meta = syncLabel('SINTA')
// Pemetaan Roadmap butuh satu prodi: ambil dari filter global (atau prodi pertama yang punya pemetaan)
const { singleProdi } = useFilters()
const mapProdi = singleProdi(p => !!prodiRegistry[p.slug]?.roadmapMapping)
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
  transform: translateY(-8px);
}
</style>
