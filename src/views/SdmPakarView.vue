<template>
  <div class="space-y-6">
    <PageHeader
      title="SDM & Pakar"
      description="Simulasi rasio DTPS untuk akreditasi dan pencarian dosen pakar berdasarkan ide penelitian."
      :meta="meta"
    />
    <TabNav v-model="activeTab" :tabs="tabs" />

    <!-- Tab Content -->
    <transition name="tab" mode="out-in">
      <div :key="activeTab">
        <DTPSAkreditasi v-if="activeTab === 'akreditasi'" />
        <ExpertiseFinder v-else-if="activeTab === 'pakar'" />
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
import DTPSAkreditasi from '../components/DTPSAkreditasi.vue'
import ExpertiseFinder from '../components/ExpertiseFinder.vue'

const DTPSIcon = icon('document')
const ExpertiseIcon = icon('expert')

const tabs = [
  { key: 'akreditasi', label: 'DTPS Akreditasi', icon: DTPSIcon },
  { key: 'pakar', label: 'Cari Pakar', icon: ExpertiseIcon },
]

const activeTab = ref('akreditasi')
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
