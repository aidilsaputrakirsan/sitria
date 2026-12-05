<template>
  <!-- Navigasi bawah (mobile saja). 5 tujuan utama; "Tridarma" membuka pilihan 3 darma, "Menu" membuka sidebar. -->
  <nav class="bottom-nav md:hidden shrink-0 border-t border-slate-200 bg-white/95 backdrop-blur-md" aria-label="Navigasi utama">
    <ul class="mx-auto grid max-w-lg grid-cols-5">
      <li v-for="t in tabs" :key="t.key">
        <component
          :is="t.to ? 'router-link' : 'button'"
          v-bind="t.to ? { to: t.to } : { type: 'button' }"
          class="tab"
          :class="{ 'is-active': t.active, 'is-tria': t.key === 'tria' }"
          :aria-current="t.active && t.to ? 'page' : undefined"
          :aria-expanded="t.key === 'tridarma' ? tridarmaOpen : undefined"
          @click="t.onClick?.()"
        >
          <span class="tab-icon">
            <Icon :name="t.icon" class="h-[22px] w-[22px]" :stroke="t.active ? 2.2 : 1.8" />
          </span>
          <span class="tab-label">{{ t.label }}</span>
        </component>
      </li>
    </ul>
  </nav>

  <SideDrawer :open="tridarmaOpen" title="Tridarma" subtitle="Pilih darma yang ingin dilihat" @close="tridarmaOpen = false">
    <ul class="space-y-2 py-4">
      <li v-for="d in tridarma" :key="d.path">
        <router-link
          :to="d.path"
          class="flex items-center gap-3 rounded-2xl border p-3.5 transition-colors"
          :class="isActive(d.path) ? 'border-blue-200 bg-blue-50' : 'border-slate-200 hover:bg-slate-50'"
          @click="tridarmaOpen = false"
        >
          <IconTile :name="d.icon" :color="d.color" size="sm" />
          <span class="min-w-0 flex-1">
            <span class="block text-sm font-bold text-slate-800">{{ d.label }}</span>
            <span class="block text-xs text-slate-500">{{ d.desc }}</span>
          </span>
          <Icon name="chevron-right" class="h-4 w-4 text-slate-400" />
        </router-link>
      </li>
    </ul>
  </SideDrawer>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import Icon from './Icon.vue'
import IconTile from './IconTile.vue'
import SideDrawer from './SideDrawer.vue'

const emit = defineEmits(['menu'])
const route = useRoute()
const tridarmaOpen = ref(false)
watch(() => route.path, () => { tridarmaOpen.value = false })

const isActive = p => route.path === p || route.path.startsWith(p + '/')

const tridarma = [
  { path: '/pengajaran', label: 'Pengajaran', desc: 'Mata kuliah & bimbingan tugas akhir', icon: 'teaching', color: '#0891b2' },
  { path: '/penelitian', label: 'Penelitian', desc: 'Hibah, publikasi, HKI, buku', icon: 'research', color: '#2563eb' },
  { path: '/pengabdian', label: 'Pengabdian', desc: 'Kegiatan PkM & luarannya', icon: 'community', color: '#059669' },
]

const tabs = computed(() => [
  { key: 'home', label: 'Ringkasan', icon: 'dashboard', to: '/dashboard', active: isActive('/dashboard') },
  {
    key: 'tridarma', label: 'Tridarma', icon: 'research',
    active: tridarma.some(d => isActive(d.path)),
    onClick: () => { tridarmaOpen.value = true },
  },
  { key: 'tria', label: 'TRIA', icon: 'tria', to: '/tria', active: isActive('/tria') },
  { key: 'dosen', label: 'Dosen', icon: 'idcard', to: '/dosen', active: isActive('/dosen') },
  { key: 'menu', label: 'Lainnya', icon: 'menu', active: false, onClick: () => emit('menu') },
])
</script>

<style scoped>
.bottom-nav { padding-bottom: env(safe-area-inset-bottom); }
.tab {
  display: flex;
  min-height: 3.5rem;
  width: 100%;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: .125rem;
  color: rgb(100 116 139);
  -webkit-tap-highlight-color: transparent;
}
.tab:focus-visible { outline: 2px solid rgb(96 165 250); outline-offset: -4px; border-radius: .75rem; }
.tab-icon {
  display: inline-flex;
  height: 1.75rem;
  width: 3rem;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  transition: background-color .2s ease, color .2s ease;
}
.tab-label { font-size: 11px; font-weight: 600; line-height: 1; }
.tab.is-active { color: rgb(29 78 216); }
.tab.is-active .tab-icon { background: rgb(219 234 254); }
.tab.is-tria.is-active { color: rgb(109 40 217); }
.tab.is-tria.is-active .tab-icon { background: rgb(237 233 254); }
@media (prefers-reduced-motion: reduce) { .tab-icon { transition: none; } }
</style>

<style>
html.dark .bottom-nav { background: rgba(22, 27, 34, 0.95) !important; border-color: #2a303c !important; }
html.dark .bottom-nav .tab { color: #8b949e; }
html.dark .bottom-nav .tab.is-active { color: #93c5fd; }
html.dark .bottom-nav .tab.is-active .tab-icon { background: rgba(59, 130, 246, 0.18); }
html.dark .bottom-nav .tab.is-tria.is-active { color: #c4b5fd; }
html.dark .bottom-nav .tab.is-tria.is-active .tab-icon { background: rgba(139, 92, 246, 0.2); }
</style>
