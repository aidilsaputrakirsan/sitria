<template>
  <div class="space-y-6">
    <PageHeader
      title="Pengabdian kepada Masyarakat"
      description="Kegiatan PkM dosen beserta pendanaan dan luarannya."
      :meta="meta"
    >
      <template #actions>
        <router-link
          :to="{ name: 'Roadmap', query: { ...$route.query, tab: 'pemetaan', jenis: 'pkm' } }"
          class="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-teal-300 hover:text-teal-700"
        >
          <Icon name="roadmap" class="h-4 w-4" /> Pemetaan PkM ke Roadmap FSTI
        </router-link>
      </template>
    </PageHeader>

    <ResearchGallery mode="services" initial-tab="services" />
  </div>
</template>

<script setup>
import { syncLabel } from '../utils/format.js'
import Icon from '../components/ui/Icon.vue'
import PageHeader from '../components/ui/PageHeader.vue'
import ResearchGallery from '../components/ResearchGallery.vue'

const meta = syncLabel('SINTA')
</script>
