<template>
  <!-- Muncul bila tampilan per-prodi dipakai saat cakupan masih jurusan / FSTI -->
  <p v-if="!selectedProdi" class="mb-4 rounded-xl border border-indigo-100 bg-indigo-50/60 px-4 py-2.5 text-sm text-slate-600">
    Tampilan ini per prodi. Menampilkan <strong class="text-slate-900">{{ prodi.name }}</strong>;
    pilih prodi lain lewat filter <strong>Cakupan</strong> di atas.
  </p>
</template>

<script setup>
import { useFilters } from '../../composables/useFilters.js'

defineProps({ prodi: { type: Object, required: true } })
const { selectedProdi } = useFilters()
</script>
