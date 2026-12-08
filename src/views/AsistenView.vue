<template>
  <div class="asisten relative mx-auto flex min-h-[calc(100dvh-10rem)] max-w-3xl flex-col">
    <!-- Header kecil -->
    <!-- Mobile: judul ada di header chat layout; tombol "percakapan baru" di-teleport ke sana (#chat-actions) -->
    <div class="mb-4 hidden items-center justify-between gap-3 md:flex">
      <div class="flex items-center gap-2.5">
        <TriaLogo :size="36" :thinking="running" />
        <div>
          <h1 class="text-base font-black leading-tight text-slate-900">TRIA</h1>
          <p class="text-xs text-slate-500">Teman analisis tridarma FSTI</p>
        </div>
      </div>
      <Teleport defer to="#chat-actions" :disabled="!isMobile">
        <button
          v-if="messages.length"
          type="button"
          aria-label="Percakapan baru"
          class="new-chat inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 disabled:opacity-40"
          :class="isMobile ? 'h-10 w-10 justify-center rounded-xl hover:bg-slate-100' : 'rounded-xl border border-slate-200 bg-white px-3 py-1.5 hover:border-slate-300'"
          :disabled="running"
          @click="newChat"
        >
          <Icon name="plus" :class="isMobile ? 'h-5 w-5' : 'h-4 w-4'" />
          <span v-if="!isMobile">Percakapan baru</span>
        </button>
      </Teleport>
    </div>

    <div v-if="setupError" class="mb-4 space-y-2">
      <p class="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
        <Icon name="alert" class="mt-0.5 h-4 w-4 shrink-0" /> {{ setupError }}
      </p>
      <TriaContact title="TRIA belum bisa dipakai di akun ini?" subject="TRIA belum bisa dipakai" />
    </div>

    <!-- Layar awal -->
    <section v-if="!messages.length" class="flex flex-1 flex-col items-center justify-center py-6 text-center md:py-8">
      <div class="hero-orb mb-4 md:mb-5">
        <TriaLogo :size="isMobile ? 56 : 72" />
      </div>
      <p class="text-sm font-semibold text-violet-700">Halo, saya TRIA</p>
      <h2 class="mt-1 text-xl font-black tracking-tight text-slate-900 md:text-2xl">Mau tahu apa tentang tridarma {{ shortScope }}?</h2>
      <p class="mt-2 max-w-md text-sm text-slate-500">
        Saya membaca data SITRIA sesuai filter di atas: {{ formatNumber(ctx.stats.items) }} karya,
        {{ formatNumber(ctx.stats.lecturers) }} dosen, {{ ctx.stats.prodi }} prodi · {{ periode.short }}.
      </p>
      <div class="mt-6 grid w-full grid-cols-1 gap-2 sm:grid-cols-2 md:mt-8 md:gap-3">
        <button
          v-for="s in suggestions"
          :key="s.title"
          type="button"
          class="group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 text-left sm:items-start md:p-4 transition-[border-color,box-shadow] hover:border-violet-200 hover:shadow-md hover:shadow-violet-500/5"
          @click="send(s.prompt)"
        >
          <IconTile :name="s.icon" :color="s.color" size="sm" />
          <span>
            <span class="block text-sm font-bold text-slate-800">{{ s.title }}</span>
            <span class="mt-0.5 hidden text-xs leading-relaxed text-slate-500 sm:block">{{ s.prompt }}</span>
          </span>
        </button>
      </div>
    </section>

    <!-- Percakapan -->
    <section v-else class="flex-1 space-y-6 pb-6 md:space-y-8" aria-live="polite">
      <template v-for="(m, idx) in messages" :key="m.id">
        <!-- Pesan pengguna -->
        <div v-if="m.role === 'user'" class="flex justify-end">
          <div class="max-w-[85%] whitespace-pre-wrap rounded-3xl rounded-br-lg bg-slate-100 px-4 py-2.5 text-[15px] leading-relaxed text-slate-800">{{ m.content }}</div>
        </div>

        <!-- Jawaban AI -->
        <div v-else class="flex gap-3">
          <div class="hidden shrink-0 sm:block">
            <TriaLogo :size="32" :thinking="m.status === 'running'" />
          </div>
          <div class="min-w-0 flex-1">
            <!-- Panel proses (langkah nyata) -->
            <div class="process mb-3 rounded-2xl border border-slate-200 bg-white/70">
              <button
                type="button"
                class="flex w-full items-center gap-2 px-3.5 py-2.5 text-left text-xs font-semibold text-slate-500"
                :aria-expanded="m.status === 'running' || m.open"
                :disabled="m.status === 'running'"
                @click="m.open = !m.open"
              >
                <Icon name="brain" class="h-4 w-4 shrink-0 text-violet-500" />
                <span v-if="m.status === 'running'" class="shimmer">{{ activeStepLabel(m) }}</span>
                <span v-else>{{ processSummary(m) }}</span>
                <Icon v-if="m.status !== 'running'" name="chevron-down" class="ml-auto h-4 w-4 transition-transform" :class="m.open && 'rotate-180'" />
              </button>
              <div v-if="m.status === 'running' || m.open" class="border-t border-slate-100 px-3.5 pb-3 pt-2.5">
                <ol class="space-y-2">
                  <li v-for="st in m.steps" :key="st.key" class="flex items-start gap-2.5 text-xs">
                    <span class="step-dot mt-0.5" :class="`is-${st.status}`" aria-hidden="true">
                      <Icon v-if="st.status === 'done'" name="check" :stroke="2.6" class="h-2.5 w-2.5" />
                    </span>
                    <span class="min-w-0 flex-1">
                      <span :class="st.status === 'pending' ? 'text-slate-400' : 'text-slate-700'">{{ st.label }}</span>
                      <span v-if="st.ms != null" class="ml-1.5 tabular-nums text-slate-400">{{ fmtMs(st.ms) }}</span>
                      <span v-else-if="st.status === 'active'" class="ml-1.5 tabular-nums text-slate-400">{{ fmtMs(now - st.at) }}</span>
                      <span v-if="st.status === 'active' && st.key === 'think' && m.note" class="mt-1 block text-[11px] text-violet-700">{{ m.note }}</span>
                      <!-- Proses berpikir model (reasoning asli) -->
                      <span
                        v-if="st.key === 'think' && m.reasoning"
                        class="reasoning mt-1.5 block whitespace-pre-wrap rounded-lg bg-slate-50 px-2.5 py-2 text-[12px] leading-relaxed text-slate-500"
                        :class="{ 'is-live': m.status === 'running' }"
                      >{{ m.status === 'running' ? m.reasoning.slice(-700) : m.reasoning }}</span>
                    </span>
                  </li>
                </ol>
              </div>
            </div>

            <!-- Isi jawaban -->
            <TriaMessage
              v-if="m.content"
              :content="cleanCodes(m.content)"
              :streaming="m.status === 'running'"
              :basis="m.basis"
              :show-followups="idx === messages.length - 1"
              @follow-up="send"
            />

            <div v-if="m.status === 'error'" class="mt-2 flex flex-wrap items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
              <Icon name="alert" class="h-4 w-4 shrink-0" /> {{ m.error }}
              <button v-if="idx === messages.length - 1" type="button" class="ml-auto font-semibold underline-offset-2 hover:underline" @click="regenerate">Coba lagi</button>
            </div>
            <TriaContact
              v-if="m.status === 'error' && idx === messages.length - 1"
              class="mt-2"
              :title="isQuotaError(m.error) ? 'Kuota pertanyaan hari ini sudah habis' : 'Masih terkendala setelah mencoba lagi?'"
              :subject="isQuotaError(m.error) ? 'Permintaan tambahan kuota TRIA' : 'Kendala memakai TRIA'"
            />
            <p v-if="m.status === 'stopped'" class="mt-2 text-xs text-slate-500">Dihentikan.</p>

            <!-- Aksi -->
            <div v-if="m.status !== 'running' && m.content" class="mt-2 flex items-center gap-1 text-slate-400">
              <button type="button" class="act" :aria-label="m.copied ? 'Tersalin' : 'Salin jawaban'" @click="copy(m)">
                <Icon :name="m.copied ? 'check' : 'copy'" class="h-4 w-4" :class="m.copied && 'text-emerald-600'" />
              </button>
              <button v-if="idx === messages.length - 1" type="button" class="act" aria-label="Buat ulang jawaban" @click="regenerate">
                <Icon name="reset" class="h-4 w-4" />
              </button>
              <span v-if="m.basis" class="ml-1.5 inline-flex items-center gap-1 text-[11px]">
                <Icon name="layers" class="h-3.5 w-3.5" /> Berdasarkan data {{ m.basis }}
              </span>
            </div>
          </div>
        </div>
      </template>
    </section>

    <!-- Kotak tulis -->
    <div class="composer-wrap sticky bottom-0 -mx-2 px-2 pb-[max(.75rem,env(safe-area-inset-bottom))] pt-4">
      <form class="composer rounded-3xl border border-slate-200 bg-white p-2 shadow-lg shadow-slate-900/5" @submit.prevent="send()">
        <textarea
          ref="input"
          v-model="draft"
          rows="1"
          :disabled="!!setupError && !ready"
          placeholder="Tanya TRIA tentang penelitian, PkM, publikasi, atau dosen…"
          aria-label="Pertanyaan untuk TRIA"
          class="block max-h-52 w-full resize-none bg-transparent px-3 py-2 text-base md:text-[15px] text-slate-800 placeholder-slate-400 focus:outline-none"
          @input="autosize"
          :enterkeyhint="isMobile ? 'enter' : 'send'"
          @keydown.enter.exact="onEnter"
        />
        <div class="flex items-center gap-2 px-1.5 pt-1">
          <span class="ctx-chip" title="Data yang dibaca AI mengikuti filter cakupan & periode di atas">
            <Icon name="layers" class="h-3.5 w-3.5" /> {{ shortScope }} · {{ periode.short }}
          </span>
          <button
            v-if="running"
            type="button"
            class="send ml-auto bg-slate-900 text-white hover:bg-slate-700"
            aria-label="Hentikan jawaban"
            @click="stop"
          >
            <Icon name="stop" class="h-4 w-4" />
          </button>
          <button
            v-else
            type="submit"
            class="send ml-auto bg-violet-600 text-white hover:bg-violet-700 disabled:bg-slate-200 disabled:text-slate-400"
            :disabled="!draft.trim()"
            aria-label="Kirim pertanyaan"
          >
            <Icon name="arrow-up" :stroke="2.2" class="h-4 w-4" />
          </button>
        </div>
      </form>
      <p class="mt-2 text-center text-[11px] text-slate-500">
        TRIA bisa keliru; cek angka penting di menu terkait.
        <template v-if="quota && !isAdmin && quota.used < quota.limit"> · Kuota hari ini {{ quota.used }}/{{ quota.limit }}</template>
      </p>
      <div v-if="quota && !isAdmin && quota.used >= quota.limit" class="mt-2 flex justify-center">
        <TriaContact variant="inline" title="Kuota hari ini habis." subject="Permintaan tambahan kuota TRIA" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useFilters } from '../composables/useFilters.js'
import { useBreakpoint } from '../composables/useBreakpoint.js'
import { getScroller } from '../composables/useMainScroll.js'
import { buildContext } from '../lib/aiContext.js'
import { runSmartRetrieval } from '../lib/aiTools.js'
import { aiRequest, streamChat } from '../lib/ai.js'
import { formatNumber } from '../utils/format.js'
import Icon from '../components/ui/Icon.vue'
import IconTile from '../components/ui/IconTile.vue'
import TriaLogo from '../components/ui/TriaLogo.vue'
import TriaContact from '../components/ui/TriaContact.vue'
import TriaMessage from '../components/TriaMessage.vue'

const STORE = 'sitria-asisten-v1'
const HISTORY_TURNS = 8

const route = useRoute()
// HP: Enter = baris baru (keyboard HP tidak punya Shift+Enter), kirim lewat tombol.
// Desktop: Enter = kirim, Shift+Enter = baris baru.
const { isMobile } = useBreakpoint()
function onEnter(e) {
  if (isMobile.value) return
  e.preventDefault()
  send()
}
const router = useRouter()
const { scopeProdi, scopeLabel, selectedProdi, selectedJurusan, periode, inPeriod } = useFilters()

const messages = ref(load())
const draft = ref('')
const input = ref(null)
const running = ref(false)
// Mode berpikir (reasoning) sengaja dimatikan: angka sudah dihitung kode, jadi penalaran panjang
// tidak menambah mutu, tapi ±3× lebih lambat & puluhan kali lebih mahal (diuji Des 2026).
const reasoningOn = false
const now = ref(Date.now())
const quota = ref(null)
const isAdmin = ref(false)
const ready = ref(false)
const setupError = ref('')
const isQuotaError = msg => /kuota/i.test(msg || '')
let abort = null
let ticker = null

const ctx = computed(() => buildContext({ scopeProdi: scopeProdi.value, scopeLabel: scopeLabel.value, periode: periode.value, inPeriod }))
const shortScope = computed(() => selectedProdi.value?.name || (selectedJurusan.value ? `Jurusan ${selectedJurusan.value.short}` : 'FSTI'))

const suggestions = computed(() => {
  const target = selectedProdi.value ? `Prodi ${selectedProdi.value.name}` : shortScope.value
  return [
    { icon: 'funding', color: '#d97706', title: 'Hibah BIMA & pendanaan', prompt: `Rincikan capaian hibah eksternal (BIMA/Kemdiktisaintek) vs internal ITK di ${target} pada periode ini: total dana, skema hibah terbesar, dan daftar dosen ketuanya.` },
    { icon: 'roadmap', color: '#0f766e', title: 'Posisi terhadap Roadmap FSTI', prompt: `Bagaimana posisi ${target} terhadap Roadmap FSTI 2025–2029 (capaian target luaran, sebaran pilar, tahap yang sedang berjalan)? Riset apa yang perlu diprioritaskan 3 tahun ke depan, dengan alasan dan calon tim.` },
    { icon: 'chart', color: '#2563eb', title: 'Bandingkan kinerja & SDM', prompt: selectedProdi.value ? `Bagaimana kinerja tridarma dan kualifikasi SDM (S3, jabatan fungsional, rasio per dosen) di ${target} pada periode ini? Tampilkan ringkasan dan grafiknya.` : `Bandingkan kinerja penelitian, PkM, publikasi Scopus/SINTA, dan pendanaan antar-prodi di ${target} dalam bentuk tabel dan grafik, lalu beri catatan singkat.` },
    { icon: 'community', color: '#059669', title: 'Hilirisasi riset ke PkM', prompt: `Tema riset mana di ${target} yang sudah kuat penelitiannya namun belum diturunkan menjadi pengabdian masyarakat? Usulkan 3 ide PkM konkret beserta calon tim dosennya.` },
  ]
})

// Kode tema internal (T01–T14) yang lolos di jawaban → nama tema
import { sharedData } from '../data/prodi/index.js'
function cleanCodes(text) {
  const names = Object.fromEntries((sharedData.research_insight?.themes || []).map(t => [t.code, t.name]))
  return text
    .replace(/\s*\(\s*T\d{2}\s*\)/g, '')
    .replace(/\(\s*T\d{2}\s*[,;:]\s*/g, '(')
    .replace(/\bT\d{2}\b/g, m => (names[m] ? `“${names[m]}”` : m))
}

// ── Penyimpanan percakapan di browser ──
function load() {
  try {
    return (JSON.parse(localStorage.getItem(STORE)) || []).map(m => ({ ...m, status: m.status === 'running' ? 'stopped' : m.status }))
  } catch { return [] }
}
watch(messages, v => {
  if (!running.value) localStorage.setItem(STORE, JSON.stringify(v.slice(-40)))
}, { deep: true })

// ── Langkah proses ──
const STEP_LABEL = {
  context: (c, extra = []) =>
    `Membaca data SITRIA: ${formatNumber(c.items)} karya, ${formatNumber(c.lecturers)} dosen, ${c.prodi} prodi` +
    (extra.length ? ` · query: ${extra.join(', ')}` : ''),
  send: () => 'Mengirim data ke TRIA',
  think: (_, r) => (r ? 'TRIA membaca data & berpikir' : 'TRIA membaca & menganalisis data'),
  answer: () => 'TRIA menulis jawaban',
}
function activeStepLabel(m) {
  const st = m.steps.find(s => s.status === 'active')
  if (!st) return 'Menyiapkan…'
  return `${st.label}…`
}
function processSummary(m) {
  const think = m.steps.find(s => s.key === 'think')
  const parts = []
  if (think?.ms != null) parts.push(`${m.reasoning ? 'Berpikir' : 'Menganalisis'} ${fmtMs(think.ms)}`)
  const total = m.steps.reduce((n, s) => n + (s.ms || 0), 0)
  if (total) parts.push(`selesai dalam ${fmtMs(total)}`)
  if (m.status === 'error') parts.push('gagal')
  return parts.join(' · ') || 'Proses'
}
const fmtMs = ms => (ms < 1000 ? `${Math.max(0, Math.round(ms / 100) / 10)} dtk` : `${Math.round(ms / 100) / 10} dtk`)

function setStep(m, key, status) {
  const st = m.steps.find(s => s.key === key)
  if (!st) return
  if (status === 'active') st.at = Date.now()
  if (status === 'done' && st.at) st.ms = Date.now() - st.at
  st.status = status
}

// ── Kirim ──
async function send(text) {
  const q = (text ?? draft.value).trim()
  if (!q || running.value) return
  draft.value = ''
  nextTick(autosize)
  if (isMobile.value) input.value?.blur() // tutup keyboard HP agar jawaban terlihat
  messages.value.push({ id: crypto.randomUUID(), role: 'user', content: q })
  await answer()
}

async function answer() {
  running.value = true
  const m = ref({
    id: crypto.randomUUID(), role: 'assistant', content: '', reasoning: '', status: 'running', open: false,
    steps: ['context', 'send', 'think', 'answer'].map(key => ({ key, label: '', status: 'pending', at: null, ms: null })),
  }).value
  messages.value.push(m)
  const msg = messages.value[messages.value.length - 1] // proxy reaktif
  ticker = setInterval(() => (now.value = Date.now()), 100)
  scrollToBottom(true)

  try {
    // 1. Konteks data primer + query presisi lokal di browser
    setStep(msg, 'context', 'active')
    const c = ctx.value
    msg.basis = `${shortScope.value} · ${periode.value.short}`
    const history = messages.value
      .slice(0, -1)
      .filter(x => x.content && x.status !== 'error')
      .slice(-HISTORY_TURNS)
      .map(x => ({
        role: x.role,
        content: x.role === 'assistant' && x.basis && x.basis !== msg.basis
          ? `[Catatan: jawaban berikut dibuat saat filter cakupan/periode = ${x.basis}]\n${x.content}`
          : x.content,
      }))
    const retrieval = runSmartRetrieval({
      messages: history,
      scopeProdi: scopeProdi.value,
      scopeLabel: scopeLabel.value,
      inPeriod,
      periode: periode.value,
    })
    msg.steps[0].label = STEP_LABEL.context(c.stats, retrieval.labels)
    msg.steps[1].label = STEP_LABEL.send()
    msg.steps[2].label = STEP_LABEL.think(null, reasoningOn)
    msg.steps[3].label = STEP_LABEL.answer()
    await new Promise(r => requestAnimationFrame(r))
    setStep(msg, 'context', 'done')

    // 2. Kirim → 3. berpikir (sampai token jawaban pertama) → 4. menulis
    setStep(msg, 'send', 'active')
    abort = new AbortController()
    await streamChat({
      messages: [{ role: 'system', content: c.system + retrieval.supplement }, ...history],
      reasoning: reasoningOn,
      temperature: 0.15,
      signal: abort.signal,
      onOpen: () => { setStep(msg, 'send', 'done'); setStep(msg, 'think', 'active') },
      onStatus: st => {
        if (st.status === 'queued') msg.note = st.attempt > 1 ? `Tersambung ke jalur cadangan, TRIA sedang membaca data…` : 'TRIA sedang membaca data…'
        if (st.status === 'retry') msg.retries = (msg.retries || 0) + 1
        if (st.status === 'retry') msg.note = `Jalur lambat (${st.reason}), TRIA beralih ke jalur lain · percobaan ${st.attempt}`
      },
      onKeepAlive: () => { if (!msg.note) msg.note = 'TRIA sedang membaca data…' },
      onReasoning: t => { msg.reasoning += t; msg.note = '' },
      onContent: t => {
        if (msg.steps[2].status === 'active') { setStep(msg, 'think', 'done'); setStep(msg, 'answer', 'active') }
        msg.note = ''
        msg.content += t
        scrollToBottom()
      },
      onUsage: u => { msg.usage = u },
    })
    for (const k of ['send', 'think', 'answer']) if (msg.steps.find(s => s.key === k).status !== 'done') setStep(msg, k, 'done')
    msg.status = msg.content ? 'done' : 'error'
    if (!msg.content) msg.error = 'Model tidak mengirim jawaban. Coba lagi.'
    if (quota.value) quota.value.used++
  } catch (e) {
    if (e.name === 'AbortError') {
      msg.status = 'stopped'
    } else {
      msg.status = 'error'
      msg.error = e.message
    }
    for (const st of msg.steps) if (st.status === 'active') setStep(msg, st.key, 'done')
  } finally {
    clearInterval(ticker)
    running.value = false
    abort = null
    messages.value = [...messages.value] // picu simpan
  }
}

function stop() { abort?.abort() }

async function regenerate() {
  if (running.value) return
  const last = messages.value[messages.value.length - 1]
  if (last?.role === 'assistant') messages.value.pop()
  await answer()
}

function newChat() {
  if (running.value) return
  messages.value = []
  localStorage.removeItem(STORE)
  nextTick(() => input.value?.focus())
}

async function copy(m) {
  try {
    const clean = (m.content || '').replace(/```followup\s*\n[\s\S]*?```/g, '').trim()
    await navigator.clipboard.writeText(clean)
    m.copied = true
    setTimeout(() => (m.copied = false), 1500)
  } catch { /* clipboard tidak tersedia */ }
}

// ── Scroll & input ──
let scroller = null
function nearBottom() {
  return !scroller || scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 160
}
function scrollToBottom(force = false) {
  if (!scroller || (!force && !nearBottom())) return
  nextTick(() => scroller.scrollTo({ top: scroller.scrollHeight, behavior: force ? 'smooth' : 'auto' }))
}
function autosize() {
  const el = input.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${Math.min(el.scrollHeight, 208)}px`
}

onMounted(async () => {
  scroller = getScroller()
  if (route.query.q) {
    draft.value = String(route.query.q)
    const { q: _drop, ...rest } = route.query
    router.replace({ query: rest })
    nextTick(autosize)
  }
  // Jangan buka keyboard HP otomatis (menutupi separuh layar); desktop tetap fokus langsung
  if (!isMobile.value) input.value?.focus()
  if (messages.value.length) scrollToBottom(true)
  try {
    const me = await aiRequest('whoami')
    quota.value = me.quota
    isAdmin.value = me.isAdmin
    ready.value = true
  } catch (e) {
    setupError.value = e.message
  }
})
onBeforeUnmount(() => { abort?.abort(); clearInterval(ticker) })
</script>

<style scoped>
/* Orb di layar awal: cahaya lembut berputar pelan */
.hero-orb { position: relative; }
.hero-orb::before {
  content: '';
  position: absolute;
  inset: -14px;
  border-radius: 1.75rem;
  background: conic-gradient(from 0deg, #a78bfa55, #60a5fa44, #34d39933, #a78bfa55);
  filter: blur(14px);
  z-index: -1;
}


.step-dot {
  display: inline-flex;
  height: .875rem;
  width: .875rem;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  border: 1.5px solid #cbd5e1;
  color: #fff;
}
.step-dot.is-active { border-color: #7c3aed; }
.step-dot.is-done { border-color: #7c3aed; background: #7c3aed; }

/* Teks reasoning: hanya ekor terbaru, memudar ke atas */
.reasoning.is-live {
  max-height: 7.5rem;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  mask-image: linear-gradient(to bottom, transparent, #000 2.5rem);
}
.reasoning:not(.is-live) { max-height: 18rem; overflow-y: auto; }

.act { border-radius: .5rem; padding: .375rem; transition: background .15s, color .15s; }
.act:hover { background: rgb(241 245 249); color: rgb(51 65 85); }

.ctx-chip {
  display: inline-flex;
  align-items: center;
  gap: .35rem;
  border-radius: 999px;
  border: 1px solid rgb(226 232 240);
  background: rgb(248 250 252);
  padding: .25rem .6rem;
  font-size: 11px;
  font-weight: 600;
  color: rgb(71 85 105);
  white-space: nowrap;
}
.send {
  display: inline-flex;
  height: 2.25rem;
  width: 2.25rem;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  transition: background .15s, transform .15s;
}
.send:not(:disabled):active { transform: scale(.94); }
.composer:focus-within { border-color: rgb(196 181 253); box-shadow: 0 10px 30px -10px rgb(124 58 237 / .25); }
.composer-wrap { background: linear-gradient(to top, rgb(248 250 252) 70%, rgb(248 250 252 / 0)); }

/* ── Markdown jawaban ── */
.md :deep(p) { margin: 0 0 .75rem; }
.md :deep(h3), .md :deep(h4), .md :deep(h5) { margin: 1.1rem 0 .5rem; font-weight: 800; color: rgb(15 23 42); }
.md :deep(h3) { font-size: 1.05rem; }
.md :deep(h4), .md :deep(h5) { font-size: .95rem; }
.md :deep(ul), .md :deep(ol) { margin: 0 0 .75rem; padding-left: 1.25rem; }
.md :deep(ul) { list-style: disc; }
.md :deep(ol) { list-style: decimal; }
.md :deep(li) { margin: .25rem 0; }
.md :deep(strong) { font-weight: 700; color: rgb(15 23 42); }
.md :deep(code) { border-radius: .35rem; background: rgb(241 245 249); padding: .1rem .35rem; font-size: .85em; }
.md :deep(pre) { margin: 0 0 .75rem; overflow-x: auto; border-radius: .75rem; background: rgb(15 23 42); padding: .75rem 1rem; color: #e2e8f0; }
.md :deep(pre code) { background: none; padding: 0; }
.md :deep(blockquote) { margin: 0 0 .75rem; border-left: 3px solid rgb(196 181 253); background: rgb(245 243 255); border-radius: 0 .6rem .6rem 0; padding: .5rem .8rem; font-size: .9em; color: rgb(76 29 149); }
.md :deep(hr) { margin: 1rem 0; border-color: rgb(226 232 240); }
.md :deep(.md-table) { margin: 0 0 .75rem; overflow-x: auto; border-radius: .75rem; border: 1px solid rgb(226 232 240); }
.md :deep(table) { width: 100%; border-collapse: collapse; font-size: .85rem; }
.md :deep(th) { background: rgb(248 250 252); text-align: left; font-weight: 700; color: rgb(51 65 85); }
.md :deep(th), .md :deep(td) { border-bottom: 1px solid rgb(241 245 249); padding: .45rem .7rem; vertical-align: top; }
.md :deep(tr:last-child td) { border-bottom: 0; }
.md.is-streaming > :deep(:last-child)::after {
  content: '';
  display: inline-block;
  width: .5rem;
  height: 1.05em;
  margin-left: .15rem;
  vertical-align: -.15em;
  border-radius: 2px;
  background: #7c3aed;
  animation: caret 1s steps(1) infinite;
}

@media (prefers-reduced-motion: no-preference) {
  .hero-orb::before { animation: spin 12s linear infinite; }
  .step-dot.is-active { animation: pulse 1.2s ease-in-out infinite; }
  .shimmer {
    background: linear-gradient(90deg, #64748b 0%, #64748b 40%, #a78bfa 50%, #64748b 60%, #64748b 100%);
    background-size: 220% 100%;
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    animation: shimmer 1.6s linear infinite;
  }
}

@property --a { syntax: '<angle>'; inherits: false; initial-value: 0deg; }
@keyframes ring { to { --a: 360deg; } }
@keyframes spin { to { transform: rotate(360deg); } }
@keyframes pulse { 0%, 100% { box-shadow: 0 0 0 0 rgb(124 58 237 / .35); } 50% { box-shadow: 0 0 0 4px rgb(124 58 237 / 0); } }
@keyframes shimmer { from { background-position: 100% 0; } to { background-position: -120% 0; } }
@keyframes caret { 50% { opacity: 0; } }
</style>

<style>
html.dark .asisten .composer-wrap {
  background: linear-gradient(to top, #0d1117 70%, rgba(13, 17, 23, 0)) !important;
}
html.dark .asisten .composer {
  background-color: #161b22 !important;
  border-color: #2a303c !important;
}
html.dark .asisten .ctx-chip {
  border-color: #2a303c !important;
  background: #1f242d !important;
  color: #c9d1d9 !important;
}
html.dark .asisten .act:hover {
  background: #1f242d !important;
  color: #f0f6fc !important;
}
html.dark .asisten .step-dot {
  border-color: #3a4352 !important;
}
</style>
