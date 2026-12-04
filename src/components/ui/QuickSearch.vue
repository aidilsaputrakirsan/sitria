<template>
  <teleport to="body">
    <transition name="qs">
      <div
        v-if="open"
        class="fixed inset-0 z-[70] flex items-start justify-center bg-slate-900/40 p-4 pt-[12vh] backdrop-blur-xs"
        role="dialog"
        aria-modal="true"
        aria-label="Pencarian cepat"
        @click.self="close"
      >
        <div class="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
          <!-- Input -->
          <div class="flex items-center gap-3 border-b border-slate-100 px-4 py-3">
            <Icon name="search" class="h-5 w-5 shrink-0 text-slate-400" />
            <input
              ref="inputRef"
              v-model="q"
              type="search"
              placeholder="Cari dosen, prodi, atau menu…"
              aria-label="Ketik kata kunci pencarian cepat"
              class="w-full bg-transparent text-sm text-slate-900 placeholder-slate-400 focus:outline-none"
              @keydown.down.prevent="move(1)"
              @keydown.up.prevent="move(-1)"
              @keydown.enter.prevent="selectActive"
              @keydown.esc.prevent="close"
            />
            <kbd class="hidden rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] font-semibold text-slate-500 sm:inline">Esc</kbd>
          </div>

          <!-- Hasil -->
          <div class="max-h-[60vh] overflow-y-auto p-2">
            <template v-if="flatItems.length">
              <div v-for="group in grouped" :key="group.label" class="mb-2 last:mb-0">
                <p class="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">{{ group.label }}</p>
                <ul>
                  <li v-for="item in group.items" :key="item.id">
                    <button
                      type="button"
                      class="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm transition-colors"
                      :class="flatItems[activeIdx]?.id === item.id ? 'bg-blue-50 text-blue-900' : 'text-slate-700 hover:bg-slate-50'"
                      @mouseenter="activeIdx = flatItems.findIndex(x => x.id === item.id)"
                      @click="go(item)"
                    >
                      <div class="flex min-w-0 items-center gap-2.5">
                        <Icon :name="item.icon" class="h-4 w-4 shrink-0 text-slate-500" />
                        <div class="min-w-0">
                          <p class="truncate font-semibold">{{ item.title }}</p>
                          <p v-if="item.sub" class="truncate text-xs text-slate-500">{{ item.sub }}</p>
                        </div>
                      </div>
                      <span v-if="item.badge" class="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">{{ item.badge }}</span>
                    </button>
                  </li>
                </ul>
              </div>
            </template>
            <p v-else class="py-10 text-center text-sm text-slate-500">
              Tidak ada hasil untuk “{{ q }}”.
            </p>
          </div>

          <!-- Footer hint -->
          <div class="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-4 py-2 text-[11px] text-slate-500">
            <span>↑↓ pilih · Enter buka · Esc tutup</span>
            <span>{{ shortcutLabel }}</span>
          </div>
        </div>
      </div>
    </transition>
  </teleport>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { allLecturers } from '../../data/lecturers.js'
import { prodiList, prodiRegistry } from '../../data/prodi/index.js'
import Icon from './Icon.vue'

const open = defineModel('open', { default: false })
const router = useRouter()
const route = useRoute()

const q = ref('')
const activeIdx = ref(0)
const inputRef = ref(null)

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent || '')
const shortcutLabel = isMac ? '⌘K' : 'Ctrl+K'

const MENUS = [
  { id: 'm-dash', title: 'Ringkasan Tridarma', sub: 'KPI utama, roadmap, perbandingan prodi', icon: 'dashboard', to: { path: '/dashboard' } },
  { id: 'm-rm', title: 'Roadmap FSTI 2025–2029', sub: 'Capaian target, pilar & pemetaan AMI, grup riset', icon: 'roadmap', to: { path: '/roadmap' } },
  { id: 'm-ajar', title: 'Pengajaran', sub: 'Mata kuliah PDDikti & bimbingan TA', icon: 'teaching', to: { path: '/pengajaran' } },
  { id: 'm-riset', title: 'Penelitian', sub: 'Statistik, Publikasi Terpadu, Luaran, Peta Riset', icon: 'research', to: { path: '/penelitian' } },
  { id: 'm-pub', title: 'Publikasi Terpadu (SINTA + OpenAlex)', sub: 'Cari DOI, open access, belum di SINTA', icon: 'book', to: { path: '/penelitian', query: { tab: 'publikasi' } } },
  { id: 'm-pkm', title: 'Pengabdian kepada Masyarakat', sub: 'Kegiatan PkM, tren, dan pemetaan', icon: 'community', to: { path: '/pengabdian' } },
  { id: 'm-tria', title: 'Tanya TRIA (Asisten AI)', sub: 'Analisis tridarma berbasis data SITRIA', icon: 'tria', to: { path: '/tria' } },
  { id: 'm-dosen', title: 'Dosen & Pakar', sub: 'Direktori profil lengkap tiap dosen', icon: 'idcard', to: { path: '/dosen' } },
  { id: 'm-pakar', title: 'Cari Pakar & Pembimbing', sub: 'Cocokkan ide riset dengan kepakaran dosen', icon: 'expert', to: { path: '/dosen', query: { tab: 'pakar' } } },
  { id: 'm-dtps', title: 'Akreditasi & Mutu — DTPS', sub: 'Simulasi rasio DTPS & ekspor LKPS', icon: 'document', to: { path: '/sdm-pakar', query: { tab: 'akreditasi' } } },
  { id: 'm-audit', title: 'Audit Kualitas Data', sub: 'Karya belum di SINTA, dana kosong, homebase', icon: 'check', to: { path: '/sdm-pakar', query: { tab: 'kualitas' } } },
  { id: 'm-fund', title: 'Pendanaan', sub: 'Dana hibah penelitian & pengabdian', icon: 'funding', to: { path: '/funding' } },
  { id: 'm-src', title: 'Sumber Data', sub: 'Asal data & tanggal sinkronisasi', icon: 'layers', to: { path: '/sumber-data' } },
]

const keywordsById = computed(() => {
  const m = new Map()
  Object.values(prodiRegistry).forEach(r => (r?.expertiseData?.profiles || []).forEach(p => m.set(String(p.id), Object.keys(p.keywords || {}).join(' '))))
  return m
})

const grouped = computed(() => {
  const term = q.value.trim().toLowerCase()
  const out = []

  const menus = term
    ? MENUS.filter(m => m.title.toLowerCase().includes(term) || m.sub.toLowerCase().includes(term))
    : MENUS.slice(0, 6)
  if (menus.length) out.push({ label: 'Menu', items: menus })

  const prodi = prodiList
    .filter(p => p.hasData && (!term || p.name.toLowerCase().includes(term) || p.code.toLowerCase().includes(term)))
    .slice(0, term ? 6 : 0)
    .map(p => ({
      id: `p-${p.slug}`,
      title: p.name,
      sub: `Fokuskan cakupan ke ${p.name} (${p.lecturerCount} dosen)`,
      badge: p.code,
      icon: 'graduation',
      prodiSlug: p.slug,
    }))
  if (prodi.length) out.push({ label: 'Program Studi', items: prodi })

  if (term) {
    const kw = keywordsById.value
    const dosen = allLecturers()
      .filter(l => l.name.toLowerCase().includes(term) || l.prodi.name.toLowerCase().includes(term) || (kw.get(l.sintaId) || '').includes(term))
      .slice(0, 8)
      .map(l => ({
        id: `d-${l.sintaId}`,
        title: l.name,
        sub: l.prodi.name,
        badge: 'Profil',
        icon: 'idcard',
        to: { name: 'DosenProfil', params: { sintaId: l.sintaId } },
      }))
    if (dosen.length) out.push({ label: 'Dosen', items: dosen })
  }

  return out
})

const flatItems = computed(() => grouped.value.flatMap(g => g.items))

watch(q, () => { activeIdx.value = 0 })
watch(open, v => {
  if (v) {
    q.value = ''
    activeIdx.value = 0
    nextTick(() => inputRef.value?.focus())
  }
})

function close() { open.value = false }
function move(delta) {
  const n = flatItems.value.length
  if (!n) return
  activeIdx.value = (activeIdx.value + delta + n) % n
}
function selectActive() {
  const item = flatItems.value[activeIdx.value]
  if (item) go(item)
}
function go(item) {
  close()
  if (item.prodiSlug) {
    const targetPath = (route.meta.filters || []).includes('scope') ? route.path : '/dashboard'
    router.push({ path: targetPath, query: { ...route.query, prodi: item.prodiSlug } })
    return
  }
  if (item.to) router.push(item.to)
}

function onKeydown(e) {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    open.value = !open.value
  }
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<style scoped>
.qs-enter-active, .qs-leave-active { transition: opacity 0.15s ease; }
.qs-enter-from, .qs-leave-to { opacity: 0; }
</style>
