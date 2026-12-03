<template>
  <!-- Panel samping untuk rincian/bukti di balik sebuah angka. Tutup: tombol, klik latar, atau Esc. -->
  <Teleport to="body">
    <Transition name="drawer">
      <div v-if="open" class="fixed inset-0 z-50 flex justify-end bg-slate-900/30 backdrop-blur-sm" @click.self="$emit('close')" @keydown.esc="$emit('close')">
        <aside class="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl" role="dialog" aria-modal="true" :aria-label="title">
          <div class="flex items-start justify-between gap-3 border-b border-slate-100 p-5">
            <div class="min-w-0">
              <slot name="eyebrow" />
              <h3 class="text-base font-black text-slate-900">{{ title }}</h3>
              <p v-if="subtitle" class="mt-1 text-xs text-slate-500">{{ subtitle }}</p>
            </div>
            <button ref="closeBtn" type="button" aria-label="Tutup" class="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" @click="$emit('close')">
              <Icon name="close" class="h-5 w-5" />
            </button>
          </div>
          <div class="flex-1 overflow-y-auto px-5">
            <slot />
          </div>
          <div v-if="$slots.footer" class="border-t border-slate-100 p-4">
            <slot name="footer" />
          </div>
        </aside>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { nextTick, ref, watch } from 'vue'
import Icon from './Icon.vue'

const props = defineProps({
  open: { type: Boolean, default: false },
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
})
defineEmits(['close'])

const closeBtn = ref(null)
watch(() => props.open, v => { if (v) nextTick(() => closeBtn.value?.focus()) })
</script>

<style scoped>
.drawer-enter-active, .drawer-leave-active { transition: opacity .2s ease; }
.drawer-enter-active aside, .drawer-leave-active aside { transition: transform .25s cubic-bezier(.22, 1, .36, 1); }
.drawer-enter-from, .drawer-leave-to { opacity: 0; }
.drawer-enter-from aside, .drawer-leave-to aside { transform: translateX(24px); }
@media (prefers-reduced-motion: reduce) {
  .drawer-enter-active, .drawer-leave-active, .drawer-enter-active aside, .drawer-leave-active aside { transition: none; }
}
</style>
