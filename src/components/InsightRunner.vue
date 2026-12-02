<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-0 backdrop-blur-sm sm:items-center sm:p-6" @click.self="tryClose">
      <div class="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl" role="dialog" aria-modal="true" aria-labelledby="runner-title">
        <!-- Kepala -->
        <div class="flex items-start gap-3 border-b border-slate-100 p-5">
          <TriaLogo :size="44" :thinking="phase === 'running'" />
          <div class="min-w-0 flex-1">
            <h2 id="runner-title" class="text-base font-black text-slate-900">Analisis ulang Peta & Arah Riset</h2>
            <p class="mt-0.5 text-xs text-slate-500">
              <template v-if="phase === 'idle'">TRIA membaca ulang seluruh judul terbaru, lalu menulis ulang narasi 13 cakupan.</template>
              <template v-else-if="phase === 'running'"><span class="shimmer font-semibold">{{ currentLabel }}</span> · {{ fmtTime(elapsed) }}</template>
              <template v-else-if="phase === 'done'">Selesai dalam {{ fmtTime(elapsed) }}. Tampilan sudah diperbarui untuk semua pengguna.</template>
              <template v-else-if="phase === 'error'">Terhenti: {{ error }}</template>
              <template v-else>Dibatalkan. Data lama tetap dipakai.</template>
            </p>
          </div>
          <button type="button" aria-label="Tutup" class="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" @click="tryClose">
            <Icon name="close" class="h-5 w-5" />
          </button>
        </div>

        <!-- Sebelum mulai -->
        <div v-if="phase === 'idle'" class="space-y-4 overflow-y-auto p-5">
          <ul class="space-y-2 text-sm text-slate-600">
            <li class="flex gap-2"><Icon name="check" class="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />Memakai data yang sedang dimuat SITRIA (SINTA + OpenAlex terbaru).</li>
            <li class="flex gap-2"><Icon name="check" class="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />Judul yang sudah pernah diklasifikasi tidak dikirim ulang, jadi cepat dan murah.</li>
            <li class="flex gap-2"><Icon name="check" class="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />Hasil langsung tersimpan dan terlihat oleh semua pengguna.</li>
          </ul>
          <label class="flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-200 p-4 hover:border-slate-300">
            <input v-model="retaxonomy" type="checkbox" class="mt-1 h-4 w-4 accent-violet-600" />
            <span>
              <span class="block text-sm font-bold text-slate-800">Susun ulang tema dari nol</span>
              <span class="mt-0.5 block text-xs leading-relaxed text-slate-500">
                Biasanya tidak perlu. Pakai saat awal tahun atau roadmap berubah. Semua judul akan diklasifikasi ulang (±2–4 menit).
              </span>
            </span>
          </label>
        </div>

        <!-- Langkah berjalan -->
        <ol v-else class="space-y-1 overflow-y-auto p-5">
          <li v-if="phase === 'error'" class="mb-3 list-none">
            <TriaContact title="Analisis ulang belum berhasil?" subject="Kendala analisis ulang TRIA" />
          </li>
          <li v-for="(s, i) in steps" :key="s.key" class="flex gap-3">
            <div class="flex flex-col items-center">
              <span class="node" :class="`is-${s.status}`">
                <Icon v-if="s.status === 'done'" name="check" :stroke="2.6" class="h-3 w-3" />
                <span v-else class="text-[10px] font-bold">{{ i + 1 }}</span>
              </span>
              <span v-if="i < steps.length - 1" class="my-1 w-px flex-1" :class="s.status === 'done' ? 'bg-violet-300' : 'bg-slate-200'" />
            </div>
            <div class="min-w-0 flex-1 pb-4">
              <p class="text-sm font-semibold" :class="s.status === 'pending' ? 'text-slate-400' : 'text-slate-800'">
                <span :class="s.status === 'active' && 'shimmer'">{{ s.label }}</span>
                <span v-if="s.ms != null" class="ml-1.5 text-xs font-medium tabular-nums text-slate-400">{{ fmtTime(s.ms) }}</span>
              </p>
              <p v-if="s.detail" class="mt-0.5 text-xs text-slate-500">{{ s.detail }}</p>

              <!-- Progres klasifikasi -->
              <div v-if="s.key === 'classify' && s.total" class="mt-2">
                <div class="h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div class="h-full rounded-full bg-violet-500 transition-[width] duration-300" :style="{ width: `${(s.done / s.total) * 100}%` }" />
                </div>
                <p class="mt-1 text-[11px] tabular-nums text-slate-500">{{ formatNumber(s.done) }} / {{ formatNumber(s.total) }} judul</p>
              </div>

              <!-- Narasi per cakupan -->
              <div v-if="s.key === 'narrative' && scopes.length" class="mt-2 flex flex-wrap gap-1.5">
                <span
                  v-for="sc in scopes"
                  :key="sc.key"
                  class="scope-chip"
                  :class="`is-${sc.state}`"
                >
                  <Icon v-if="sc.state === 'done'" name="check" :stroke="2.4" class="h-3 w-3" />
                  <span v-else-if="sc.state === 'active'" class="dot" />
                  {{ sc.short }}<template v-if="sc.state === 'done'"> · {{ sc.recs }}</template>
                </span>
              </div>
            </div>
          </li>
        </ol>

        <!-- Kaki -->
        <div class="flex flex-wrap items-center gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-3.5">
          <div class="flex min-w-0 items-center gap-3 text-xs text-slate-500">
            <template v-if="phase === 'idle'">
              <Icon name="info" class="h-4 w-4 shrink-0 text-slate-400" /> Biasanya selesai dalam 1–2 menit
            </template>
            <template v-else>
              <!-- progres 6 langkah -->
              <span class="flex gap-1" aria-hidden="true">
                <span
                  v-for="s in steps"
                  :key="s.key"
                  class="h-1.5 w-5 rounded-full transition-colors duration-300"
                  :class="s.status === 'done' ? 'bg-violet-500' : s.status === 'active' ? 'seg-active bg-violet-300' : 'bg-slate-200'"
                />
              </span>
              <span class="font-medium">{{ footerText }}</span>
            </template>
          </div>
          <div class="ml-auto flex gap-2">
            <button v-if="phase === 'running'" type="button" class="btn-ghost" @click="cancel">Batalkan</button>
            <template v-else-if="phase === 'idle'">
              <button type="button" class="btn-ghost" @click="$emit('close')">Batal</button>
              <button type="button" class="btn-run" @click="start">
                <Icon name="sparkle" class="h-4 w-4" /> Mulai analisis
              </button>
            </template>
            <button v-else-if="phase === 'error'" type="button" class="btn-run" @click="start">Coba lagi</button>
            <button v-else type="button" class="btn-run" @click="$emit('close')">Tutup</button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { computed, onBeforeUnmount, reactive, ref } from 'vue'
import { runInsightPipeline } from '../lib/insightPipeline.js'
import { formatNumber } from '../utils/format.js'
import Icon from './ui/Icon.vue'
import TriaLogo from './ui/TriaLogo.vue'
import TriaContact from './ui/TriaContact.vue'

const props = defineProps({ model: { type: String, default: '' } })
const emit = defineEmits(['close', 'done'])

const phase = ref('idle') // idle | running | done | error | cancelled
const retaxonomy = ref(false)
const error = ref('')
const started = ref(0)
const now = ref(Date.now())
const usage = reactive({ calls: 0, tokens: 0, cost: 0 })
const scopes = ref([])
let ticker = null
let ctrl = null


const BASE_STEPS = [
  { key: 'collect', label: 'Mengumpulkan karya unik FSTI' },
  { key: 'taxonomy', label: 'Menyiapkan tema riset' },
  { key: 'classify', label: 'Mengklasifikasi judul ke tema' },
  { key: 'stats', label: 'Menghitung statistik per tema & pilar' },
  { key: 'narrative', label: 'Menulis ringkasan & rekomendasi per cakupan' },
  { key: 'save', label: 'Menyimpan hasil' },
]
const steps = ref([])

const elapsed = computed(() => (started.value ? now.value - started.value : 0))
const doneSteps = computed(() => steps.value.filter(s => s.status === 'done').length)
const footerText = computed(() => {
  if (phase.value === 'running') return `Langkah ${Math.min(doneSteps.value + 1, steps.value.length)} dari ${steps.value.length}`
  if (phase.value === 'done') return `${scopes.value.length} cakupan diperbarui`
  return 'Data sebelumnya tetap dipakai'
})
const currentLabel = computed(() => steps.value.find(s => s.status === 'active')?.label || 'Menyiapkan')

function stepOf(key) { return steps.value.find(s => s.key === key) }
const fmtTime = ms => {
  const s = Math.round(ms / 1000)
  return s < 60 ? `${s} dtk` : `${Math.floor(s / 60)} mnt ${s % 60} dtk`
}
const shortScope = label => label.replace('Program Studi ', '').replace('Jurusan Teknik Elektro, Informatika, dan Bisnis', 'JTEIB').replace('Jurusan Sains dan Analitika Data', 'JSAD')

function onEvent(e) {
  if (e.step === 'usage') { Object.assign(usage, e.usage); return }
  const s = stepOf(e.step)
  if (!s) return
  if (e.status === 'active') { s.status = 'active'; s.at = Date.now() }
  if (e.status === 'done') { s.status = 'done'; s.ms = Date.now() - (s.at || Date.now()) }

  switch (e.step) {
    case 'collect':
      if (e.total) s.detail = `${formatNumber(e.total)} karya: ${formatNumber(e.kinds.R)} penelitian, ${formatNumber(e.kinds.K)} PkM, ${formatNumber(e.kinds.P)} publikasi`
      break
    case 'taxonomy':
      s.detail = e.status === 'active'
        ? (e.reuse ? 'Memakai tema tersimpan' : `AI membaca ${formatNumber(e.total)} judul untuk menyusun tema baru…`)
        : `${e.count} tema${e.reuse ? ' (tersimpan)' : ' baru disusun AI'}`
      break
    case 'classify':
      if (e.status === 'active') {
        s.total = e.total; s.done = 0
        s.detail = e.total ? `${formatNumber(e.reused)} judul memakai hasil sebelumnya; ${formatNumber(e.total)} judul baru dikirim ke AI` : `Semua ${formatNumber(e.reused)} judul sudah terklasifikasi`
      }
      if (e.status === 'progress') s.done = e.done
      break
    case 'narrative':
      if (e.scopes) scopes.value = e.scopes.map(x => ({ ...x, short: shortScope(x.label), state: 'pending', recs: 0 }))
      if (e.scope) {
        const sc = scopes.value.find(x => x.key === e.scope)
        if (sc) { sc.state = e.state; if (e.recs != null) sc.recs = e.recs }
        const n = scopes.value.filter(x => x.state === 'done').length
        s.detail = `${n} dari ${scopes.value.length} cakupan selesai`
      }
      break
    case 'save':
      if (e.status === 'done') s.detail = 'Hasil baru langsung terlihat oleh semua pengguna'
      break
  }
}

async function start() {
  phase.value = 'running'
  error.value = ''
  Object.assign(usage, { calls: 0, tokens: 0, cost: 0 })
  scopes.value = []
  steps.value = BASE_STEPS.map(s => reactive({ ...s, status: 'pending', detail: '', ms: null, at: null, done: 0, total: 0 }))
  started.value = Date.now()
  ticker = setInterval(() => (now.value = Date.now()), 250)
  ctrl = new AbortController()
  try {
    await runInsightPipeline({ retaxonomy: retaxonomy.value, onEvent, signal: ctrl.signal })
    phase.value = 'done'
    emit('done')
  } catch (e) {
    if (e.name === 'AbortError') phase.value = 'cancelled'
    else { phase.value = 'error'; error.value = e.message }
    for (const s of steps.value) if (s.status === 'active') s.status = 'pending'
  } finally {
    clearInterval(ticker)
    now.value = Date.now()
  }
}

function cancel() { ctrl?.abort() }
function tryClose() {
  if (phase.value === 'running') {
    if (!confirm('Analisis masih berjalan. Batalkan dan tutup?')) return
    cancel()
  }
  emit('close')
}
onBeforeUnmount(() => { ctrl?.abort(); clearInterval(ticker) })
</script>

<style scoped>
.node {
  display: inline-flex;
  height: 1.5rem;
  width: 1.5rem;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  border: 1.5px solid #cbd5e1;
  color: #94a3b8;
  background: #fff;
}
.node.is-active { border-color: #7c3aed; color: #7c3aed; }
.node.is-done { border-color: #7c3aed; background: #7c3aed; color: #fff; }

.scope-chip {
  display: inline-flex;
  align-items: center;
  gap: .3rem;
  border-radius: 999px;
  border: 1px solid rgb(226 232 240);
  padding: .2rem .55rem;
  font-size: 11px;
  font-weight: 600;
  color: rgb(148 163 184);
  transition: all .25s ease;
}
.scope-chip.is-active { border-color: rgb(196 181 253); background: rgb(245 243 255); color: rgb(91 33 182); }
.scope-chip.is-done { border-color: rgb(167 243 208); background: rgb(236 253 245); color: rgb(6 95 70); }
.scope-chip .dot { height: .4rem; width: .4rem; border-radius: 999px; background: #7c3aed; }

.btn-ghost { border-radius: .75rem; padding: .5rem .9rem; font-size: .8rem; font-weight: 600; color: rgb(71 85 105); }
.btn-ghost:hover { background: rgb(241 245 249); }
.btn-run {
  display: inline-flex; align-items: center; gap: .4rem;
  border-radius: .75rem; background: #7c3aed; padding: .5rem 1rem;
  font-size: .8rem; font-weight: 700; color: #fff;
  box-shadow: 0 4px 12px -4px rgb(124 58 237 / .5);
}
.btn-run:hover { background: #6d28d9; }


@media (prefers-reduced-motion: no-preference) {
  .node.is-active { animation: pulse 1.2s ease-in-out infinite; }
  .scope-chip .dot { animation: pulse 1s ease-in-out infinite; }
  .seg-active { animation: seg 1.2s ease-in-out infinite; }
  .shimmer {
    background: linear-gradient(90deg, currentColor 0%, currentColor 40%, #a78bfa 50%, currentColor 60%, currentColor 100%);
    background-size: 220% 100%;
    -webkit-background-clip: text;
    background-clip: text;
    -webkit-text-fill-color: transparent;
    animation: shimmer 1.6s linear infinite;
  }
}
@property --a { syntax: '<angle>'; inherits: false; initial-value: 0deg; }
@keyframes ring { to { --a: 360deg; } }
@keyframes seg { 50% { opacity: .45; } }
@keyframes pulse { 0%, 100% { box-shadow: 0 0 0 0 rgb(124 58 237 / .35); } 50% { box-shadow: 0 0 0 5px rgb(124 58 237 / 0); } }
@keyframes shimmer { from { background-position: 100% 0; } to { background-position: -120% 0; } }
</style>
