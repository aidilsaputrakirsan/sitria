<template>
  <p class="flex items-start gap-2 text-xs leading-relaxed text-slate-500">
    <Icon name="sparkle" class="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-500" />
    <span>
      <span class="font-bold text-violet-700">Disusun dengan bantuan AI (Claude)</span>
      <span class="text-slate-400"> · </span>
      <slot>Pengelompokan, narasi, dan saran disimpulkan dari seluruh judul karya. Gunakan sebagai bahan diskusi, bukan keputusan final.</slot>
    </span>
  </p>
</template>

<script setup>
import Icon from './Icon.vue'
</script>
