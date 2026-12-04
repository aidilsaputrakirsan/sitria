<template>
  <!-- Filter global: berlaku di semua menu & tersimpan di URL -->
  <div v-if="show.scope || show.periode" class="gf" :class="{ 'is-stuck': stuck }">
    <div class="gf-bar flex flex-wrap items-center gap-2 rounded-2xl border px-2 py-2">
      <!-- Cakupan -->
      <label
        v-if="show.scope"
        :key="`s-${scope}`"
        class="gf-chip group"
        :class="{ 'gf-flash': ready }"
        :style="{ '--c': scopeMeta.color }"
      >
        <IconTile :name="scopeMeta.icon" :color="scopeMeta.color" size="sm" :solid="stuck" />
        <span class="flex min-w-0 flex-col">
          <span class="gf-k">Cakupan · {{ scopeMeta.level }}</span>
          <span class="gf-v truncate">{{ scopeLabel }}</span>
        </span>
        <Icon name="chevron-down" class="gf-caret h-4 w-4 shrink-0 text-slate-400" />
        <select
          v-model="scope"
          aria-label="Pilih cakupan: fakultas, jurusan, atau program studi"
          class="gf-native"
        >
          <option value="">Semua FSTI</option>
          <optgroup v-for="g in groups" :key="g.slug" :label="`Jurusan ${g.name}`">
            <option :value="g.slug">Seluruh jurusan {{ g.short }}</option>
            <option v-for="p in g.prodi" :key="p.slug" :value="p.slug">{{ p.name }}</option>
          </optgroup>
        </select>
      </label>

      <!-- Periode -->
      <label
        v-if="show.periode"
        :key="`p-${periodeKey}`"
        class="gf-chip group"
        :class="{ 'gf-flash': ready }"
        style="--c: #0891b2"
      >
        <IconTile name="calendar" color="#0891b2" size="sm" :solid="stuck" />
        <span class="flex min-w-0 flex-col">
          <span class="gf-k">Periode</span>
          <span class="gf-v flex items-center gap-1.5">
            <span class="truncate">{{ periodeText.main }}</span>
            <span v-if="periodeText.badge" class="gf-badge">{{ periodeText.badge }}</span>
          </span>
        </span>
        <Icon name="chevron-down" class="gf-caret h-4 w-4 shrink-0 text-slate-400" />
        <select v-model="periodeKey" aria-label="Pilih periode tahun" class="gf-native">
          <option v-for="o in periodeOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
        </select>
      </label>

      <span v-if="show.scope && !show.periode" class="px-1 text-xs text-slate-500">Periode tidak berlaku di menu ini</span>

      <!-- Ringkasan cakupan -->
      <span v-if="show.scope" class="gf-summary hidden items-center gap-1.5 text-xs font-medium text-slate-500 lg:inline-flex">
        <span class="gf-dot" aria-hidden="true" />
        {{ scopeProdi.length }} prodi dalam cakupan
      </span>

      <div class="ml-auto flex items-center gap-1">
        <Transition name="gf-fade">
          <button
            v-if="isModified"
            type="button"
            class="gf-btn hover:text-rose-600"
            aria-label="Kembalikan filter ke bawaan (Semua FSTI, 3 tahun terakhir)"
            @click="resetFilters"
          >
            <Icon name="reset" class="h-4 w-4" />
            <span class="hidden sm:inline">Reset</span>
          </button>
        </Transition>
        <button
          type="button"
          class="gf-btn hover:text-blue-700"
          :aria-label="copied ? 'Tautan tersalin' : 'Salin tautan tampilan ini'"
          @click="copyLink"
        >
          <Icon :name="copied ? 'check' : 'link'" :key="copied" class="h-4 w-4" :class="copied && 'text-emerald-600'" />
          <span class="hidden sm:inline">{{ copied ? 'Tersalin' : 'Salin tautan' }}</span>
        </button>
      </div>

      <!-- Progres baca halaman -->
      <span class="gf-progress" :style="{ transform: `scaleX(${progress})` }" aria-hidden="true" />
    </div>

    <p class="sr-only" aria-live="polite">Menampilkan data {{ scopeLabel }}, {{ periode.label }}</p>
  </div>
</template>

<script setup>
import Icon from './Icon.vue'
import IconTile from './IconTile.vue'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { prodiList, jurusanList } from '../../data/prodi/index.js'
import { useFilters, periodeOptions, DEFAULT_PERIODE } from '../../composables/useFilters.js'

const route = useRoute()
const { scope, periodeKey, periode, scopeLabel, scopeProdi, selectedProdi, selectedJurusan } = useFilters()

const show = computed(() => {
  const f = route.meta.filters || []
  return { scope: f.includes('scope'), periode: f.includes('periode') }
})

const groups = jurusanList
  .map(j => ({ ...j, prodi: prodiList.filter(p => p.hasData && p.jurusanSlug === j.slug) }))
  .filter(g => g.prodi.length)

// Warna & ikon menunjukkan tingkat cakupan: fakultas → jurusan → prodi
const scopeMeta = computed(() => {
  if (selectedProdi.value) return { level: 'Prodi', icon: 'graduation', color: '#7c3aed' }
  if (selectedJurusan.value) return { level: 'Jurusan', icon: 'layers', color: '#4f46e5' }
  return { level: 'Fakultas', icon: 'building', color: '#2563eb' }
})

// "3 tahun terakhir · 2024–2026" → teks utama + badge rentang tahun
const periodeText = computed(() => {
  const label = periodeOptions.find(o => o.value === periodeKey.value)?.label || periode.value.label
  const [main, badge = ''] = label.split(' · ')
  return { main, badge }
})

const isModified = computed(() =>
  (show.value.scope && scope.value !== '') || (show.value.periode && periodeKey.value !== DEFAULT_PERIODE)
)
function resetFilters() {
  if (show.value.scope) scope.value = ''
  if (show.value.periode) periodeKey.value = DEFAULT_PERIODE
}

const copied = ref(false)
async function copyLink() {
  try {
    await navigator.clipboard.writeText(location.href)
    copied.value = true
    setTimeout(() => (copied.value = false), 1800)
  } catch { /* clipboard tidak tersedia */ }
}

// === Keadaan saat konten di-scroll ===
// Scroller utama ada di DashboardLayout (#snap-main-container), bukan window.
const stuck = ref(false)
const ready = ref(false) // kilau perubahan hanya setelah load awal
const progress = ref(0)
let scroller = null
let raf = 0
function onScroll() {
  if (raf) return
  raf = requestAnimationFrame(() => {
    raf = 0
    const max = scroller.scrollHeight - scroller.clientHeight
    stuck.value = scroller.scrollTop > 12
    progress.value = max > 0 ? Math.min(1, scroller.scrollTop / max) : 0
  })
}
onMounted(() => {
  setTimeout(() => (ready.value = true), 300)
  scroller = document.getElementById('snap-main-container')
  if (!scroller) return
  scroller.addEventListener('scroll', onScroll, { passive: true })
  onScroll()
})
onBeforeUnmount(() => {
  scroller?.removeEventListener('scroll', onScroll)
  if (raf) cancelAnimationFrame(raf)
})
</script>

<style scoped>
/* ——— Bar ——— */
.gf-bar {
  position: relative;
  overflow: hidden;
  border-color: rgb(226 232 240);
  background: rgb(255 255 255 / .92);
  box-shadow: 0 1px 2px rgb(15 23 42 / .04);
  -webkit-backdrop-filter: blur(12px);
  backdrop-filter: blur(12px);
  transition: background .3s ease, box-shadow .3s ease, border-color .3s ease, padding .3s ease;
}
/* Saat di-scroll: kaca lebih tebal, bayangan lembut, garis aksen di atas */
.is-stuck .gf-bar {
  padding-top: .375rem;
  padding-bottom: .375rem;
  background:
    linear-gradient(90deg, rgb(37 99 235 / .06), rgb(8 145 178 / .04) 45%, rgb(255 255 255 / 0) 80%),
    rgb(255 255 255 / .78);
  border-color: rgb(191 219 254 / .9);
  box-shadow: 0 10px 30px -12px rgb(15 23 42 / .18), 0 2px 6px -2px rgb(15 23 42 / .06);
  -webkit-backdrop-filter: blur(18px) saturate(1.5);
  backdrop-filter: blur(18px) saturate(1.5);
}

/* ——— Chip pemilih (select asli transparan di atasnya → tetap aksesibel & native di HP) ——— */
.gf-chip {
  --c: #2563eb;
  position: relative;
  display: inline-flex;
  min-width: 0;
  max-width: 100%;
  align-items: center;
  gap: .625rem;
  border-radius: .9rem;
  padding: .25rem .625rem .25rem .25rem;
  transition: background .2s ease, box-shadow .2s ease;
}
.gf-chip:hover { background: color-mix(in srgb, var(--c) 6%, white); }
.gf-chip:focus-within { box-shadow: 0 0 0 2px color-mix(in srgb, var(--c) 45%, white); }
.gf-native {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;
  font-size: 16px; /* cegah auto-zoom iOS */
}
.gf-k {
  font-size: 11px;
  font-weight: 600;
  line-height: 1.1;
  color: rgb(100 116 139); /* slate-500 */
  max-height: 1.2em;
  transition: max-height .3s ease, opacity .2s ease;
}
.is-stuck .gf-k { max-height: 0; opacity: 0; }
.gf-v {
  font-size: .875rem;
  font-weight: 700;
  line-height: 1.25;
  color: rgb(15 23 42);
}
.gf-badge {
  flex-shrink: 0;
  border-radius: 999px;
  padding: .05rem .45rem;
  font-size: 11px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: color-mix(in srgb, var(--c) 85%, black);
  background: color-mix(in srgb, var(--c) 12%, white);
}
.gf-caret { transition: transform .25s ease, color .2s ease; }
.gf-chip:hover .gf-caret { color: var(--c); }

.gf-summary { padding-left: .5rem; border-left: 1px solid rgb(226 232 240); }
.gf-dot {
  width: .4rem;
  height: .4rem;
  border-radius: 999px;
  background: #10b981;
  box-shadow: 0 0 0 3px rgb(16 185 129 / .15);
}

.gf-btn {
  display: inline-flex;
  align-items: center;
  gap: .375rem;
  border-radius: .6rem;
  padding: .4rem .6rem;
  font-size: .75rem;
  font-weight: 600;
  color: rgb(100 116 139);
  transition: background .2s ease, color .2s ease;
}
.gf-btn:hover { background: rgb(241 245 249); }
.gf-btn:focus-visible { outline: 2px solid rgb(96 165 250); outline-offset: 1px; }

/* Garis progres di tepi bawah bar */
.gf-progress {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 2px;
  transform-origin: left;
  background: linear-gradient(90deg, #2563eb, #0891b2);
  opacity: 0;
  transition: opacity .3s ease;
}
.is-stuck .gf-progress { opacity: .85; }

.gf-fade-enter-active, .gf-fade-leave-active { transition: opacity .2s ease, transform .2s ease; }
.gf-fade-enter-from, .gf-fade-leave-to { opacity: 0; transform: scale(.9); }

@media (prefers-reduced-motion: no-preference) {
  /* Kilau singkat saat nilai filter berubah (chip di-remount lewat :key) */
  .gf-chip.gf-flash::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    pointer-events: none;
    background: color-mix(in srgb, var(--c) 14%, transparent);
    animation: gf-flash .9s ease-out forwards;
  }
  .gf-dot { animation: gf-pulse 2.4s ease-in-out infinite; }
}
@media (prefers-reduced-motion: reduce) {
  .gf-bar, .gf-k, .gf-progress { transition: none; }
}

@keyframes gf-flash { from { opacity: 1 } to { opacity: 0 } }
@keyframes gf-pulse { 0%, 100% { box-shadow: 0 0 0 3px rgb(16 185 129 / .15) } 50% { box-shadow: 0 0 0 5px rgb(16 185 129 / .05) } }
</style>

<style>
html.dark .gf .gf-bar {
  border-color: #2a303c !important;
  background: rgba(22, 27, 34, 0.92) !important;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.35) !important;
}
html.dark .gf.is-stuck .gf-bar {
  background: rgba(22, 27, 34, 0.92) !important;
  border-color: rgba(59, 130, 246, 0.4) !important;
  box-shadow: 0 12px 30px -10px rgba(0, 0, 0, 0.7) !important;
}
html.dark .gf .gf-chip:hover { background: #1f242d !important; }
html.dark .gf .gf-k { color: #8b949e !important; }
html.dark .gf .gf-v { color: #f0f6fc !important; }
html.dark .gf .gf-badge {
  color: #93c5fd !important;
  background: rgba(59, 130, 246, 0.2) !important;
}
html.dark .gf .gf-summary { border-left-color: #2a303c !important; color: #8b949e !important; }
html.dark .gf .gf-btn { color: #8b949e !important; }
html.dark .gf .gf-btn:hover { background: #1f242d !important; color: #f0f6fc !important; }
</style>
