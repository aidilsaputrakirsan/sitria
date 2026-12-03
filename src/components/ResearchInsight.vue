<template>
  <div class="space-y-6">
    <!-- Belum ada data -->
    <div v-if="!data" class="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
      <TriaLogo :size="64" class="mx-auto mb-4" />
      <p class="font-semibold text-slate-700">Peta & Arah Riset belum dibuat</p>
      <p class="mt-1 text-sm text-slate-500">
        Analisis sedang disiapkan oleh pengelola SITRIA. Silakan cek kembali nanti.
      </p>
    </div>

    <template v-else>
      <p v-if="data.metadata.fake" class="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900">
        <Icon name="alert" class="h-4 w-4 shrink-0" />
        Data contoh (mode fake): narasi di bawah bukan hasil analisis AI sungguhan.
      </p>

      <!-- Ringkasan eksekutif -->
      <section class="card">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="flex items-center gap-3">
            <TriaLogo :size="44" />
            <div>
              <h2 class="text-lg font-black text-slate-900">Ringkasan · {{ narrative.label }}</h2>
              <p class="text-xs text-slate-500">
                Analisis {{ formatDateID(data.metadata.generatedAt) }} · data s.d. TS {{ data.metadata.ts }} · tidak berubah oleh filter periode
              </p>
            </div>
          </div>
          <div class="flex flex-wrap gap-2">
            <router-link :to="{ name: 'Asisten', query: $route.query }" class="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-violet-200 hover:text-violet-700">
              <Icon name="brain" class="h-4 w-4" /> Tanya TRIA
            </router-link>
            <TriaContact v-if="checked && !isAdmin" variant="inline" title="Perlu analisis terbaru?" subject="Permintaan analisis ulang Peta & Arah Riset" />
            <button v-if="isAdmin" type="button" class="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-3 py-2 text-xs font-bold text-white shadow-sm shadow-violet-600/30 hover:bg-violet-700" @click="runnerOpen = true">
              <Icon name="tria" class="h-4 w-4" style="--si-bg:#7c3aed" /> Analisis ulang dengan TRIA
            </button>
          </div>
        </div>
        <p class="mt-4 text-[15px] leading-relaxed text-slate-700">{{ tx(narrative.summary) }}</p>
        <div v-if="narrative.strengths?.length" class="mt-4 flex flex-wrap gap-2">
          <span
            v-for="s in narrative.strengths"
            :key="s.theme"
            class="inline-flex items-start gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-900"
          >
            <Icon name="check" class="mt-px h-3.5 w-3.5 shrink-0" />
            <span><strong>{{ themeName(s.theme) }}</strong> — {{ tx(s.reason) }}</span>
          </span>
        </div>
      </section>

      <!-- Cakupan pilar roadmap -->
      <section class="card">
        <div class="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 class="text-sm font-bold text-slate-800">Sebaran karya terhadap {{ data.metadata.frame.fstiLabel }}</h3>
            <p class="text-xs text-slate-500">
              {{ scopeLabel }} · {{ periode.short }} · penelitian, PkM, dan publikasi unik, dikelompokkan per tema oleh AI.
              Pemetaan resmi per judul (bukti AMI) ada di
              <router-link :to="{ name: 'Roadmap', query: { ...$route.query, tab: 'pemetaan' } }" class="font-semibold text-blue-700 hover:underline">Roadmap FSTI</router-link>.
            </p>
          </div>
          <div class="flex gap-1 rounded-xl bg-slate-100 p-1 text-xs font-semibold" role="group" aria-label="Jenis karya">
            <button
              v-for="k in KINDS"
              :key="k.key"
              type="button"
              class="rounded-lg px-3 py-1.5 transition-colors"
              :class="kind === k.key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'"
              :aria-pressed="kind === k.key"
              @click="kind = k.key"
            >{{ k.label }}</button>
          </div>
        </div>
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <button
            v-for="p in pillarCards"
            :key="p.code"
            type="button"
            class="group rounded-2xl border p-4 text-left transition-colors"
            :class="pillarFilter === p.code ? 'border-violet-300 bg-violet-50/60' : 'border-slate-200 bg-white hover:border-slate-300'"
            :aria-pressed="pillarFilter === p.code"
            @click="pillarFilter = pillarFilter === p.code ? '' : p.code"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="rounded-md px-1.5 py-0.5 text-[11px] font-bold" :style="{ background: p.color + '1a', color: p.color }">{{ p.code === 'none' ? 'Lainnya' : p.code }}</span>
              <span class="text-xl font-black tabular-nums text-slate-900">{{ formatNumber(p.count) }}</span>
            </div>
            <p class="mt-2 text-xs font-semibold leading-snug text-slate-700">{{ p.name }}</p>
            <div class="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div class="h-full rounded-full transition-[width] duration-500" :style="{ width: `${(p.count / maxPillar) * 100}%`, background: p.color }" />
            </div>
            <p class="mt-1.5 text-[11px] text-slate-500">{{ p.themes }} tema · {{ pct(p.count, totalInPeriod) }}</p>
          </button>
        </div>
      </section>

      <!-- Tema -->
      <section>
        <div class="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 class="text-base font-black text-slate-900">Tema riset</h3>
            <p class="text-xs text-slate-500">
              Klik tema untuk melihat judulnya. Tren = {{ data.metadata.ts - 5 }}–{{ data.metadata.ts }}.
              <template v-if="pillarFilter"> Disaring: {{ pillarFilter === 'none' ? 'di luar pilar' : pillarFilter }}.
                <button type="button" class="font-semibold text-blue-700 hover:underline" @click="pillarFilter = ''">Tampilkan semua</button>
              </template>
            </p>
          </div>
        </div>
        <div class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <button
            v-for="t in themeCards"
            :key="t.code"
            type="button"
            class="group card !p-5 text-left transition-shadow hover:shadow-md"
            @click="openTheme(t)"
          >
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0">
                <span class="rounded-md px-1.5 py-0.5 text-[11px] font-bold" :style="{ background: t.color + '1a', color: t.color }">{{ t.pillar || 'Di luar pilar' }}</span>
                <h4 class="mt-2 text-sm font-bold leading-snug text-slate-800">{{ t.name }}</h4>
              </div>
              <div class="text-right">
                <p class="text-2xl font-black tabular-nums text-slate-900">{{ t.count }}</p>
                <p class="text-[11px] font-semibold" :class="t.trend > 0 ? 'text-emerald-700' : t.trend < 0 ? 'text-rose-700' : 'text-slate-500'">
                  {{ t.trend > 0 ? '▲ naik' : t.trend < 0 ? '▼ turun' : '— stabil' }}
                </p>
              </div>
            </div>
            <p class="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500">{{ t.description }}</p>
            <!-- Sparkline per tahun -->
            <div class="mt-3 flex h-10 items-end gap-1" aria-hidden="true">
              <div v-for="y in t.series" :key="y.year" class="flex flex-1 flex-col items-center gap-0.5">
                <div class="w-full rounded-sm transition-[height] duration-500" :style="{ height: `${Math.max(3, (y.n / t.seriesMax) * 32)}px`, background: inPeriod(y.year) ? t.color : t.color + '40' }" />
              </div>
            </div>
            <div class="mt-1 flex justify-between text-[10px] tabular-nums text-slate-400">
              <span>{{ t.series[0].year }}</span><span>{{ t.series[t.series.length - 1].year }}</span>
            </div>
            <p v-if="t.top.length" class="mt-3 truncate text-xs text-slate-600">
              <span class="text-slate-400">Dosen kunci:</span> {{ t.top.join(', ') }}
            </p>
          </button>
        </div>
        <p v-if="!themeCards.length" class="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">Tidak ada karya pada filter ini.</p>
      </section>

      <!-- Celah -->
      <section v-if="narrative.gaps?.length" class="card">
        <h3 class="mb-3 text-sm font-bold text-slate-800">Celah terhadap roadmap</h3>
        <ul class="grid grid-cols-1 gap-3 md:grid-cols-3">
          <li v-for="g in narrative.gaps" :key="g.area" class="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
            <p class="flex items-center gap-2 text-sm font-bold text-amber-900">
              <Icon name="alert" class="h-4 w-4 shrink-0" /> {{ tx(g.area) }}
            </p>
            <p v-if="g.pillar" class="mt-1 text-[11px] font-semibold text-amber-800">{{ g.pillar }} · {{ frame[g.pillar]?.name }}</p>
            <p class="mt-1.5 text-xs leading-relaxed text-amber-900/90">{{ tx(g.reason) }}</p>
          </li>
        </ul>
      </section>

      <!-- Rekomendasi -->
      <section v-if="narrative.recommendations?.length">
        <div class="mb-3">
          <h3 class="text-base font-black text-slate-900">Rekomendasi arah riset</h3>
          <p class="text-xs text-slate-500">Setiap rekomendasi disertai judul pendukung dari data dan usulan tim. Klik untuk melihat buktinya.</p>
        </div>
        <div class="space-y-3">
          <article v-for="(r, i) in narrative.recommendations" :key="r.title" class="card !p-0 overflow-hidden">
            <button
              type="button"
              class="flex w-full items-start gap-4 p-5 text-left"
              :aria-expanded="openRec === i"
              @click="openRec = openRec === i ? -1 : i"
            >
              <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-sm font-black text-white">{{ i + 1 }}</span>
              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-2">
                  <h4 class="text-sm font-bold text-slate-900">{{ tx(r.title) }}</h4>
                  <span v-if="r.pillar" class="rounded-md bg-violet-50 px-1.5 py-0.5 text-[11px] font-bold text-violet-800">{{ r.pillar }}</span>
                  <span v-if="r.horizon" class="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600">{{ r.horizon }}</span>
                </div>
                <p class="mt-1 text-sm leading-relaxed text-slate-600">{{ tx(r.description) }}</p>
              </div>
              <Icon name="chevron-down" class="mt-1 h-4 w-4 shrink-0 text-slate-400 transition-transform" :class="openRec === i && 'rotate-180'" />
            </button>
            <div v-if="openRec === i" class="space-y-4 border-t border-slate-100 bg-slate-50/60 p-5">
              <div>
                <p class="text-xs font-bold text-slate-500">Mengapa</p>
                <p class="mt-1 text-sm leading-relaxed text-slate-700">{{ tx(r.rationale) }}</p>
              </div>
              <div v-if="r.team?.length">
                <p class="text-xs font-bold text-slate-500">Usulan tim</p>
                <div class="mt-1.5 flex flex-wrap gap-1.5">
                  <router-link
                    v-for="sid in r.team"
                    :key="sid"
                    :to="{ name: 'DosenProfil', params: { sintaId: sid } }"
                    class="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:text-blue-700"
                  >
                    {{ lecturer(sid).name }} <span class="font-medium text-slate-500">· {{ lecturer(sid).prodi }}</span>
                  </router-link>
                </div>
              </div>
              <div>
                <p class="text-xs font-bold text-slate-500">Judul pendukung</p>
                <ul class="mt-1.5 space-y-1.5">
                  <li v-for="id in r.evidence" :key="id" class="flex gap-2 text-sm text-slate-700">
                    <span class="mt-0.5 shrink-0 rounded bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-500 ring-1 ring-slate-200">{{ KIND_LABEL[itemById.get(id)?.kind] }}</span>
                    <span>{{ itemById.get(id)?.title }} <span class="text-xs text-slate-500">({{ itemById.get(id)?.year || '-' }})</span></span>
                  </li>
                </ul>
              </div>
            </div>
          </article>
        </div>
      </section>

      <p v-if="narrative.downstream" class="rounded-2xl border border-slate-200 bg-white p-4 text-sm leading-relaxed text-slate-600">
        <strong class="text-slate-800">Hilirisasi riset ke PkM.</strong> {{ tx(narrative.downstream) }}
      </p>

      <p class="text-xs leading-relaxed text-slate-500">
        Metode: {{ data.metadata.method }} Tema disusun {{ formatDateID(data.metadata.taxonomyGeneratedAt) }}.
        Rekomendasi hanya merujuk judul & dosen yang ada di data SITRIA.
      </p>
    </template>

    <InsightRunner v-if="runnerOpen" :model="model" @close="runnerOpen = false" @done="version++" />

    <!-- Drawer judul per tema -->
    <Teleport to="body">
      <Transition name="drawer">
        <div v-if="activeTheme" class="fixed inset-0 z-50 flex justify-end bg-slate-900/30 backdrop-blur-sm" @click.self="activeTheme = null" @keydown.esc="activeTheme = null">
          <aside class="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl" role="dialog" aria-modal="true" :aria-label="`Judul tema ${activeTheme.name}`">
            <div class="flex items-start justify-between gap-3 border-b border-slate-100 p-5">
              <div>
                <span class="rounded-md px-1.5 py-0.5 text-[11px] font-bold" :style="{ background: activeTheme.color + '1a', color: activeTheme.color }">{{ activeTheme.pillar || 'Di luar pilar' }}</span>
                <h3 class="mt-2 text-base font-black text-slate-900">{{ activeTheme.name }}</h3>
                <p class="mt-1 text-xs text-slate-500">{{ activeItems.length }} karya · {{ scopeLabel }} · {{ periode.short }}</p>
              </div>
              <button ref="closeBtn" type="button" aria-label="Tutup" class="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" @click="activeTheme = null">
                <Icon name="close" class="h-5 w-5" />
              </button>
            </div>
            <ul class="flex-1 divide-y divide-slate-100 overflow-y-auto px-5">
              <li v-for="it in activeItems" :key="it.id" class="py-3">
                <p class="text-sm font-medium text-slate-800">{{ it.title }}</p>
                <p class="mt-1 text-xs text-slate-500">
                  <span class="font-semibold text-slate-600">{{ KIND_LABEL[it.kind] }}</span> · {{ it.year || 'Tanpa tahun' }} ·
                  {{ it.lecturers.map(s => lecturer(s).name).join(', ') }}
                </p>
              </li>
            </ul>
          </aside>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { aiRequest } from '../lib/ai.js'
import InsightRunner from './InsightRunner.vue'
import { sharedData, prodiList } from '../data/prodi/index.js'
import { useFilters } from '../composables/useFilters.js'
import { formatNumber, formatDateID } from '../utils/format.js'
import Icon from './ui/Icon.vue'
import IconTile from './ui/IconTile.vue'
import TriaLogo from './ui/TriaLogo.vue'
import TriaContact from './ui/TriaContact.vue'
import { PILLAR_COLOR } from '../lib/roadmap.js'

const { scope, scopeLabel, scopeProdi, selectedProdi, selectedJurusan, periode, inPeriod } = useFilters()

// sharedData tidak reaktif; `version` dinaikkan setelah analisis ulang agar tampilan dihitung ulang
const version = ref(0)
const data = computed(() => (version.value, sharedData.research_insight || null))

// Tombol analisis ulang hanya untuk admin (dicek server lewat Edge Function)
const isAdmin = ref(false)
const checked = ref(false) // kontak baru tampil setelah status akun diketahui
const model = ref('')
const runnerOpen = ref(false)
onMounted(async () => {
  try {
    const me = await aiRequest('whoami')
    isAdmin.value = me.isAdmin
    model.value = me.model
    checked.value = true
  } catch { /* fungsi AI belum tersedia: tombol tidak ditampilkan */ }
})
const frame = computed(() => data.value?.metadata.frame.fsti || {})

const KIND_LABEL = { R: 'Penelitian', K: 'PkM', P: 'Publikasi' }
const KINDS = [{ key: 'all', label: 'Semua' }, { key: 'R', label: 'Penelitian' }, { key: 'K', label: 'PkM' }, { key: 'P', label: 'Publikasi' }]

const kind = ref('all')
const pillarFilter = ref('')
const openRec = ref(0)
const activeTheme = ref(null)
const closeBtn = ref(null)

// Narasi mengikuti cakupan global: prodi → jurusan → FSTI
const narrative = computed(() => {
  const s = data.value?.scopes || {}
  return (selectedProdi.value && s[selectedProdi.value.slug])
    || (selectedJurusan.value && s[selectedJurusan.value.slug])
    || s.fsti || { label: 'FSTI' }
})

const prodiName = computed(() => Object.fromEntries(prodiList.map(p => [p.slug, p.name])))
const lecturer = sid => {
  const l = data.value?.lecturers?.[sid]
  return { name: l?.name || sid, prodi: prodiName.value[l?.prodi] || '' }
}
const itemById = computed(() => new Map((data.value?.items || []).map(it => [it.id, it])))
const themeByCode = computed(() => new Map((data.value?.themes || []).map(t => [t.code, t])))
const themeName = code => themeByCode.value.get(code)?.name || code

// Narasi AI kadang menyebut kode internal tema (T01–T14). Ganti dengan nama temanya:
//   "Matematika Terapan (T14, 294 karya)" → "Matematika Terapan (294 karya)"
//   "tema T11 dan T12"                    → "tema “Nama A” dan “Nama B”"
function tx(text) {
  if (!text) return ''
  return text
    .replace(/\s*\(\s*T\d{2}\s*\)/g, '')
    .replace(/\(\s*T\d{2}\s*[,;:]\s*/g, '(')
    .replace(/\bT(\d{2})\b/g, (m) => (themeByCode.value.has(m) ? `“${themeName(m)}”` : m === 'T00' ? '“Lainnya”' : m))
}

// Karya dalam cakupan (prodi) — tanpa filter periode (dipakai untuk tren)
const scopeSlugs = computed(() => new Set(scopeProdi.value.map(p => p.slug)))
const scopedItems = computed(() => (data.value?.items || []).filter(it =>
  it.prodi.some(p => scopeSlugs.value.has(p)) && (kind.value === 'all' || it.kind === kind.value)))
const periodItems = computed(() => scopedItems.value.filter(it => inPeriod(it.year)))
const totalInPeriod = computed(() => periodItems.value.length)

const pillarOf = code => themeByCode.value.get(code)?.pillar || 'none'
const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : '0%')

const pillarCards = computed(() => {
  const counts = {}
  for (const it of periodItems.value) counts[pillarOf(it.theme)] = (counts[pillarOf(it.theme)] || 0) + 1
  const themesPer = {}
  for (const t of data.value?.themes || []) themesPer[t.pillar || 'none'] = (themesPer[t.pillar || 'none'] || 0) + 1
  return [...Object.keys(frame.value), 'none'].map(code => ({
    code,
    name: code === 'none' ? 'Di luar 4 pilar / belum terklasifikasi' : frame.value[code].name,
    color: PILLAR_COLOR[code],
    count: counts[code] || 0,
    themes: themesPer[code] || 0,
  }))
})
const maxPillar = computed(() => Math.max(1, ...pillarCards.value.map(p => p.count)))

const themeCards = computed(() => {
  const ts = data.value?.metadata.ts
  const years = Array.from({ length: 6 }, (_, i) => ts - 5 + i)
  const all = [...(data.value?.themes || []), { code: 'T00', name: 'Lainnya', description: 'Karya yang tidak masuk tema mana pun.', pillar: null }]
  return all
    .filter(t => !pillarFilter.value || (t.pillar || 'none') === pillarFilter.value)
    .map(t => {
      const its = scopedItems.value.filter(it => it.theme === t.code)
      const inP = its.filter(it => inPeriod(it.year))
      const series = years.map(year => ({ year, n: its.filter(it => it.year === year).length }))
      const recent = series.slice(3).reduce((n, y) => n + y.n, 0)
      const prev = series.slice(0, 3).reduce((n, y) => n + y.n, 0)
      const lec = {}
      for (const it of inP) for (const s of it.lecturers) lec[s] = (lec[s] || 0) + 1
      return {
        ...t,
        color: PILLAR_COLOR[t.pillar || 'none'],
        count: inP.length,
        series,
        seriesMax: Math.max(1, ...series.map(y => y.n)),
        trend: recent > prev * 1.15 ? 1 : recent < prev * 0.85 ? -1 : 0,
        top: Object.entries(lec).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([s]) => lecturer(s).name),
      }
    })
    .filter(t => t.count > 0)
    .sort((a, b) => (a.code === 'T00') - (b.code === 'T00') || b.count - a.count)
})

const activeItems = computed(() => !activeTheme.value ? [] : periodItems.value
  .filter(it => it.theme === activeTheme.value.code)
  .sort((a, b) => (b.year || 0) - (a.year || 0)))

function openTheme(t) {
  activeTheme.value = t
  nextTick(() => closeBtn.value?.focus())
}
watch(scope, () => { openRec.value = 0; pillarFilter.value = '' })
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
