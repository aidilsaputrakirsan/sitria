<template>
  <button
    type="button"
    :disabled="busy"
    @click="run"
    class="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-60"
    :class="primary ? 'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700' : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:text-emerald-700'"
  >
    <svg v-if="!busy" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
      <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v12m0 0l-4-4m4 4l4-4M4 20h16" />
    </svg>
    <svg v-else class="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3" class="opacity-25" />
      <path fill="currentColor" class="opacity-75" d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z" />
    </svg>
    {{ busy ? 'Menyiapkan…' : label }}
  </button>
</template>

<script setup>
import { ref } from 'vue'

const props = defineProps({
  label: { type: String, default: 'Unduh Excel' },
  primary: { type: Boolean, default: false },
  // fungsi async yang membuat & mengunduh file
  action: { type: Function, required: true },
})
const busy = ref(false)
async function run() {
  busy.value = true
  try { await props.action() }
  catch (e) { console.error(e); alert('Gagal membuat file Excel.') }
  finally { busy.value = false }
}
</script>
