<template>
  <button
    type="button"
    :disabled="busy"
    @click="run"
    class="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-60"
    :class="primary ? 'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700' : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:text-emerald-700'"
  >
    <Icon v-if="!busy" name="download" class="h-4 w-4" />
    <Icon v-else name="spinner" class="h-4 w-4" />
    {{ busy ? 'Menyiapkan…' : label }}
  </button>
</template>

<script setup>
import Icon from './Icon.vue'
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
