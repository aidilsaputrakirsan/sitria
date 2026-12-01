<template>
  <!-- Filter global: berlaku di semua menu & tersimpan di URL -->
  <div v-if="show.scope || show.periode" class="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white/90 px-3 py-2 shadow-sm backdrop-blur">
    <label v-if="show.scope" class="flex items-center gap-2 text-sm">
      <span class="font-medium text-slate-500">Cakupan</span>
      <select
        v-model="scope"
        aria-label="Pilih cakupan: fakultas, jurusan, atau program studi"
        class="rounded-lg border border-slate-200 bg-white py-1.5 pl-2.5 pr-8 font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-200"
      >
        <option value="">Semua FSTI</option>
        <optgroup v-for="g in groups" :key="g.slug" :label="`Jurusan ${g.name}`">
          <option :value="g.slug">Seluruh jurusan {{ g.short }}</option>
          <option v-for="p in g.prodi" :key="p.slug" :value="p.slug">{{ p.name }}</option>
        </optgroup>
      </select>
    </label>

    <label v-if="show.periode" class="flex items-center gap-2 text-sm">
      <span class="font-medium text-slate-500">Periode</span>
      <select
        v-model="periodeKey"
        aria-label="Pilih periode tahun"
        class="rounded-lg border border-slate-200 bg-white py-1.5 pl-2.5 pr-8 font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-200"
      >
        <option v-for="o in periodeOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
      </select>
    </label>

    <span v-if="show.scope && !show.periode" class="text-xs text-slate-400">Periode tidak berlaku di menu ini</span>

    <button
      type="button"
      @click="copyLink"
      class="ml-auto inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors"
      :aria-label="copied ? 'Tautan tersalin' : 'Salin tautan tampilan ini'"
    >
      <svg class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
        <path v-if="!copied" stroke-linecap="round" stroke-linejoin="round" d="M13.83 10.17a4 4 0 010 5.66l-3 3a4 4 0 01-5.66-5.66l1.5-1.5m5.5-1.5a4 4 0 010-5.66l3-3a4 4 0 015.66 5.66l-1.5 1.5" />
        <path v-else stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
      </svg>
      {{ copied ? 'Tersalin' : 'Salin tautan' }}
    </button>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { prodiList, jurusanList } from '../../data/prodi/index.js'
import { useFilters, periodeOptions } from '../../composables/useFilters.js'

const route = useRoute()
const { scope, periodeKey } = useFilters()

const show = computed(() => {
  const f = route.meta.filters || []
  return { scope: f.includes('scope'), periode: f.includes('periode') }
})

const groups = jurusanList
  .map(j => ({ ...j, prodi: prodiList.filter(p => p.hasData && p.jurusanSlug === j.slug) }))
  .filter(g => g.prodi.length)

const copied = ref(false)
async function copyLink() {
  try {
    await navigator.clipboard.writeText(location.href)
    copied.value = true
    setTimeout(() => (copied.value = false), 1800)
  } catch { /* clipboard tidak tersedia */ }
}
</script>
