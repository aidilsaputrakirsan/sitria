<template>
  <div class="relative">
    <!-- overflow-y-hidden eksplisit: overflow-x-auto saja membuat sumbu Y ikut "auto" -->
    <div
      ref="scrollRef"
      class="tab-scroll overflow-x-auto overflow-y-hidden"
      :class="{ 'fade-l': canLeft, 'fade-r': canRight }"
      @scroll.passive="updateFades"
    >
      <div
        ref="listRef"
        role="tablist"
        class="relative inline-flex min-w-max items-center gap-1 rounded-2xl border border-slate-200 bg-white p-1 shadow-sm"
        @keydown="onKeydown"
      >
        <!-- Pill aktif yang bergeser -->
        <span
          class="tab-pill pointer-events-none absolute left-0 top-1 bottom-1 rounded-xl bg-blue-600 shadow-sm shadow-blue-600/30"
          :class="{ 'is-ready': pillReady }"
          :style="pillStyle"
          aria-hidden="true"
        />
        <button
          v-for="(t, i) in tabs"
          :key="t.key"
          :ref="(el) => (btnRefs[i] = el)"
          type="button"
          role="tab"
          :aria-selected="t.key === modelValue"
          :tabindex="t.key === modelValue ? 0 : -1"
          class="relative z-10 inline-flex items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-1"
          :class="t.key === modelValue
            ? 'text-white'
            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'"
          @click="select(i)"
        >
          <component :is="t.icon" v-if="t.icon" class="h-[18px] w-[18px] shrink-0" />
          {{ t.label }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useResizeObserver } from '@vueuse/core'

/**
 * Tab bersama untuk semua halaman bertab.
 * Tab aktif disimpan di query `?tab=` agar bisa dibagikan / di-bookmark
 * dan tetap sama saat halaman di-refresh.
 */
const props = defineProps({
  tabs: { type: Array, required: true }, // [{ key, label, icon? }]
  modelValue: { type: String, required: true },
})
const emit = defineEmits(['update:modelValue'])

const route = useRoute()
const router = useRouter()

const scrollRef = ref(null)
const listRef = ref(null)
const btnRefs = []

const activeIndex = computed(() => Math.max(0, props.tabs.findIndex(t => t.key === props.modelValue)))

function select(index) {
  const key = props.tabs[index]?.key
  if (!key || key === props.modelValue) return
  emit('update:modelValue', key)
  router.replace({ query: { ...route.query, tab: key } })
}

// Navigasi keyboard ala tablist: panah kiri/kanan, Home, End
function onKeydown(e) {
  const n = props.tabs.length
  const map = { ArrowRight: 1, ArrowLeft: -1 }
  let next = null
  if (e.key in map) next = (activeIndex.value + map[e.key] + n) % n
  else if (e.key === 'Home') next = 0
  else if (e.key === 'End') next = n - 1
  if (next === null) return
  e.preventDefault()
  select(next)
  nextTick(() => btnRefs[next]?.focus())
}

// === Pill aktif ===
const pill = ref({ x: 0, w: 0 })
const pillReady = ref(false)
const pillStyle = computed(() => ({
  width: `${pill.value.w}px`,
  transform: `translateX(${pill.value.x}px)`,
}))

function measure() {
  const el = btnRefs[activeIndex.value]
  if (!el) return
  pill.value = { x: el.offsetLeft, w: el.offsetWidth }
}

// === Indikator bisa di-scroll (mobile) ===
const canLeft = ref(false)
const canRight = ref(false)
function updateFades() {
  const s = scrollRef.value
  if (!s) return
  canLeft.value = s.scrollLeft > 2
  canRight.value = s.scrollLeft + s.clientWidth < s.scrollWidth - 2
}

function scrollActiveIntoView(smooth = true) {
  const s = scrollRef.value
  const el = btnRefs[activeIndex.value]
  if (!s || !el || s.scrollWidth <= s.clientWidth) return
  const target = el.offsetLeft - (s.clientWidth - el.offsetWidth) / 2
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  s.scrollTo({ left: Math.max(0, target), behavior: smooth && !reduce ? 'smooth' : 'auto' })
}

onMounted(async () => {
  await nextTick()
  measure()
  scrollActiveIntoView(false)
  updateFades()
  // aktifkan transisi setelah posisi awal terpasang (tanpa animasi saat load)
  requestAnimationFrame(() => (pillReady.value = true))
})

watch(activeIndex, async () => {
  await nextTick()
  measure()
  scrollActiveIntoView()
})

useResizeObserver(listRef, () => { measure(); updateFades() })
useResizeObserver(scrollRef, updateFades)

// Sinkronkan dari URL (misal saat halaman dibuka dari tautan berisi ?tab=)
watch(
  () => route.query.tab,
  (tab) => {
    if (tab && tab !== props.modelValue && props.tabs.some(t => t.key === tab)) {
      emit('update:modelValue', tab)
    }
  },
  { immediate: true }
)
</script>

<style scoped>
.tab-scroll {
  scrollbar-width: none;
  /* ruang kecil agar ring fokus & bayangan tidak terpotong */
  padding: 2px;
  margin: -2px;
}
.tab-scroll::-webkit-scrollbar {
  display: none;
}
/* Fade tepi hanya saat memang ada tab tersembunyi */
.tab-scroll.fade-r { mask-image: linear-gradient(to right, #000 calc(100% - 32px), transparent); }
.tab-scroll.fade-l { mask-image: linear-gradient(to left, #000 calc(100% - 32px), transparent); }
.tab-scroll.fade-l.fade-r { mask-image: linear-gradient(to right, transparent, #000 32px, #000 calc(100% - 32px), transparent); }

.tab-pill.is-ready {
  transition: transform .35s cubic-bezier(.22, 1, .36, 1), width .35s cubic-bezier(.22, 1, .36, 1);
}
@media (prefers-reduced-motion: reduce) {
  .tab-pill.is-ready { transition: none; }
}
</style>
