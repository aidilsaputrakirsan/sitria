<template>
  <header
    class="relative overflow-hidden rounded-2xl md:rounded-3xl border border-slate-200 bg-white shadow-sm"
    :class="interactive ? 'md:min-h-[168px]' : ''"
  >
    <!-- Latar interaktif (Vue Bits DotGrid): titik bereaksi pada kursor & klik -->
    <div v-if="interactive" class="absolute inset-0 hidden md:block opacity-70 [mask-image:linear-gradient(90deg,transparent_0%,black_55%)]">
      <DotGrid
        :dot-size="3"
        :gap="22"
        :base-color="isDark ? '#2a303c' : '#dbe3ef'"
        active-color="#3b82f6"
        :proximity="110"
        :shock-radius="220"
        :shock-strength="3"
        :glow="0.2"
      />
    </div>

    <div class="relative z-10 flex flex-col gap-3 p-4 sm:p-6 md:gap-4 md:flex-row md:items-end md:justify-between md:p-8 pointer-events-none">
      <div class="min-w-0 max-w-3xl">
        <p v-if="eyebrow" class="mb-1 text-sm font-semibold text-blue-600">{{ eyebrow }}</p>
        <h1 class="page-title font-display text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900">{{ title }}</h1>
        <p v-if="description || $slots.description" class="mt-1.5 line-clamp-3 text-sm leading-relaxed text-slate-500 md:mt-2 md:line-clamp-none">
          <slot name="description">{{ description }}</slot>
        </p>
        <p v-if="meta" class="mt-3 inline-flex items-center gap-2 text-xs font-medium text-slate-500">
          <span class="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
          {{ meta }}
        </p>
      </div>
      <div v-if="$slots.actions" class="shrink-0 pointer-events-auto">
        <slot name="actions" />
      </div>
    </div>
  </header>
</template>

<script setup>
import DotGrid from '../vue-bits/DotGrid.vue'
import { useTheme } from '../../composables/useTheme.js'

const { isDark } = useTheme()

defineProps({
  title: { type: String, required: true },
  description: { type: String, default: '' },
  eyebrow: { type: String, default: '' },
  meta: { type: String, default: '' },
  // true = pakai latar DotGrid interaktif (dipakai di halaman Ringkasan)
  interactive: { type: Boolean, default: false },
})
</script>

<style scoped>
/* Muncul halus sekali saat halaman dibuka (dimatikan oleh prefers-reduced-motion di style.css) */
.page-title { animation: title-in 0.35s ease-out both; }
@keyframes title-in { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
</style>
