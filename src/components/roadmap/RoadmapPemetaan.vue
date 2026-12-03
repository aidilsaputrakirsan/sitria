<template>
  <div class="space-y-6">
    <!-- Pilihan jenis kegiatan & acuan -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex flex-wrap gap-3">
        <div class="flex gap-1 rounded-xl bg-slate-100 p-1 text-sm font-semibold" role="group" aria-label="Jenis kegiatan">
          <button v-for="k in KINDS" :key="k.key" type="button" class="rounded-lg px-3 py-1.5 transition-colors"
            :class="kind === k.key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'"
            :aria-pressed="kind === k.key" @click="kind = k.key">{{ k.label }}</button>
        </div>
        <div class="flex gap-1 rounded-xl bg-slate-100 p-1 text-sm font-semibold" role="group" aria-label="Dokumen acuan">
          <button v-for="r in REFS" :key="r.key" type="button" class="rounded-lg px-3 py-1.5 transition-colors"
            :class="refKey === r.key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'"
            :aria-pressed="refKey === r.key" @click="refKey = r.key">{{ r.label }}</button>
        </div>
      </div>
      <ExportButton v-if="mapping" :label="`Unduh pemetaan (${periodItems.length} judul)`" :action="exportExcel" />
    </div>

    <!-- Acuan ITK untuk PkM belum tersedia -->
    <div v-if="kind === 'services' && refKey === 'ITK'" class="card py-10">
      <div class="mx-auto max-w-3xl text-center">
        <IconTile name="alert" color="#d97706" size="xl" class="mx-auto mb-4" />
        <p class="mb-2 font-bold text-slate-700">Pemetaan PkM terhadap Roadmap Institut belum disusun</p>
        <p class="text-sm leading-relaxed text-slate-600">
          Panduan Penelitian dan PkM ITK memiliki roadmap Abdimas tersendiri (Gambar 8 hal. 59 dan Tabel 9 hal. 60),
          terpisah dari tabel Bidang Fokus Riset. Salinan panduan yang tersedia baru memuat sampai halaman 51, sehingga
          pemetaan sengaja tidak dibuat memakai tabel fokus riset sebagai pengganti. Gunakan acuan
          <strong class="text-slate-800">Roadmap Fakultas</strong>, yang pilarnya berlaku untuk penelitian sekaligus PkM.
        </p>
      </div>
    </div>

    <div v-else-if="!mapping" class="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
      Belum ada data pemetaan untuk {{ scopeLabel }}. Jalankan <code>scripts/build_roadmap_mapping.py</code> lalu unggah data.
    </div>

    <template v-else>
      <!-- KPI -->
      <div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard :label="`Judul ${kindLabel} unik`" :value="counts.total" accent="#0891b2" size="sm" :hint="`${scopeLabel} · ${periode.short}`" />
        <KpiCard label="Terpetakan" :value="counts.mapped" accent="#059669" size="sm" :hint="`ke ${categoryLabel}`" />
        <KpiCard label="Cakupan roadmap" :value="coverage" kind="decimal" :decimals="1" suffix="%" accent="#d97706" size="sm" hint="judul terpetakan / seluruh judul" />
        <KpiCard :label="`${categoryLabel} tersentuh`" :value="filledCategories" :suffix="`/${totalCategories}`" accent="#7c3aed" size="sm" :hint="`${counts.unmapped} judul di luar acuan`" />
      </div>

      <p v-if="retroCount" class="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900">
        <Icon name="alert" class="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          {{ retroCount }} dari {{ counts.total }} judul berasal dari sebelum masa berlaku acuan ({{ meta.validFrom }}–{{ meta.validTo }}).
          Pemetaannya retrospektif: menunjukkan keselarasan arah, bukan kepatuhan terhadap dokumen.
          <button v-if="!onlyValid" type="button" class="font-semibold underline" @click="periodeKey = 'ts3'">Tampilkan 3 tahun terakhir</button>
        </span>
      </p>

      <!-- Kartu pilar (acuan FSTI) -->
      <section v-if="refKey === 'FSTI'">
        <div class="mb-3 flex flex-wrap items-end justify-between gap-2">
          <h2 class="text-lg font-black text-slate-900">Sebaran terhadap 4 pilar</h2>
          <p class="text-xs text-slate-500">Klik pilar untuk menyaring daftar judul</p>
        </div>
        <div class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          <button
            v-for="p in pillarCards"
            :key="p.code"
            type="button"
            class="flex h-full flex-col rounded-2xl border bg-white p-5 text-left transition-colors"
            :class="pillarFilter === p.code ? 'border-blue-300 ring-2 ring-blue-100' : 'border-slate-200 hover:border-slate-300'"
            :aria-pressed="pillarFilter === p.code"
            @click="togglePillar(p.code)"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="rounded-md px-1.5 py-0.5 text-[11px] font-bold" :style="{ background: p.color + '1a', color: p.color }">{{ p.code }}</span>
              <span class="text-2xl font-black tabular-nums text-slate-900">{{ p.count }}</span>
            </div>
            <h3 class="mt-2 text-sm font-bold leading-snug text-slate-800">{{ p.name }}</h3>
            <div class="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div class="h-full rounded-full" :style="{ width: p.pct + '%', background: p.color }" />
            </div>
            <p class="mt-1.5 text-[11px] text-slate-500">{{ p.pct }}% judul<span v-if="p.flagship"> · Unggulan: {{ p.flagship }}</span></p>
            <div class="mt-3 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-600">
              <template v-if="selectedProdi">
                <span class="font-semibold text-slate-700">Peran {{ selectedProdi.code }}: </span>
                <span :class="!p.roles[selectedProdi.name] && 'text-slate-500'">{{ p.roles[selectedProdi.name] || 'tidak disebut pada pilar ini' }}</span>
              </template>
              <template v-else>
                <span class="font-semibold text-slate-700">Prodi berperan:</span>
                <span class="mt-1 flex flex-wrap gap-1">
                  <span v-for="(role, name) in p.roles" :key="name" class="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600" :title="role">{{ codeOf(name) }}</span>
                  <span v-if="!Object.keys(p.roles).length" class="text-slate-500">–</span>
                </span>
              </template>
            </div>
          </button>
        </div>
      </section>

      <!-- Acuan ITK: daftar sub tema per pusat penelitian -->
      <section v-else class="card">
        <h2 class="mb-4 text-lg font-black text-slate-900">Sebaran terhadap {{ categoryLabel }}</h2>
        <div class="grid grid-cols-1 gap-x-8 gap-y-5 lg:grid-cols-2">
          <div v-for="g in itkGroups" :key="g.center">
            <p class="mb-2 text-xs font-bold text-slate-500">{{ g.center }} · {{ g.count }} judul</p>
            <ul class="space-y-1">
              <li v-for="c in g.items" :key="c.code">
                <button type="button" class="flex w-full items-center gap-3 rounded-lg px-2 py-1 text-left hover:bg-slate-50" :class="pillarFilter === c.code && 'bg-blue-50'" :aria-pressed="pillarFilter === c.code" @click="togglePillar(c.code)">
                  <span class="w-14 shrink-0 text-[11px] font-bold" :style="{ color: c.color }">{{ c.code }}</span>
                  <span class="min-w-0 flex-1 truncate text-xs text-slate-700" :title="c.name">{{ c.name }}</span>
                  <span class="h-1.5 w-20 shrink-0 overflow-hidden rounded-full bg-slate-100"><span class="block h-full rounded-full" :style="{ width: c.bar + '%', background: c.color }" /></span>
                  <span class="w-6 shrink-0 text-right text-xs font-bold tabular-nums text-slate-800">{{ c.count }}</span>
                </button>
              </li>
            </ul>
          </div>
        </div>
      </section>

      <!-- Matriks prodi × pilar -->
      <section v-if="matrix.length > 1" class="card !p-0 overflow-hidden">
        <div class="p-5 pb-3">
          <h2 class="text-lg font-black text-slate-900">Kontribusi prodi per pilar</h2>
          <p class="mt-0.5 text-xs text-slate-500">
            Jumlah judul {{ kindLabel }} per prodi. Sel bertitik = prodi disebut berperan pada pilar itu dalam dokumen roadmap;
            sel bertitik yang kosong menandai peran yang belum terlihat di data. Klik nama prodi untuk membukanya.
          </p>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full min-w-[640px] text-sm">
            <thead>
              <tr class="border-y border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500">
                <th scope="col" class="px-5 py-2 text-left">Prodi</th>
                <th v-for="code in pillarCodes" :key="code" scope="col" class="px-3 py-2 text-center" :title="pillars[code]?.name">{{ code }} · {{ shortName(code) }}</th>
                <th scope="col" class="px-3 py-2 text-center">Di luar</th>
                <th scope="col" class="px-5 py-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="row in matrix" :key="row.prodi.slug">
                <th scope="row" class="px-5 py-2 text-left font-normal">
                  <button type="button" class="font-semibold text-slate-700 hover:text-blue-700" @click="scope = row.prodi.slug">{{ row.prodi.name }}</button>
                </th>
                <td v-for="c in row.cells" :key="c.code" class="px-2 py-1.5 text-center">
                  <span
                    class="relative inline-flex h-8 min-w-[3rem] items-center justify-center rounded-lg px-2 text-sm tabular-nums"
                    :class="c.role && !c.count ? 'border border-dashed border-amber-400 text-amber-700' : 'text-slate-800'"
                    :style="c.count ? { background: cellBg(c) } : {}"
                    :title="c.role ? `Peran ${row.prodi.code}: ${c.role}` : 'Tidak disebut pada pilar ini'"
                  >
                    <span v-if="c.role" class="absolute right-1 top-1 h-1.5 w-1.5 rounded-full" :style="{ background: PILLAR_COLOR[c.code] }" aria-hidden="true" />
                    {{ c.count || '·' }}
                  </span>
                </td>
                <td class="px-3 py-1.5 text-center text-sm tabular-nums text-slate-500">{{ row.unmapped }}</td>
                <td class="px-5 py-1.5 text-right text-sm font-bold tabular-nums text-slate-800">{{ row.total }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- Daftar judul -->
      <section class="card">
        <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 class="text-lg font-black text-slate-900">Rincian pemetaan judul</h2>
            <p class="mt-0.5 text-xs text-slate-500">{{ filtered.length }} dari {{ periodItems.length }} judul · kata kunci pemicu disorot</p>
          </div>
          <label class="relative w-full sm:w-72">
            <span class="sr-only">Cari judul, ketua, atau anggota</span>
            <Icon name="search" class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input v-model="query" type="search" placeholder="Cari judul / dosen…" class="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-blue-300 focus:outline-none focus:ring-2 focus:ring-blue-100" />
          </label>
        </div>
        <div class="mb-4 flex flex-wrap gap-1.5">
          <button v-for="f in chips" :key="f.key" type="button" class="rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors"
            :class="pillarFilter === f.key ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'"
            :aria-pressed="pillarFilter === f.key" @click="pillarFilter = f.key">{{ f.label }} <span class="opacity-70">{{ f.count }}</span></button>
        </div>

        <ul class="space-y-3">
          <li v-for="it in visible" :key="it.key" class="rounded-xl border border-slate-200 p-4">
            <div class="flex items-start gap-3">
              <span class="shrink-0 rounded px-1.5 py-0.5 text-[11px] font-bold" :style="{ background: categoryColor(it.pillar) + '1a', color: categoryColor(it.pillar) }">{{ it.pillar || 'Di luar' }}</span>
              <div class="min-w-0 flex-1">
                <h3 class="text-sm font-semibold leading-snug text-slate-800">
                  <template v-for="(s, i) in segments(it)" :key="i"><mark v-if="s.hit" class="rounded bg-amber-100 px-0.5 text-slate-900">{{ s.text }}</mark><template v-else>{{ s.text }}</template></template>
                </h3>
                <p class="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                  <span class="font-semibold text-slate-600">{{ it.year || 'Tanpa tahun' }}</span>
                  <span v-if="it.grantCategory">· {{ it.grantCategory }}</span>
                  <span>· Ketua: {{ it.leader || '–' }}</span>
                  <span v-if="!it.leaderIsInternal" class="rounded bg-amber-50 px-1.5 py-0.5 font-semibold text-amber-800">ketua dari luar {{ it.prodiCodes.join('/') }}</span>
                  <span v-if="it.year && Number(it.year) < meta.validFrom" class="rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-600">retrospektif</span>
                </p>
                <p class="mt-1 text-xs text-slate-600">
                  <span class="font-semibold text-slate-700">Dosen {{ it.prodiCodes.join(', ') }}:</span>
                  <template v-for="(m, i) in it.members" :key="m">
                    <router-link v-if="it.memberIds[i]" :to="{ name: 'DosenProfil', params: { sintaId: it.memberIds[i] } }" class="ml-1 font-medium text-blue-700 hover:underline">{{ m }}</router-link>
                    <span v-else class="ml-1">{{ m }}</span><span v-if="i < it.members.length - 1">,</span>
                  </template>
                </p>
                <p class="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-600">{{ it.reason }}</p>
                <p v-if="it.supportingPillars?.length" class="mt-1.5 text-[11px] text-slate-500">
                  Pilar pendukung: {{ it.supportingPillars.map(sp => `${sp} ${shortName(sp)}`).join(', ') }}
                </p>
              </div>
            </div>
          </li>
        </ul>
        <p v-if="!filtered.length" class="py-8 text-center text-sm text-slate-500">Tidak ada judul pada saringan ini.</p>
        <div v-if="filtered.length > limit" class="mt-4 text-center">
          <button type="button" class="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:border-slate-300 hover:text-slate-900" @click="limit += 30">
            Tampilkan lebih banyak ({{ filtered.length - limit }} lagi)
          </button>
        </div>
      </section>

      <!-- Metode (bukti AMI) -->
      <details class="card !p-5">
        <summary class="cursor-pointer list-none text-sm font-bold text-slate-800">
          <span class="inline-flex items-center gap-2"><Icon name="document" class="h-4 w-4 text-slate-500" /> Dasar & metode pemetaan (untuk AMI)</span>
        </summary>
        <div class="mt-3 space-y-2 text-xs leading-relaxed text-slate-600">
          <p class="font-semibold text-slate-800">Butir AMI: “Apakah program studi memiliki pemetaan judul {{ kindLabel }} terhadap roadmap jurusan / ITK?”</p>
          <p><strong class="text-slate-800">Acuan:</strong> {{ meta.reference }} — {{ meta.referenceDoc }}. {{ meta.referenceScope }}</p>
          <p><strong class="text-slate-800">Masa berlaku:</strong> {{ meta.validityNote }}</p>
          <p><strong class="text-slate-800">Asal kata kunci:</strong> {{ meta.keywordBasis }}</p>
          <p><strong class="text-slate-800">Cara pemetaan:</strong> {{ meta.method }}</p>
          <p><strong class="text-slate-800">Kepemilikan judul:</strong> {{ meta.ownershipRule }} Judul yang dikerjakan beberapa prodi dihitung sekali pada tampilan gabungan.</p>
          <p v-if="meta.generatedAt" class="text-slate-500">Pemetaan diperbarui {{ formatDateID(meta.generatedAt) }}. Peta tema berbasis AI ada di
            <router-link :to="{ name: 'Penelitian', query: { ...$route.query, tab: 'roadmap' } }" class="font-semibold text-blue-700 hover:underline">Penelitian → Peta & Arah Riset</router-link>.
          </p>
        </div>
      </details>
    </template>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { prodiRegistry, prodiList } from '../../data/prodi/index.js'
import { useFilters } from '../../composables/useFilters.js'
import { mergeMappings, countByPillar, pillarMatrix, categoryColor, highlightSegments, readableTitle, PILLAR_COLOR, normTitle } from '../../lib/roadmap.js'
import { downloadWorkbook, standardInfo, safeFilename } from '../../utils/exportExcel.js'
import { formatDateID } from '../../utils/format.js'
import Icon from '../ui/Icon.vue'
import IconTile from '../ui/IconTile.vue'
import KpiCard from '../ui/KpiCard.vue'
import ExportButton from '../ui/ExportButton.vue'

const props = defineProps({ doc: { type: Object, default: null } })
const route = useRoute()
const { scope, scopeProdi, scopeLabel, selectedProdi, periode, periodeKey, inPeriod } = useFilters()

const KINDS = [{ key: 'research', label: 'Penelitian' }, { key: 'services', label: 'PkM' }]
const REFS = [{ key: 'FSTI', label: 'Roadmap Fakultas' }, { key: 'ITK', label: 'Roadmap Institut' }]
// Tautan lama Pengabdian → Pemetaan membawa ?jenis=pkm
const kind = ref(route.query.jenis === 'pkm' ? 'services' : 'research')
const refKey = ref('FSTI')
const pillarFilter = ref('all')
const query = ref('')
const limit = ref(30)

const kindLabel = computed(() => (kind.value === 'services' ? 'PkM' : 'penelitian'))
const mapping = computed(() => mergeMappings(prodiRegistry, scopeProdi.value, kind.value, refKey.value))
const meta = computed(() => mapping.value?.metadata || {})
const pillars = computed(() => mapping.value?.pillars || {})
const pillarCodes = computed(() => Object.keys(pillars.value))
const categoryLabel = computed(() => meta.value.categoryLabel || 'Pilar')
const docPillars = computed(() => props.doc?.pillars || {})

const periodItems = computed(() => (mapping.value?.items || []).filter(it => inPeriod(it.year)))
const counts = computed(() => countByPillar(periodItems.value, pillars.value))
const coverage = computed(() => (counts.value.total ? Math.round((counts.value.mapped / counts.value.total) * 1000) / 10 : 0))
const totalCategories = computed(() => pillarCodes.value.length)
const filledCategories = computed(() => Object.values(counts.value.per).filter(n => n > 0).length)
const retroCount = computed(() => periodItems.value.filter(it => it.year && Number(it.year) < meta.value.validFrom).length)
const onlyValid = computed(() => periode.value.from !== null && periode.value.from >= meta.value.validFrom)

const codeByName = Object.fromEntries(prodiList.map(p => [p.name, p.code]))
const codeOf = name => codeByName[name] || name
const shortName = code => docPillars.value[code]?.short || pillars.value[code]?.short || ''

const pillarCards = computed(() => pillarCodes.value.map(code => {
  const count = counts.value.per[code] || 0
  return {
    code,
    name: pillars.value[code].name,
    flagship: pillars.value[code].flagship || docPillars.value[code]?.flagship,
    roles: docPillars.value[code]?.roles || pillars.value[code].roles || {},
    count,
    pct: counts.value.total ? Math.round((count / counts.value.total) * 1000) / 10 : 0,
    color: PILLAR_COLOR[code],
  }
}))

const itkGroups = computed(() => {
  const max = Math.max(1, ...Object.values(counts.value.per))
  const groups = new Map()
  for (const [code, c] of Object.entries(pillars.value)) {
    const center = c.theme && c.center === 'Pusat Penelitian TIK Smart City' ? `TIK Smart City · ${c.theme}` : (c.center || 'Lainnya')
    if (!groups.has(center)) groups.set(center, { center, count: 0, items: [] })
    const n = counts.value.per[code] || 0
    const g = groups.get(center)
    g.count += n
    g.items.push({ code, name: c.name, count: n, bar: (n / max) * 100, color: categoryColor(code) })
  }
  return [...groups.values()]
})

const matrix = computed(() => (refKey.value === 'FSTI' && mapping.value
  ? pillarMatrix(periodItems.value, mapping.value.prodi, pillars.value, docPillars.value)
  : []))
function cellBg(c) {
  const alpha = Math.round(Math.min(0.08 + c.share * 0.9, 0.6) * 255).toString(16).padStart(2, '0')
  return PILLAR_COLOR[c.code] + alpha
}

function togglePillar(code) { pillarFilter.value = pillarFilter.value === code ? 'all' : code }

const chips = computed(() => {
  const list = [{ key: 'all', label: 'Semua', count: counts.value.total }]
  for (const code of pillarCodes.value) if (counts.value.per[code]) list.push({ key: code, label: code, count: counts.value.per[code] })
  if (counts.value.unmapped) list.push({ key: 'NA', label: 'Di luar acuan', count: counts.value.unmapped })
  return list
})

const filtered = computed(() => {
  const q = normTitle(query.value)
  return periodItems.value
    .filter(it => pillarFilter.value === 'all' || (pillarFilter.value === 'NA' ? !it.pillar : it.pillar === pillarFilter.value))
    .filter(it => !q || normTitle([it.title, it.leader, ...it.members].join(' ')).includes(q))
    .sort((a, b) => (Number(b.year) || 0) - (Number(a.year) || 0) || a.title.localeCompare(b.title))
})
const visible = computed(() => filtered.value.slice(0, limit.value))

const segments = it => highlightSegments(readableTitle(it.title), (it.evidence?.[it.pillar] || []).map(e => e.keyword))

watch([kind, refKey, scope], () => { pillarFilter.value = 'all'; limit.value = 30 })
watch([query, pillarFilter, periodeKey], () => { limit.value = 30 })

async function exportExcel() {
  const m = meta.value
  const info = standardInfo({ scope: scopeLabel.value, periode: periode.value.label, source: 'SINTA', key: 'sintaData' })
  const years = [...new Set(periodItems.value.map(it => it.year).filter(Boolean))].sort()
  const recap = [...pillarCodes.value, null].map(code => {
    const row = { code: code || '–', name: code ? pillars.value[code].name : 'Di luar acuan' }
    let total = 0
    for (const y of years) {
      const n = periodItems.value.filter(it => it.year === y && (code ? it.pillar === code : !it.pillar)).length
      row[`y${y}`] = n
      total += n
    }
    row.total = total
    return row
  })
  await downloadWorkbook(safeFilename(`Pemetaan_Roadmap_${refKey.value}_${kind.value === 'services' ? 'PkM' : 'Penelitian'}_${scopeLabel.value}_${periode.value.short}`), [
    {
      name: 'Rekap',
      title: `Pemetaan judul ${kindLabel.value} terhadap ${m.reference} — ${scopeLabel.value}`,
      info: [...info, `Acuan: ${m.referenceDoc}`, `Cakupan roadmap: ${counts.value.mapped} dari ${counts.value.total} judul (${coverage.value}%)`],
      columns: [
        { header: 'Kode', key: 'code', width: 9 },
        { header: categoryLabel.value, key: 'name', width: 48 },
        ...years.map(y => ({ header: String(y), key: `y${y}`, width: 8, type: 'number' })),
        { header: 'Total', key: 'total', width: 9, type: 'number' },
      ],
      rows: recap,
      notes: [m.method, m.keywordBasis, m.validityNote].filter(Boolean),
    },
    {
      name: 'Rincian',
      title: `Rincian pemetaan judul ${kindLabel.value} — ${scopeLabel.value}`,
      info,
      columns: [
        { header: 'Tahun', key: 'year', width: 8 },
        { header: 'Judul', key: 'title', width: 70 },
        { header: 'Skema', key: 'grant', width: 12 },
        { header: 'Ketua', key: 'leader', width: 26 },
        { header: 'Dosen prodi', key: 'members', width: 34 },
        { header: 'Prodi', key: 'prodi', width: 10 },
        { header: 'Kode', key: 'pillar', width: 9 },
        { header: categoryLabel.value, key: 'pillarName', width: 34 },
        { header: 'Kata kunci pemicu', key: 'keywords', width: 26 },
        { header: 'Pendukung', key: 'support', width: 12 },
        { header: 'Alasan', key: 'reason', width: 60 },
      ],
      rows: filtered.value.map(it => ({
        year: it.year || '',
        title: it.title,
        grant: it.grantCategory || '',
        leader: it.leader || '',
        members: it.members.join('; '),
        prodi: it.prodiCodes.join(', '),
        pillar: it.pillar || '–',
        pillarName: it.pillar ? pillars.value[it.pillar]?.name : 'Di luar acuan',
        keywords: (it.evidence?.[it.pillar] || []).map(e => e.keyword).join(', '),
        support: (it.supportingPillars || []).join(', '),
        reason: it.reason,
      })),
    },
  ])
}
</script>
