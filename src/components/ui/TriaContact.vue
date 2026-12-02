<template>
  <!-- Kontak pengelola TRIA/SITRIA: muncul saat pengguna butuh bantuan (kuota habis, galat, minta analisis terbaru) -->
  <div v-if="variant === 'card'" class="tria-contact flex items-center gap-3 rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50/80 to-white p-3.5">
    <img :src="photo" alt="" class="h-11 w-11 shrink-0 rounded-full border-2 border-white object-cover shadow-sm" />
    <div class="min-w-0 flex-1">
      <p class="text-sm font-semibold text-slate-800">{{ title }}</p>
      <p class="mt-0.5 text-xs leading-relaxed text-slate-600">
        Hubungi <strong class="text-slate-800">Aidil Saputra Kirsan (ADL)</strong>, dosen Sistem Informasi, pengelola SITRIA.
      </p>
    </div>
    <a
      :href="mailto"
      class="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-violet-600 px-3 py-2 text-xs font-bold text-white shadow-sm shadow-violet-600/30 hover:bg-violet-700"
    >
      <Icon name="mail" class="h-4 w-4" style="--si-bg: #7c3aed" /> <span class="hidden sm:inline">Kirim email</span>
    </a>
  </div>

  <!-- Versi ringkas satu baris -->
  <a v-else :href="mailto" class="group inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1 pr-3 text-xs text-slate-600 transition-colors hover:border-violet-200 hover:text-violet-800">
    <img :src="photo" alt="" class="h-6 w-6 rounded-full object-cover" />
    <span>{{ title }} <strong class="font-semibold text-slate-800 group-hover:text-violet-800">Hubungi ADL</strong></span>
    <Icon name="mail" class="h-3.5 w-3.5 text-slate-400 group-hover:text-violet-600" />
  </a>
</template>

<script setup>
import { computed } from 'vue'
import Icon from './Icon.vue'

const EMAIL = 'aidil@lecturer.itk.ac.id'

const props = defineProps({
  variant: { type: String, default: 'card' }, // card | inline
  title: { type: String, default: 'Butuh bantuan dengan TRIA?' },
  subject: { type: String, default: 'Bantuan TRIA SITRIA' },
})

const photo = `${import.meta.env.BASE_URL}images/profil.jpg`
const mailto = computed(() => `mailto:${EMAIL}?subject=${encodeURIComponent(props.subject)}`)
</script>
