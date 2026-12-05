<template>
  <div class="flex h-screen h-dvh bg-slate-50 text-slate-600 font-sans selection:bg-rose-500/30" @keydown.esc="mobileMenuOpen = false">
    <a href="#konten" class="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-blue-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white">Lewati ke konten</a>
    <!-- Sidebar -->
    <aside 
      class="fixed inset-y-0 left-0 z-50 w-72 bg-white border-r border-slate-200 transform transition-transform duration-300 ease-in-out md:translate-x-0 md:static md:inset-0 flex flex-col"
      :class="mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'"
    >
      <!-- Sidebar Header -->
      <div class="h-20 flex items-center px-5 border-b border-slate-100">
        <div class="flex items-center gap-3 w-full">
          <div class="w-12 h-12 flex items-center justify-center shrink-0">
            <img :src="`${baseUrl}images/logo-mark.png`" alt="SITRIA" class="w-full h-full object-contain" />
          </div>
          <div class="flex-1 min-w-0">
            <h1 class="font-black text-lg tracking-tight leading-tight">
              <GradientText :colors="['#1e3a8a', '#2563eb', '#38bdf8', '#2563eb', '#1e3a8a']" :animation-speed="10">SITRIA</GradientText>
              <span class="text-slate-300 font-bold"> · </span><span class="text-slate-700">FSTI</span>
            </h1>
            <p class="text-xs text-slate-500 leading-tight mt-0.5">Sistem Informasi Tridarma Akademik</p>
          </div>
        </div>
      </div>

      <!-- Quick Search Trigger -->
      <div class="px-3 pt-4">
        <button
          type="button"
          class="flex w-full items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2 text-left text-xs font-medium text-slate-500 transition-colors hover:border-slate-300 hover:bg-white hover:text-slate-800"
          @click="quickSearchOpen = true"
        >
          <Icon name="search" class="h-4 w-4 shrink-0 text-slate-400" />
          <span class="flex-1 truncate">Cari dosen, prodi, menu…</span>
          <kbd class="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-500">⌘K</kbd>
        </button>
      </div>

      <!-- Navigation -->
      <nav aria-label="Menu utama" class="flex-1 overflow-y-auto py-3 px-3 space-y-0.5 custom-scrollbar">
        <template v-for="item in menuItems" :key="item.isHeader ? `h-${item.label}` : item.path">
          <p v-if="item.isHeader" class="px-3 pt-5 pb-1.5 text-xs font-semibold text-slate-500">{{ item.label }}</p>
          <router-link
            v-else
            :to="item.path"
            :aria-current="isActive(item.path) ? 'page' : undefined"
            class="flex items-center gap-3 rounded-xl px-2 py-1.5 text-sm transition-colors"
            :class="isActive(item.path)
              ? 'bg-slate-100 font-semibold text-slate-900'
              : 'font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-900'"
          >
            <IconTile
              :icon="item.icon"
              :color="item.color"
              size="sm"
              :solid="isActive(item.path)"
            />
            <span>{{ item.label }}</span>
          </router-link>
        </template>
      </nav>

      <!-- Sumber data + kredit (ringkas) -->
      <div class="px-5 pt-4 pb-5 border-t border-slate-100 space-y-4">
        <div>
          <p class="mb-2 text-xs font-semibold text-slate-500">Sumber data</p>
          <div class="flex flex-wrap gap-x-3 gap-y-1.5">
            <a
              v-for="src in dataSources"
              :key="src.label"
              :href="src.href"
              target="_blank"
              rel="noopener"
              class="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-blue-600 transition-colors"
            >
              <span class="w-1.5 h-1.5 rounded-full" :class="src.dot"></span>{{ src.label }}
            </a>
          </div>
        </div>
        <a href="https://fsti.itk.ac.id" target="_blank" rel="noopener" class="inline-block opacity-90 hover:opacity-100 transition-opacity dark:rounded-xl dark:bg-white/95 dark:px-2.5 dark:py-1.5" title="Fakultas Sains dan Teknologi Informasi ITK">
          <img :src="`${baseUrl}images/logo-fsti.png`" alt="FSTI ITK" class="h-9 w-auto" />
        </a>
        <div class="flex items-center gap-2.5">
          <img :src="`${baseUrl}images/profil.jpg`" alt="ADL" class="w-8 h-8 rounded-full object-cover border-2 border-white shadow-sm shrink-0" />
          <p class="text-xs text-slate-500 leading-tight flex-1">Dibuat oleh <span class="font-black text-slate-700">ADL</span></p>
          <button
            type="button"
            @click="toggleTheme"
            :aria-label="isDark ? 'Ganti ke tema terang' : 'Ganti ke tema gelap'"
            :title="isDark ? 'Mode Terang' : 'Mode Gelap'"
            class="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 transition-colors hover:border-slate-300 hover:text-slate-900"
          >
            <svg v-if="isDark" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="4" /><path stroke-linecap="round" d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41" />
            </svg>
            <svg v-else class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          </button>
          <button @click="logout" class="text-xs font-semibold text-slate-500 hover:text-rose-600 transition-colors">Keluar</button>
        </div>
      </div>
    </aside>

    <!-- Overlay for mobile -->
    <div 
      v-if="mobileMenuOpen" 
      class="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-40 md:hidden transition-opacity"
      @click="mobileMenuOpen = false"
    ></div>

    <!-- Main Content Area -->
    <main class="flex-1 flex flex-col min-w-0 overflow-hidden bg-slate-50 relative">
      <!-- Bingkai atas: di mobile menyusut saat scroll ke bawah, muncul lagi saat scroll ke atas -->
      <!-- (halaman chat: header tetap, tidak ikut menyusut — seperti aplikasi chat) -->
      <div class="chrome shrink-0 z-30" :class="{ 'is-hidden': chromeHidden && !isChat }">
      <div class="chrome-inner">
      <!-- Top Bar Mobile: halaman chat (TRIA) ala aplikasi Claude — menu · judul · aksi percakapan -->
      <div v-if="isChat" class="md:hidden h-14 bg-white/80 backdrop-blur-md border-b border-slate-200 grid grid-cols-[2.75rem_1fr_auto] items-center gap-1 px-2">
        <button @click="mobileMenuOpen = true" aria-label="Buka menu" :aria-expanded="mobileMenuOpen" class="flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100">
          <Icon name="menu" class="h-6 w-6" />
        </button>
        <div class="flex min-w-0 items-center justify-center gap-2">
          <TriaLogo :size="24" />
          <span class="truncate text-[15px] font-bold text-slate-900">TRIA</span>
        </div>
        <!-- Tombol aksi dari AsistenView (percakapan baru) di-teleport ke sini -->
        <div id="chat-actions" class="flex min-w-[2.75rem] items-center justify-end"></div>
      </div>
      <!-- Top Bar Mobile -->
      <div v-else class="md:hidden h-14 bg-white/80 backdrop-blur-md border-b border-slate-200 flex items-center justify-between px-4">
         <div class="flex items-center gap-2.5">
            <div class="w-9 h-9 flex items-center justify-center">
              <img :src="`${baseUrl}images/logo-mark.png`" alt="SITRIA" class="w-full h-full object-contain" />
            </div>
            <div class="flex flex-col leading-tight">
              <span class="font-bold text-slate-800 text-sm">SITRIA <span class="text-slate-400">·</span> FSTI</span>
              <span class="text-[11px] text-slate-400">Tridarma Akademik</span>
            </div>
         </div>
         <div class="flex items-center gap-1">
           <button @click="toggleTheme" :aria-label="isDark ? 'Ganti ke tema terang' : 'Ganti ke tema gelap'" class="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors">
             <svg v-if="isDark" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
               <circle cx="12" cy="12" r="4" /><path stroke-linecap="round" d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41" />
             </svg>
             <svg v-else class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
               <path stroke-linecap="round" stroke-linejoin="round" d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
             </svg>
           </button>
           <button @click="quickSearchOpen = true" aria-label="Pencarian cepat" class="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors">
             <Icon name="search" class="w-5 h-5" />
           </button>
         </div>
      </div>

      <!-- Global Filter Topbar (menempel rapi di atas area scroll, tidak menutupi konten) -->
      <GlobalFilters />
      </div>
      </div>

      <!-- Content -->
      <!-- id dipakai Vue Bits FadeContent (GSAP ScrollTrigger) sebagai scroller -->
      <div id="snap-main-container" class="flex-1 overflow-y-auto custom-scrollbar p-3 sm:p-4 md:px-8 md:py-6 scroll-smooth">
        <div id="konten" tabindex="-1" class="max-w-7xl mx-auto w-full focus:outline-none">
           <router-view v-slot="{ Component }">
            <transition 
              name="page" 
              mode="out-in"
              enter-active-class="transition-all duration-300 ease-out"
              leave-active-class="transition-all duration-200 ease-in"
              enter-from-class="opacity-0 translate-y-4"
              enter-to-class="opacity-100 translate-y-0"
              leave-from-class="opacity-100 translate-y-0"
              leave-to-class="opacity-0 -translate-y-4"
            >
              <component :is="Component" />
            </transition>
          </router-view>
        </div>
      </div>
      <!-- Navigasi bawah (mobile). Bagian dari kolom flex, jadi tidak menutupi konten. Disembunyikan di halaman chat. -->
      <BottomNav v-if="!isChat" @menu="mobileMenuOpen = true" />
    </main>
    <QuickSearch v-model:open="quickSearchOpen" />
  </div>
</template>

<script setup>
import Icon from '../components/ui/Icon.vue'
import IconTile from '../components/ui/IconTile.vue'
import { icon } from '../components/ui/icons.js'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useMainScroll } from '../composables/useMainScroll.js'
import { useRoute } from 'vue-router'
import GradientText from '../components/vue-bits/GradientText.vue'
import { supabase } from '../lib/supabase.js'
import GlobalFilters from '../components/ui/GlobalFilters.vue'
import QuickSearch from '../components/ui/QuickSearch.vue'
import BottomNav from '../components/ui/BottomNav.vue'
import TriaLogo from '../components/ui/TriaLogo.vue'
import { useTheme } from '../composables/useTheme.js'

const { isDark, toggleTheme } = useTheme()
const mobileMenuOpen = ref(false)
const quickSearchOpen = ref(false)
const baseUrl = import.meta.env.BASE_URL
const logout = () => supabase.auth.signOut()
const isActive = path => route.path === path || route.path.startsWith(path + '/')
const route = useRoute()
const isChat = computed(() => !!route.meta.chat)

// Tutup menu mobile setiap kali pindah halaman
watch(() => route.path, () => { mobileMenuOpen.value = false; showChrome() })

// Header auto-hide (mobile) — status scroll dipakai bersama GlobalFilters
const { chromeHidden, attach, detach, showChrome } = useMainScroll()
onMounted(attach)
onBeforeUnmount(detach)

const dataSources = [
  { label: 'SINTA', href: 'https://sinta.kemdiktisaintek.go.id', dot: 'bg-blue-400' },
  { label: 'OpenAlex', href: 'https://openalex.org/institutions/I4210113440', dot: 'bg-violet-400' },
  { label: 'Google Scholar', href: 'https://scholar.google.com', dot: 'bg-emerald-400' },
  { label: 'PDDikti', href: 'https://pddikti.kemdiktisaintek.go.id', dot: 'bg-amber-400' },
  { label: 'Repository ITK', href: 'https://repository.itk.ac.id', dot: 'bg-purple-400' },
]

// Ikon menu (set SITRIA, src/components/ui/Icon.vue)
const DashboardIcon = icon('dashboard')
const TeachingIcon = icon('teaching')
const ResearchIcon = icon('research')
const ServiceIcon = icon('community')
const ExpertiseIcon = icon('expert')
const DosenIcon = icon('idcard')
const FundingIcon = icon('funding')
const SourceIcon = icon('layers')

const menuItems = [
  { path: '/dashboard', label: 'Ringkasan', icon: DashboardIcon, color: '#475569' },
  { path: '/roadmap', label: 'Roadmap FSTI', icon: icon('roadmap'), color: '#0f766e' },

  { isHeader: true, label: 'Tridarma' },
  { path: '/pengajaran', label: 'Pengajaran', icon: TeachingIcon, color: '#0891b2' },
  { path: '/penelitian', label: 'Penelitian', icon: ResearchIcon, color: '#2563eb' },
  { path: '/pengabdian', label: 'Pengabdian', icon: ServiceIcon, color: '#059669' },

  { isHeader: true, label: 'Analitik' },
  { path: '/tria', label: 'Tanya TRIA', icon: icon('tria'), color: '#7c3aed' },

  { isHeader: true, label: 'Pendukung' },
  { path: '/dosen', label: 'Dosen & Pakar', icon: DosenIcon, color: '#7c3aed' },
  { path: '/sdm-pakar', label: 'Akreditasi & Mutu', icon: ExpertiseIcon, color: '#4f46e5' },
  { path: '/funding', label: 'Pendanaan', icon: FundingIcon, color: '#d97706' },
  { path: '/sumber-data', label: 'Sumber Data', icon: SourceIcon, color: '#64748b' },
]
</script>

<style scoped>
/* Bingkai atas mobile: collapse tinggi lewat grid-rows (tanpa tinggi tetap) */
.chrome {
  display: grid;
  grid-template-rows: 1fr;
  transition: grid-template-rows .25s ease;
}
.chrome-inner { min-height: 0; overflow: hidden; }
@media (max-width: 767.98px) {
  .chrome.is-hidden { grid-template-rows: 0fr; }
}
@media (prefers-reduced-motion: reduce) {
  .chrome { transition: none; }
}

/* Custom Scrollbar */
.custom-scrollbar::-webkit-scrollbar {
  width: 5px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background-color: #cbd5e1;
  border-radius: 20px;
}
.custom-scrollbar:hover::-webkit-scrollbar-thumb {
  background-color: #94a3b8;
}

</style>
