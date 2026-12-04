<template>
  <div class="space-y-6">
    <PageHeader
      title="Penelitian"
      description="Statistik, publikasi terpadu (SINTA + OpenAlex), penelitian & luaran, serta peta & arah riset (AI). Pemetaan judul terhadap roadmap ada di menu Roadmap FSTI."
      :meta="meta"
    />
    <TabNav v-model="activeTab" :tabs="tabs" />

    <!-- Tab Content -->
    <transition name="tab" mode="out-in">
      <div :key="activeTab">
        <SintaStatistics v-if="activeTab === 'statistik'" />
        <PublicationExplorer v-else-if="activeTab === 'publikasi'" />
        <ResearchGallery v-else-if="activeTab === 'gallery'" mode="research" initial-tab="research" />
        <ResearchInsight v-else-if="activeTab === 'roadmap'" />
      </div>
    </transition>
  </div>
</template>

<script setup>
import { icon } from '../components/ui/icons.js'
import { ref } from 'vue'
import { syncLabel } from '../utils/format.js'
import PageHeader from '../components/ui/PageHeader.vue'
import TabNav from '../components/ui/TabNav.vue'
import SintaStatistics from '../components/SintaStatistics.vue'
import ResearchGallery from '../components/ResearchGallery.vue'
import ResearchInsight from '../components/ResearchInsight.vue'
import PublicationExplorer from '../components/PublicationExplorer.vue'

const StatIcon = icon('chart')
const GalleryIcon = icon('gallery')

const tabs = [
  { key: 'statistik', label: 'Statistik', icon: StatIcon },
  { key: 'publikasi', label: 'Publikasi Terpadu', icon: icon('book') },
  { key: 'gallery', label: 'Penelitian & Luaran', icon: GalleryIcon },
  // key 'roadmap' dipertahankan agar tautan lama (?tab=roadmap) tetap jalan
  { key: 'roadmap', label: 'Peta & Arah Riset', icon: icon('tria') },
]

const activeTab = ref('statistik')
const meta = syncLabel('SINTA')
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
