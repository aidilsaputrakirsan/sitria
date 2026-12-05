<template>
  <div class="tria-msg text-[15px] leading-relaxed text-slate-800" :class="{ 'is-streaming': streaming }" @click="onLinkClick">
    <template v-for="(seg, i) in segments" :key="i">
      <!-- Grafik interaktif -->
      <TriaChart v-if="seg.type === 'chart'" :spec="seg.spec" />

      <!-- Placeholder saat grafik masih streaming -->
      <div
        v-else-if="seg.type === 'chart-loading'"
        class="my-3 flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-500"
      >
        <Icon name="chart" class="h-4 w-4 text-violet-500" />
        <span>Menyiapkan grafik…</span>
      </div>

      <!-- Kartu Ringkasan KPI Inline -->
      <div
        v-else-if="seg.type === 'kpi'"
        class="my-3 grid grid-cols-2 gap-2.5"
        :class="seg.items.length >= 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'"
      >
        <div
          v-for="(k, ki) in seg.items"
          :key="ki"
          class="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm"
        >
          <p class="text-[11px] font-semibold text-slate-500">{{ k.label }}</p>
          <p class="mt-1 text-lg font-black tabular-nums leading-tight" :class="toneClass(k.tone)">{{ k.value }}</p>
          <p v-if="k.hint" class="mt-0.5 text-[11px] text-slate-500">{{ k.hint }}</p>
        </div>
      </div>

      <!-- Placeholder saat KPI masih streaming -->
      <div
        v-else-if="seg.type === 'kpi-loading'"
        class="my-3 flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-500"
      >
        <Icon name="layers" class="h-4 w-4 text-blue-500" />
        <span>Menyiapkan ringkasan angka…</span>
      </div>

      <!-- Tabel Markdown dengan tombol Unduh Excel -->
      <div v-else-if="seg.type === 'table'" class="my-3 overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div class="flex items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/80 px-3 py-1.5">
          <span class="text-[11px] font-semibold text-slate-500">{{ seg.rows.length }} baris</span>
          <button
            v-if="!streaming"
            type="button"
            class="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
            @click="exportTable(seg, i)"
          >
            <Icon name="download" class="h-3 w-3" /> Unduh Excel
          </button>
        </div>
        <div class="overflow-x-auto">
          <!-- ui-lint-allow-table: tabel markdown jawaban AI -->
          <table class="w-full border-collapse text-[13.5px]">
            <thead>
              <tr class="bg-slate-50/50">
                <th
                  v-for="(h, hi) in seg.headers"
                  :key="hi"
                  class="border-b border-slate-200 px-3 py-2 text-left font-bold text-slate-700"
                  v-html="linkLecturers(h)"
                />
              </tr>
            </thead>
            <tbody>
              <tr v-for="(row, ri) in seg.rows" :key="ri" class="border-b border-slate-100 last:border-b-0 hover:bg-slate-50/60">
                <td
                  v-for="(cell, ci) in row"
                  :key="ci"
                  class="px-3 py-2 align-top text-slate-700"
                  v-html="linkLecturers(cell)"
                />
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Teks Markdown biasa (dengan auto-link nama dosen) -->
      <div v-else class="md" v-html="linkLecturers(renderMarkdown(seg.text))" />
    </template>

    <!-- Chip Pertanyaan Lanjutan (hanya pada jawaban terakhir yang sudah selesai) -->
    <div v-if="showFollowups && followups.length && !streaming" class="mt-4 flex flex-wrap gap-2">
      <button
        v-for="(q, qi) in followups"
        :key="qi"
        type="button"
        class="inline-flex items-center gap-1.5 rounded-full border border-violet-200/90 bg-violet-50/70 px-3 py-1.5 text-left text-xs font-semibold text-violet-800 transition-colors hover:border-violet-300 hover:bg-violet-100"
        @click="$emit('follow-up', q)"
      >
        <Icon name="arrow-right" class="h-3.5 w-3.5 shrink-0 text-violet-600" />
        <span>{{ q }}</span>
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { renderMarkdown } from '../lib/markdown.js'
import { allLecturers } from '../data/lecturers.js'
import { downloadWorkbook, standardInfo, safeFilename } from '../utils/exportExcel.js'
import TriaChart from './TriaChart.vue'
import Icon from './ui/Icon.vue'

const props = defineProps({
  content: { type: String, default: '' },
  streaming: { type: Boolean, default: false },
  basis: { type: String, default: '' },
  showFollowups: { type: Boolean, default: false },
})

defineEmits(['follow-up'])

const router = useRouter()

const TONE_MAP = {
  blue: 'text-blue-700',
  emerald: 'text-emerald-700',
  green: 'text-emerald-700',
  amber: 'text-amber-700',
  rose: 'text-rose-700',
  red: 'text-rose-700',
  violet: 'text-violet-700',
  slate: 'text-slate-900',
}
const toneClass = t => TONE_MAP[String(t || '').toLowerCase()] || 'text-slate-900'

// ---- Auto-link nama dosen FSTI ke Profil Dosen ----
const escRx = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const lecturerMatcher = computed(() => {
  const list = allLecturers()
    .filter(l => l.name && l.name.length >= 5 && l.sintaId)
    .sort((a, b) => b.name.length - a.name.length)
  if (!list.length) return null
  const byLower = new Map(list.map(l => [l.name.toLowerCase(), l]))
  const rx = new RegExp(`(?<![A-Za-zÀ-ÿ])(${list.map(l => escRx(l.name)).join('|')})(?![A-Za-zÀ-ÿ])`, 'gi')
  return { byLower, rx }
})

function linkLecturers(html) {
  const m = lecturerMatcher.value
  if (!m || !html) return html
  // Hanya ganti teks di luar tag HTML agar tidak merusak atribut
  return html.replace(/(<[^>]+>)|([^<]+)/g, (whole, tag, text) => {
    if (tag) return tag
    return text.replace(m.rx, match => {
      const lec = m.byLower.get(match.toLowerCase())
      if (!lec) return match
      return `<a href="#dosen-${lec.sintaId}" data-sinta-id="${lec.sintaId}" class="tria-dosen-link" title="Buka profil ${lec.name} (${lec.prodi.name})">${match}</a>`
    })
  })
}

function onLinkClick(e) {
  const a = e.target.closest?.('a[data-sinta-id]')
  if (!a) return
  e.preventDefault()
  router.push({ name: 'DosenProfil', params: { sintaId: a.getAttribute('data-sinta-id') } })
}

// ---- Parse segmen: ```chart ... ```, tabel Markdown, dan teks Markdown ----
const isTableRow = l => /^\s*\|.*\|\s*$/.test(l)
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const inlineFmt = s => esc(s)
  .replace(/`([^`]+)`/g, '<code>$1</code>')
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>')
const stripMd = s => s.replace(/[*`]/g, '').trim()

function splitTablesAndMd(text) {
  const lines = text.replace(/\r/g, '').split('\n')
  const out = []
  let mdBuf = []
  let i = 0

  const flushMd = () => {
    const joined = mdBuf.join('\n').trim()
    if (joined) out.push({ type: 'md', text: joined })
    mdBuf = []
  }

  while (i < lines.length) {
    // Jangan pecah blok kode biasa
    if (/^```/.test(lines[i])) {
      mdBuf.push(lines[i++])
      while (i < lines.length && !/^```/.test(lines[i])) mdBuf.push(lines[i++])
      if (i < lines.length) mdBuf.push(lines[i++])
      continue
    }
    if (isTableRow(lines[i]) && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1])) {
      flushMd()
      const parseRaw = l => l.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim())
      const rawHeaders = parseRaw(lines[i])
      i += 2
      const rawRows = []
      while (i < lines.length && isTableRow(lines[i])) rawRows.push(parseRaw(lines[i++]))
      out.push({
        type: 'table',
        rawHeaders: rawHeaders.map(stripMd),
        rawRows: rawRows.map(r => r.map(stripMd)),
        headers: rawHeaders.map(inlineFmt),
        rows: rawRows.map(r => r.map(inlineFmt)),
      })
      continue
    }
    mdBuf.push(lines[i++])
  }
  flushMd()
  return out
}

function tryParseChart(raw) {
  try {
    const obj = JSON.parse(raw.trim())
    if (!obj || !Array.isArray(obj.labels) || !Array.isArray(obj.datasets) || !obj.labels.length || !obj.datasets.length) return null
    return obj
  } catch {
    return null
  }
}

function tryParseKpi(raw) {
  try {
    const arr = JSON.parse(raw.trim())
    if (!Array.isArray(arr) || !arr.length) return null
    const clean = arr.filter(x => x && x.label && x.value !== undefined).slice(0, 6)
    return clean.length ? clean : null
  } catch {
    return null
  }
}

function tryParseFollowups(raw) {
  try {
    const arr = JSON.parse(raw.trim())
    if (!Array.isArray(arr)) return []
    return arr.map(x => String(x || '').trim()).filter(Boolean).slice(0, 3)
  } catch {
    return []
  }
}

const parsed = computed(() => {
  const src = props.content || ''
  if (!src) return { segments: [], followups: [] }
  const out = []
  let followups = []
  const rx = /```(chart|kpi|followup)\s*\n([\s\S]*?)```/g
  let last = 0
  let match
  while ((match = rx.exec(src)) !== null) {
    const before = src.slice(last, match.index)
    if (before.trim()) out.push(...splitTablesAndMd(before))
    const kind = match[1]
    const body = match[2]
    if (kind === 'chart') {
      const spec = tryParseChart(body)
      if (spec) out.push({ type: 'chart', spec })
      else out.push({ type: 'md', text: match[0] })
    } else if (kind === 'kpi') {
      const items = tryParseKpi(body)
      if (items) out.push({ type: 'kpi', items })
      else out.push({ type: 'md', text: match[0] })
    } else if (kind === 'followup') {
      const list = tryParseFollowups(body)
      if (list.length) followups = list
    }
    last = rx.lastIndex
  }
  const tail = src.slice(last)
  const openMatch = /```(chart|kpi|followup)\b/.exec(tail)
  if (openMatch) {
    const beforeOpen = tail.slice(0, openMatch.index)
    if (beforeOpen.trim()) out.push(...splitTablesAndMd(beforeOpen))
    if (openMatch[1] === 'chart') out.push({ type: 'chart-loading' })
    else if (openMatch[1] === 'kpi') out.push({ type: 'kpi-loading' })
    // followup yang belum selesai tidak perlu placeholder
  } else if (tail.trim()) {
    out.push(...splitTablesAndMd(tail))
  }
  return { segments: out, followups }
})

const segments = computed(() => parsed.value.segments)
const followups = computed(() => parsed.value.followups)

async function exportTable(seg, idx) {
  const cols = seg.rawHeaders.map((h, ci) => ({
    header: h || `Kolom ${ci + 1}`,
    key: `c${ci}`,
    width: Math.min(48, Math.max(12, (h || '').length + 6)),
  }))
  const rows = seg.rawRows.map(r => {
    const obj = {}
    cols.forEach((c, ci) => { obj[c.key] = r[ci] ?? '' })
    return obj
  })
  await downloadWorkbook(safeFilename(`Tabel_TRIA_${idx + 1}`), [
    {
      name: 'Tabel TRIA',
      title: 'Tabel Hasil Analisis TRIA',
      info: standardInfo({ scope: props.basis || 'SITRIA', periode: 'Sesuai percakapan TRIA' }),
      columns: cols,
      rows,
    },
  ])
}
</script>

<style scoped>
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

:deep(.tria-dosen-link) {
  font-weight: 600;
  color: rgb(29 78 216);
  text-decoration: underline;
  text-decoration-color: rgb(147 197 253);
  text-underline-offset: 2px;
  border-radius: 3px;
  transition: color .15s, text-decoration-color .15s, background-color .15s;
}
:deep(.tria-dosen-link:hover) {
  color: rgb(30 64 175);
  text-decoration-color: rgb(29 78 216);
  background-color: rgb(239 246 255);
}

.tria-msg.is-streaming > :last-child :deep(:last-child)::after {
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
@keyframes caret { 50% { opacity: 0; } }
</style>

<style>
html.dark .tria-msg {
  color: #e6edf3;
}
html.dark .tria-msg .md h3,
html.dark .tria-msg .md h4,
html.dark .tria-msg .md h5,
html.dark .tria-msg .md strong {
  color: #f0f6fc !important;
}
html.dark .tria-msg .md code {
  background: #1f242d !important;
  color: #e6edf3 !important;
}
html.dark .tria-msg .md blockquote {
  border-left-color: #7c3aed !important;
  background: rgba(139, 92, 246, 0.14) !important;
  color: #ddd6fe !important;
}
html.dark .tria-msg .md hr {
  border-color: #2a303c !important;
}
html.dark .tria-msg .tria-dosen-link {
  color: #60a5fa !important;
  text-decoration-color: rgba(96, 165, 250, 0.45) !important;
}
html.dark .tria-msg .tria-dosen-link:hover {
  color: #93c5fd !important;
  background-color: rgba(59, 130, 246, 0.15) !important;
}
</style>
