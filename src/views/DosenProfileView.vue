<template>
  <div class="space-y-6">
    <router-link :to="{ name: 'Dosen' }" class="inline-flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-blue-700">
      <Icon name="chevron-left" class="h-4 w-4" />
      Direktori Dosen
    </router-link>

    <div v-if="!lec" class="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
      <p class="font-semibold text-slate-700">Dosen dengan SINTA ID {{ sintaId }} tidak ditemukan.</p>
      <p class="mt-1 text-sm text-slate-500">Mungkin prodinya belum tersinkron atau ID-nya berubah.</p>
    </div>

    <template v-else>
      <!-- Identitas -->
      <section class="flex flex-col gap-5 rounded-3xl border border-slate-200 bg-white p-6 md:flex-row md:items-center md:p-8">
        <img v-if="lec.photo" :src="lec.photo" alt="" class="h-20 w-20 shrink-0 rounded-2xl border border-slate-100 object-cover" referrerpolicy="no-referrer" />
        <div v-else class="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-2xl font-bold text-slate-500">{{ initials }}</div>
        <div class="min-w-0 flex-1">
          <h1 class="font-display text-2xl font-extrabold tracking-tight text-slate-900 md:text-3xl">{{ lec.name }}</h1>
          <p class="mt-1 text-sm text-slate-500">{{ lec.prodi.name }} · Jurusan {{ lec.prodi.jurusan }}</p>
          <div class="mt-3 flex flex-wrap gap-2 text-xs">
            <span v-for="b in badges" :key="b" class="rounded-md bg-slate-100 px-2 py-1 font-semibold text-slate-600">{{ b }}</span>
            <a :href="sintaUrl" target="_blank" rel="noopener" class="rounded-md bg-orange-50 px-2 py-1 font-semibold text-orange-700 hover:bg-orange-100">SINTA ↗</a>
            <a v-if="lec.config.scholarUrl" :href="lec.config.scholarUrl" target="_blank" rel="noopener" class="rounded-md bg-blue-50 px-2 py-1 font-semibold text-blue-700 hover:bg-blue-100">Google Scholar ↗</a>
          </div>
        </div>
        <div class="flex flex-col items-start gap-2 md:items-end">
          <ExportButton primary label="Unduh profil (Excel)" :action="exportProfile" />
          <p class="text-xs text-slate-500">{{ meta }}</p>
        </div>
      </section>

      <!-- KPI periode -->
      <div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard label="Penelitian" :value="research.length" accent="#2563eb" :hint="`${research.filter(isLeader).length} sebagai ketua · ${periode.short}`" />
        <KpiCard label="Pengabdian" :value="services.length" accent="#059669" :hint="`${services.filter(isLeader).length} sebagai ketua · ${periode.short}`" />
        <KpiCard label="Publikasi" :value="pubs.length" accent="#4f46e5" :hint="`Scopus ${pubs.filter(p => p.src === 'Scopus').length} · SINTA ${pubs.filter(p => p.src === 'SINTA').length} · ${periode.short}`" />
        <KpiCard label="Dana sebagai ketua" :value="leaderFunding" kind="currency" accent="#d97706" :hint="`Penelitian + PkM · ${periode.short}`" />
      </div>

      <div class="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <!-- Rekap per tahun -->
        <section class="card lg:col-span-2">
          <h2 class="mb-1 text-base font-bold text-slate-800">Rekap per tahun</h2>
          <p class="mb-4 text-xs text-slate-500">Enam tahun terakhir, tidak terpengaruh filter periode.</p>
          <div class="overflow-x-auto">
            <table class="w-full text-sm">
              <thead>
                <tr class="border-b border-slate-200 text-xs text-slate-500">
                  <th class="py-2 pr-3 text-left font-semibold">Indikator</th>
                  <th v-for="y in yearCols" :key="y" class="px-2 py-2 text-right font-semibold" :class="inPeriod(y) ? 'text-slate-800' : ''">{{ y }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in yearly" :key="row.label" class="border-b border-slate-100">
                  <td class="py-2 pr-3 text-slate-600">{{ row.label }}</td>
                  <td v-for="y in yearCols" :key="y" class="px-2 py-2 text-right tabular-nums" :class="[inPeriod(y) ? 'bg-blue-50/50 font-semibold text-slate-800' : 'text-slate-500']">{{ row.byYear[y] || '·' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p class="mt-2 text-xs text-slate-500">Kolom berlatar biru = masuk periode terpilih.</p>
        </section>

        <!-- Kelengkapan data -->
        <section class="card">
          <h2 class="mb-1 text-base font-bold text-slate-800">Kelengkapan data</h2>
          <p class="mb-3 text-xs text-slate-500">Hal yang sebaiknya dirapikan di SINTA/PDDikti agar rekap akurat.</p>
          <ul v-if="checks.length" class="space-y-2">
            <li v-for="c in checks" :key="c.text" class="flex gap-2 text-sm">
              <span :class="c.level === 'warn' ? 'text-amber-500' : 'text-slate-400'" aria-hidden="true">{{ c.level === 'warn' ? '!' : 'i' }}</span>
              <span class="text-slate-600"><span class="sr-only">{{ c.level === 'warn' ? 'Perlu dicek:' : 'Info:' }}</span>{{ c.text }}</span>
            </li>
          </ul>
          <p v-else class="text-sm text-emerald-700">Tidak ada catatan. Data terlihat lengkap.</p>
        </section>
      </div>

      <div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section class="card">
          <h2 class="mb-3 text-base font-bold text-slate-800">Kepakaran</h2>
          <div v-if="keywords.length" class="flex flex-wrap gap-1.5">
            <span v-for="k in keywords" :key="k" class="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">{{ k }}</span>
          </div>
          <p v-else class="text-sm text-slate-500">Belum ada profil kepakaran.</p>
          <p class="mt-3 text-xs text-slate-500">Disarikan dari judul penelitian &amp; pengabdian.</p>
        </section>
        <section class="card">
          <h2 class="mb-3 text-base font-bold text-slate-800">Mitra kolaborasi di FSTI</h2>
          <ul v-if="partners.length" class="divide-y divide-slate-100">
            <li v-for="p in partners" :key="p.name" class="flex items-center justify-between gap-3 py-2 text-sm">
              <router-link v-if="p.sintaId" :to="{ name: 'DosenProfil', params: { sintaId: p.sintaId } }" class="truncate font-medium text-slate-700 hover:text-blue-700">{{ p.name }}</router-link>
              <span v-else class="truncate text-slate-600">{{ p.name }}</span>
              <span class="shrink-0 text-xs tabular-nums text-slate-500">{{ p.count }} judul bersama</span>
            </li>
          </ul>
          <p v-else class="text-sm text-slate-500">Belum ada judul bersama dosen FSTI lain.</p>
          <p class="mt-3 text-xs text-slate-500">Dari ketua/anggota penelitian &amp; PkM, semua tahun.</p>
        </section>
      </div>

      <!-- Detail -->
      <TabNav v-model="tab" :tabs="tabs" />
      <section class="card">
        <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-base font-bold text-slate-800">{{ tabs.find(t => t.key === tab)?.label }}</h2>
          <span class="text-xs text-slate-500">{{ tabNote }}</span>
        </div>

        <ul v-if="tab === 'research' || tab === 'services'" class="divide-y divide-slate-100">
          <li v-for="it in (tab === 'research' ? research : services)" :key="it.title + it.year" class="py-3">
            <p class="text-sm font-medium text-slate-800">{{ it.title }}</p>
            <p class="mt-1 text-xs text-slate-500">
              {{ it.year }} · <span :class="isLeader(it) ? 'font-semibold text-blue-700' : ''">{{ isLeader(it) ? 'Ketua' : `Anggota (ketua: ${it.leader || '-'})` }}</span>
              <template v-if="it.grantType"> · {{ it.grantType }}</template>
              <template v-if="it.fundingAmount"> · {{ formatCurrencyShort(it.fundingAmount) }}</template>
            </p>
          </li>
        </ul>

        <ul v-else-if="tab === 'pubs'" class="divide-y divide-slate-100">
          <li v-for="p in pubs" :key="p.src + p.title + p.year" class="flex gap-3 py-3">
            <span class="h-fit shrink-0 rounded-md px-2 py-0.5 text-[11px] font-bold" :class="p.src === 'Scopus' ? 'bg-indigo-100 text-indigo-700' : 'bg-sky-100 text-sky-700'">{{ p.src }} {{ p.rank }}</span>
            <div>
              <p class="text-sm font-medium text-slate-800">{{ p.title }}</p>
              <p class="mt-0.5 text-xs text-slate-500">{{ p.year }}</p>
            </div>
          </li>
        </ul>

        <div v-else-if="tab === 'allworks'">
          <p v-if="!workMatch" class="text-sm text-slate-500">Data publikasi gabungan belum tersedia untuk prodi dosen ini.</p>
          <template v-else>
            <div class="mb-3 flex flex-wrap items-center gap-2 text-xs">
              <span v-if="workMatch.confidence === 'nama'" class="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1 font-semibold text-amber-800">
                <Icon name="info" class="h-3.5 w-3.5" /> Akun OpenAlex dicocokkan dari nama lengkap (belum ada judul yang sama di SINTA)
              </span>
              <span v-else-if="!workMatch.openalexIds?.length" class="rounded-lg bg-slate-100 px-2.5 py-1 font-semibold text-slate-600">Akun OpenAlex belum ditemukan</span>
              <a v-for="id in workMatch.openalexIds || []" :key="id" :href="`https://openalex.org/authors/${id}`" target="_blank" rel="noopener"
                 class="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold text-violet-700 hover:bg-violet-50">
                OpenAlex {{ id }} <Icon name="external" class="h-3.5 w-3.5" />
              </a>
              <span v-if="onlyOaCount" class="text-slate-500">· {{ onlyOaCount }} karya belum tercatat di SINTA</span>
            </div>
            <ul class="divide-y divide-slate-100">
              <li v-for="w in allWorks" :key="w.doi || w.title + w.year" class="flex items-start gap-3 py-3">
                <div class="min-w-0 flex-1">
                  <p class="text-sm font-medium text-slate-800">{{ w.title }}</p>
                  <p class="mt-0.5 text-xs text-slate-500">
                    {{ w.year || 'Tanpa tahun' }}<template v-if="w.venue"> · <span class="italic">{{ w.venue }}</span></template>
                  </p>
                  <div class="mt-1.5 flex flex-wrap gap-1.5">
                    <span v-for="src in w.sources" :key="src" class="rounded-md px-1.5 py-0.5 text-[11px] font-semibold" :class="SRC_STYLE[src].cls">{{ SRC_STYLE[src].label }}</span>
                    <span v-if="w.openAccess && w.openAccess !== 'closed'" class="rounded-md bg-cyan-50 px-1.5 py-0.5 text-[11px] font-semibold text-cyan-800">Open access</span>
                  </div>
                </div>
                <div class="flex shrink-0 flex-col items-end gap-1">
                  <span v-if="w.citedByOpenAlex" class="text-xs font-bold tabular-nums text-slate-700">{{ w.citedByOpenAlex }} <span class="font-medium text-slate-500">sitasi</span></span>
                  <a v-if="w.doi" :href="`https://doi.org/${w.doi}`" target="_blank" rel="noopener" :aria-label="`Buka DOI ${w.doi}`"
                     class="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-50">
                    DOI <Icon name="external" class="h-3.5 w-3.5" />
                  </a>
                </div>
              </li>
            </ul>
          </template>
        </div>

        <div v-else-if="tab === 'teach'">
          <p v-if="!lec.pddikti" class="text-sm text-slate-500">Belum ada data PDDikti untuk dosen ini.</p>
          <div v-else class="space-y-4">
            <p class="text-sm text-slate-600">
              {{ lec.pddikti.stats?.totalClassesTaught || 0 }} kelas · {{ lec.pddikti.stats?.totalUniqueCourses || 0 }} mata kuliah unik · {{ lec.pddikti.stats?.totalSemestersTaught || 0 }} semester (kumulatif)
            </p>
            <div v-for="sem in (lec.pddikti.teachingBySemester || []).slice(0, 6)" :key="sem.semester">
              <p class="mb-1 text-xs font-semibold text-slate-500">{{ sem.semester }}</p>
              <div class="flex flex-wrap gap-1.5">
                <span v-for="c in sem.classes" :key="c.kode_matkul + c.nama_kelas" class="rounded-md bg-cyan-50 px-2 py-1 text-xs text-cyan-800">{{ c.nama_matkul }} ({{ c.nama_kelas }})</span>
              </div>
            </div>
            <div v-if="lec.pddikti.studyHistory?.length">
              <p class="mb-1 mt-2 text-xs font-semibold text-slate-500">Riwayat pendidikan</p>
              <ul class="space-y-1 text-sm text-slate-600">
                <li v-for="s in lec.pddikti.studyHistory" :key="s.jenjang + s.nama_pt">{{ s.jenjang }} {{ s.nama_prodi }}, {{ s.nama_pt }} ({{ s.tahun_lulus || '-' }})</li>
              </ul>
            </div>
          </div>
        </div>

        <div v-else-if="tab === 'supervision'">
          <p v-if="!theses.length" class="text-sm text-slate-500">Belum ada data bimbingan dari Repository ITK.</p>
          <ul v-else class="divide-y divide-slate-100">
            <li v-for="t in theses" :key="t.eprintId + t.slot" class="py-3">
              <a :href="t.url" target="_blank" rel="noopener" class="text-sm font-medium text-slate-800 hover:text-blue-700">{{ t.title }}</a>
              <p class="mt-1 text-xs text-slate-500">{{ t.year }} · {{ t.slot }}<template v-if="t.students?.length"> · {{ t.students.join(', ') }}</template></p>
            </li>
          </ul>
        </div>

        <div v-else-if="tab === 'other'" class="grid gap-6 md:grid-cols-2">
          <div>
            <p class="mb-2 text-xs font-semibold text-slate-500">HKI (semua tahun)</p>
            <ul v-if="hki.length" class="space-y-1.5 text-sm text-slate-700">
              <li v-for="h in hki" :key="h.title">• {{ h.title }} <span class="text-xs text-slate-500">({{ h.year || 'tahun ?' }} · {{ h.jenis || h.category }} · {{ (h.sources || []).join(' + ') }})</span></li>
            </ul>
            <p v-else class="text-sm text-slate-500">Tidak ada.</p>
          </div>
          <div>
            <p class="mb-2 text-xs font-semibold text-slate-500">Buku · {{ periode.short }}</p>
            <ul v-if="books.length" class="space-y-1.5 text-sm text-slate-700">
              <li v-for="b in books" :key="b.title">• {{ b.title }} <span class="text-xs text-slate-500">({{ b.year }})</span></li>
            </ul>
            <p v-else class="text-sm text-slate-500">Tidak ada.</p>
          </div>
        </div>

        <p v-if="currentEmpty" class="text-sm text-slate-500">Tidak ada data pada periode {{ periode.short }}.</p>
      </section>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { getLecturer, nameIndex, normName } from '../data/lecturers.js'
import { prodiRegistry } from '../data/prodi/index.js'
import { useFilters, TS } from '../composables/useFilters.js'
import { syncLabel, formatCurrencyShort } from '../utils/format.js'
import { downloadWorkbook, standardInfo, safeFilename } from '../utils/exportExcel.js'
import KpiCard from '../components/ui/KpiCard.vue'
import TabNav from '../components/ui/TabNav.vue'
import Icon from '../components/ui/Icon.vue'
import ExportButton from '../components/ui/ExportButton.vue'

const route = useRoute()
const { periode, inPeriod } = useFilters()
const meta = syncLabel('SINTA')

const sintaId = computed(() => String(route.params.sintaId))
const lec = computed(() => getLecturer(sintaId.value))
watch(lec, l => { if (l) document.title = `${l.name} - SITRIA` }, { immediate: true })

const initials = computed(() => (lec.value?.name || '').split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase())
const sintaUrl = computed(() => lec.value?.config.sintaUrl || `https://sinta.kemdiktisaintek.go.id/authors/profile/${sintaId.value}`)
const badges = computed(() => {
  const p = lec.value?.pddikti?.profile || {}
  const h = lec.value?.homebase || {}
  const pend = p.pendidikan_tertinggi || h.pendidikan
  const status = lec.value?.config?.statusOverride || h.statusAktif || p.status_aktivitas
  return [p.jabatan_akademik, pend && `Pendidikan ${pend}`, p.status_ikatan_kerja || h.ikatanKerja, status].filter(Boolean)
})

const s = computed(() => lec.value?.sinta || {})
const isLeader = it => normName(it.leader) === normName(lec.value?.name)
const byYearDesc = (a, b) => (parseInt(b.year) || 0) - (parseInt(a.year) || 0)

const research = computed(() => (s.value.research || []).filter(r => inPeriod(r.year)).sort(byYearDesc))
const services = computed(() => (s.value.services || []).filter(r => inPeriod(r.year)).sort(byYearDesc))
const allPubs = computed(() => [
  ...(s.value.documents?.scopus?.scopusList || []).map(p => ({ ...p, src: 'Scopus', rank: p.q || 'Tanpa Q' })),
  ...(s.value.documents?.sinta?.sintaList || []).map(p => ({ ...p, src: 'SINTA', rank: p.rank || '' })),
])
const pubs = computed(() => allPubs.value.filter(p => inPeriod(p.year)).sort(byYearDesc))

// --- Semua karya: gabungan SINTA + OpenAlex (scripts/openalex_sync.py) ---
const SRC_STYLE = {
  scopus: { label: 'Scopus', cls: 'bg-orange-50 text-orange-800' },
  sinta: { label: 'SINTA', cls: 'bg-blue-50 text-blue-800' },
  garuda: { label: 'Garuda', cls: 'bg-emerald-50 text-emerald-800' },
  scholar: { label: 'Google Scholar', cls: 'bg-slate-100 text-slate-700' },
  openalex: { label: 'OpenAlex', cls: 'bg-violet-50 text-violet-800' },
}
const pubData = computed(() => (lec.value ? prodiRegistry[lec.value.prodi.slug]?.publications : null))
const workMatch = computed(() => pubData.value?.lecturers?.[sintaId.value] || null)
const allWorks = computed(() => (pubData.value?.works || [])
  .filter(w => w.authors.includes(sintaId.value) && inPeriod(w.year))
  .sort(byYearDesc))
const onlyOaCount = computed(() => allWorks.value.filter(w => w.onlyOpenAlex).length)
const books = computed(() => (s.value.books || []).filter(b => inPeriod(b.year)).sort(byYearDesc))
const hki = computed(() => s.value.ipr?.list || [])
const theses = computed(() => (lec.value?.supervision?.theses || []).filter(t => inPeriod(t.year)).sort(byYearDesc))
const leaderFunding = computed(() => [...research.value, ...services.value].filter(isLeader).reduce((n, r) => n + (r.fundingAmount || 0), 0))

// --- Rekap per tahun (6 tahun terakhir) ---
const yearCols = Array.from({ length: 6 }, (_, i) => TS - 5 + i)
const countBy = list => list.reduce((m, x) => { const y = parseInt(x.year); if (y) m[y] = (m[y] || 0) + 1; return m }, {})
const yearly = computed(() => [
  { label: 'Penelitian', byYear: countBy(s.value.research || []) },
  { label: 'Pengabdian', byYear: countBy(s.value.services || []) },
  { label: 'Publikasi Scopus', byYear: countBy(s.value.documents?.scopus?.scopusList || []) },
  { label: 'Publikasi SINTA', byYear: countBy(s.value.documents?.sinta?.sintaList || []) },
  { label: 'Buku', byYear: countBy(s.value.books || []) },
  { label: 'HKI', byYear: countBy(s.value.ipr?.list || []) },
  { label: 'Bimbingan / uji TA', byYear: Object.fromEntries(Object.entries(lec.value?.supervision?.byYear || {}).map(([y, n]) => [parseInt(y), n])) },
])

// --- Kepakaran & mitra ---
const keywords = computed(() => Object.entries(lec.value?.expertise?.keywords || {}).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k]) => k))
const partners = computed(() => {
  if (!lec.value) return []
  const idx = nameIndex()
  const me = normName(lec.value.name)
  const counts = new Map()
  for (const it of [...(s.value.research || []), ...(s.value.services || [])]) {
    const names = new Set([it.leader, ...(it.members || [])].map(normName).filter(n => n && n !== me))
    names.forEach(n => { if (idx.has(n)) counts.set(n, (counts.get(n) || 0) + 1) })
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([n, count]) => ({ name: idx.get(n).name, sintaId: idx.get(n).sintaId, count }))
})

// --- Kelengkapan data ---
const checks = computed(() => {
  const l = lec.value
  if (!l) return []
  const out = []
  const sv = s.value
  if (!l.pddikti) out.push({ level: 'info', text: 'Profil PDDikti per dosen belum direkam (jabatan fungsional, riwayat mengajar).' })
  if (l.config?.statusOverride) out.push({ level: 'info', text: `Status dicatat manual di SITRIA: ${l.config.statusOverride}${l.config.statusNote ? ` (${l.config.statusNote})` : ''}.` })
  if (l.config?.keepWithoutHomebase) out.push({ level: 'info', text: `Dipertahankan di ${l.prodi.name} walau tidak ada di daftar homebase PDDikti: ${l.config.keepReason || '-'}.` })
  if (l.homebase && l.homebase.prodi.slug !== l.prodi.slug) out.push({ level: 'warn', text: `Homebase PDDikti di ${l.homebase.prodi.name}, tetapi di SITRIA tercatat di ${l.prodi.name}.` })
  const hbKnown = !!prodiRegistry[l.prodi.slug]?.pddiktiHomebase
  if (!l.homebase && hbKnown && !l.config?.keepWithoutHomebase) out.push({ level: 'warn', text: `Tidak tercantum di daftar homebase PDDikti ${l.prodi.name} (cek NIDN/homebase).` })
  if (!l.photo) out.push({ level: 'info', text: 'Foto profil SINTA/Google Scholar belum tersedia.' })
  const noYear = [...(sv.research || []), ...(sv.services || [])].filter(r => !parseInt(r.year)).length
  if (noYear) out.push({ level: 'warn', text: `${noYear} penelitian/PkM tanpa tahun, tidak ikut terhitung per periode.` })
  const noFund = [...(sv.research || []), ...(sv.services || [])].filter(r => isLeader(r) && inPeriod(r.year) && !r.fundingAmount).length
  if (noFund) out.push({ level: 'warn', text: `${noFund} kegiatan sebagai ketua (${periode.value.short}) tanpa nilai dana di SINTA.` })
  const sintaHidden = (sv.documents?.sinta?.total || 0) - (sv.documents?.sinta?.sintaList?.length || 0)
  if (sintaHidden > 0) out.push({ level: 'info', text: `${sintaHidden} publikasi SINTA tercatat di total tetapi rinciannya tidak terbaca (tidak ikut dihitung per tahun).` })
  const noQ = (sv.documents?.scopus?.scopusList || []).filter(p => !/^Q[1-4]$/i.test(p.q || '')).length
  if (noQ) out.push({ level: 'info', text: `${noQ} publikasi Scopus tanpa kuartil (umumnya prosiding).` })
  if (!pubs.value.length) out.push({ level: 'warn', text: `Tidak ada publikasi Scopus/SINTA pada ${periode.value.short}.` })
  if (!research.value.length && !services.value.length) out.push({ level: 'warn', text: `Tidak ada penelitian maupun PkM tercatat pada ${periode.value.short}.` })
  if (!l.expertise) out.push({ level: 'info', text: 'Profil kepakaran belum tersedia; akan muncul pada pembaruan data berikutnya.' })
  return out
})

// --- Tab detail ---
const tab = ref('research')
const tabs = [
  { key: 'research', label: 'Penelitian' },
  { key: 'services', label: 'Pengabdian' },
  { key: 'pubs', label: 'Publikasi' },
  { key: 'allworks', label: 'Semua Karya' },
  { key: 'teach', label: 'Pengajaran' },
  { key: 'supervision', label: 'Bimbingan TA' },
  { key: 'other', label: 'HKI & Buku' },
]
const tabNote = computed(() => ({
  research: `${research.value.length} judul · ${periode.value.short}`,
  services: `${services.value.length} kegiatan · ${periode.value.short}`,
  pubs: `${pubs.value.length} publikasi · ${periode.value.short}`,
  allworks: `${allWorks.value.length} karya · ${periode.value.short} · SINTA + OpenAlex tanpa duplikat`,
  teach: 'Sumber PDDikti, kumulatif',
  supervision: `${theses.value.length} TA · ${periode.value.short} · Repository ITK`,
  other: 'HKI semua tahun (gabungan SINTA + PDDikti); buku sesuai periode',
}[tab.value]))
const currentEmpty = computed(() => ({
  research: !research.value.length, services: !services.value.length, pubs: !pubs.value.length,
  allworks: !!workMatch.value && !allWorks.value.length,
}[tab.value] || false))

// --- Ekspor ---
async function exportProfile() {
  const l = lec.value
  const info = standardInfo({ scope: `${l.name} (${l.prodi.name})`, periode: periode.value.label })
  const act = list => list.map((r, i) => ({
    no: i + 1, title: r.title, year: r.year, role: isLeader(r) ? 'Ketua' : 'Anggota', leader: r.leader || '',
    members: (r.members || []).join('; '), scheme: r.grantType || '', source: r.source || '', dana: r.fundingAmount || 0,
  }))
  const actCols = [
    { header: 'No', key: 'no', width: 5 }, { header: 'Judul', key: 'title', width: 60 }, { header: 'Tahun', key: 'year', width: 8 },
    { header: 'Peran', key: 'role', width: 10 }, { header: 'Ketua', key: 'leader', width: 26 }, { header: 'Anggota', key: 'members', width: 34 },
    { header: 'Skema', key: 'scheme', width: 26 }, { header: 'Sumber', key: 'source', width: 18 }, { header: 'Dana', key: 'dana', width: 16, type: 'currency' },
  ]
  await downloadWorkbook(safeFilename(`Profil_${l.name}_${periode.value.short}`), [
    {
      name: 'Ringkasan', title: `Profil Tridarma — ${l.name}`, info,
      columns: [{ header: 'Indikator', key: 'label', width: 26 }, ...yearCols.map(y => ({ header: String(y), key: String(y), width: 9, type: 'number' }))],
      rows: yearly.value.map(r => ({ label: r.label, ...Object.fromEntries(yearCols.map(y => [String(y), r.byYear[y] || 0])) })),
      notes: [`Prodi: ${l.prodi.name}. ${badges.value.join(' · ')}`, `SINTA ID ${l.sintaId}. Kepakaran: ${keywords.value.join(', ') || '-'}`],
    },
    { name: 'Penelitian', title: `Penelitian — ${l.name}`, info, columns: actCols, rows: act(research.value) },
    { name: 'Pengabdian', title: `Pengabdian — ${l.name}`, info, columns: actCols, rows: act(services.value) },
    {
      name: 'Publikasi', title: `Publikasi — ${l.name}`, info,
      columns: [{ header: 'No', key: 'no', width: 5 }, { header: 'Judul', key: 'title', width: 70 }, { header: 'Tahun', key: 'year', width: 8 }, { header: 'Sumber', key: 'src', width: 10 }, { header: 'Peringkat', key: 'rank', width: 12 }],
      rows: pubs.value.map((p, i) => ({ no: i + 1, ...p })),
    },
    {
      name: 'Bimbingan TA', title: `Bimbingan & Pengujian TA — ${l.name}`, info,
      columns: [{ header: 'No', key: 'no', width: 5 }, { header: 'Judul', key: 'title', width: 70 }, { header: 'Tahun', key: 'year', width: 8 }, { header: 'Peran', key: 'slot', width: 14 }, { header: 'Mahasiswa', key: 'students', width: 30 }, { header: 'Tautan', key: 'url', width: 36 }],
      rows: theses.value.map((t, i) => ({ no: i + 1, title: t.title, year: t.year, slot: t.slot, students: (t.students || []).join('; '), url: t.url })),
    },
  ])
}
</script>
