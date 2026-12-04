<template>
  <div class="space-y-6">
    <PageHeader
      title="Akreditasi & Mutu"
      description="Simulasi rasio DTPS & ekspor LKPS, serta audit kualitas data dosen lintas prodi untuk persiapan akreditasi dan AMI."
      :meta="meta"
    />
    <TabNav v-model="activeTab" :tabs="tabs" />

    <!-- Tab Content -->
    <transition name="tab" mode="out-in">
      <div :key="activeTab">
        <DTPSAkreditasi v-if="activeTab === 'akreditasi'" />
        <DataQualityAudit v-else-if="activeTab === 'kualitas'" />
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
import DataQualityAudit from '../components/DataQualityAudit.vue'

const tabs = [
  { key: 'akreditasi', label: 'DTPS Akreditasi', icon: icon('document') },
  { key: 'kualitas', label: 'Audit Kualitas Data', icon: icon('check') },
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
