<template>
  <div class="space-y-6">
    <!-- Prodi & periode mengikuti filter global di atas halaman -->
    <div class="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl border border-indigo-100 bg-indigo-50/60 px-4 py-3 text-sm">
      <span class="text-slate-600">DTPS dihitung per prodi: <strong class="text-slate-900">{{ selectedProdi || '—' }}</strong> · periode <strong class="text-slate-900">{{ periode.label }}</strong></span>
      <span v-if="!prodiObj" class="text-xs text-indigo-700">Cakupan masih {{ scopeLabel }}; pilih satu prodi di filter Cakupan untuk prodi lain.</span>
      <div class="ml-auto flex items-center gap-2">
        <span class="hidden md:inline text-xs text-slate-500">TS = {{ lkpsTs }}</span>
        <ExportButton primary label="Unduh rekap LKPS (Excel)" :action="exportLkps" />
      </div>
    </div>

    <div v-if="homebaseDiff" class="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="status">
      <p class="font-semibold">Daftar DTPS di SITRIA berbeda dengan homebase PDDikti {{ selectedProdi }} (semester {{ homebaseDiff.semester }}).</p>
      <p v-if="homebaseDiff.notInPddikti.length" class="mt-1">Tidak ada di homebase PDDikti: {{ homebaseDiff.notInPddikti.join(', ') }}.</p>
      <p v-if="homebaseDiff.notInSitria.length" class="mt-1">Homebase PDDikti tetapi belum di SITRIA: {{ homebaseDiff.notInSitria.join(', ') }}.</p>
      <p class="mt-1 text-xs text-amber-800">DTPS di LKPS mengikuti homebase PDDikti. Hubungi pengelola SITRIA untuk menyinkronkan daftar dosen terbaru.</p>
    </div>

    <!-- KPI rasio: digit bergulir setiap kali dosen dicentang / periode diganti -->
    <FadeContent :stagger="0.07" :duration="0.6" class-name="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <KpiCard label="Jumlah DTPS" :value="currentDtpsCount" accent="#4f46e5" :hint="`Homebase + lintas prodi terpilih`" />
      <KpiCard label="Penelitian / DTPS" :value="Number(ratioResearchPerDtps)" kind="decimal" accent="#2563eb" :hint="`${filteredResearchCount} penelitian ÷ ${currentDtpsCount} DTPS`" />
      <KpiCard label="Pengabdian / DTPS" :value="Number(ratioServicePerDtps)" kind="decimal" accent="#059669" :hint="`${filteredServiceCount} pengabdian ÷ ${currentDtpsCount} DTPS`" />
      <KpiCard label="Dana / DTPS" :value="avgFundingPerDtps" kind="currency" accent="#d97706" :hint="`${formatCurrencyShort(totalSelectedFunding)} ÷ ${currentDtpsCount} DTPS`" />
    </FadeContent>

    <!-- 3. TABEL DTPS DENGAN CHECKBOX -->
    <div class="card hover:shadow-lg transition-shadow">
      <div class="mb-4">
        <div class="flex items-center justify-between">
          <div>
            <div class="flex items-center gap-2">
              <h3 class="text-lg font-bold text-slate-800">Daftar DTPS - {{ selectedProdi }}</h3>
            </div>
            <p class="text-xs text-slate-500 mt-1">Centang dosen dari prodi lain untuk menambahkan ke hitungan DTPS</p>
          </div>
          <div class="flex flex-wrap items-center gap-2 text-xs">
            <span class="px-3 py-1 bg-indigo-100 text-indigo-700 rounded-lg font-bold">{{ currentDtpsCount }} DTPS terpilih</span>
            <span v-if="dtpsQualification.withPend" class="px-2.5 py-1 bg-emerald-50 text-emerald-800 rounded-lg font-semibold" title="Persentase S3 dari DTPS yang memiliki data pendidikan PDDikti">
              S3: {{ dtpsQualification.s3 }}/{{ currentDtpsCount }} ({{ dtpsQualification.s3Pct }}%)
            </span>
            <span v-if="dtpsQualification.withJabfung" class="px-2.5 py-1 bg-violet-50 text-violet-800 rounded-lg font-semibold" title="Lektor Kepala & Guru Besar (dari data profil PDDikti)">
              LK/GB: {{ dtpsQualification.lkgb }}/{{ dtpsQualification.withJabfung }}
            </span>
            <button
              v-if="hasCustomSelection"
              type="button"
              class="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-slate-600 hover:border-rose-300 hover:text-rose-600"
              @click="resetSimulation"
            >Reset simulasi</button>
          </div>
        </div>
      </div>

      <p class="mb-4 text-xs leading-relaxed text-slate-500">
        <span class="font-bold text-indigo-700">Homebase</span> otomatis terhitung.
        Centang <span class="font-bold text-purple-700">dosen lintas prodi</span> yang ikut mengajar untuk mensimulasikan rasio.
        Dosen homebase berstatus <span class="font-bold text-amber-700">tugas belajar</span> bisa dilepas bila instrumen akreditasi tidak menghitungnya.
        Pilihan simulasi tersimpan otomatis di browser ini per prodi.
      </p>

      <div class="overflow-x-auto max-h-[600px] overflow-y-auto">
        <table class="w-full text-sm">
          <thead class="sticky top-0 bg-white z-10">
            <tr class="border-b border-slate-200 bg-slate-50">
              <th class="text-center py-3 px-2 font-bold text-slate-700 w-12">✓</th>
              <th class="text-left py-3 px-4 font-bold text-slate-700">Nama Dosen</th>
              <th class="text-center py-3 px-4 font-bold text-slate-700">Homebase</th>
              <th class="text-center py-3 px-3 font-bold text-slate-700">Pend. / Jabfung</th>
              <th class="text-center py-3 px-2 font-bold text-slate-700 bg-blue-50">Penelitian</th>
              <th class="text-center py-3 px-2 font-bold text-slate-700 bg-emerald-50">Pengabdian</th>
              <th class="text-right py-3 px-4 font-bold text-slate-700 bg-amber-50">Total Dana</th>
              <th class="text-center py-3 px-4 font-bold text-slate-700">Status</th>
            </tr>
          </thead>
          <tbody>
            <tr 
              v-for="lecturer in allLecturersWithData" 
              :key="lecturer.name" 
              :class="[
                'border-b border-slate-100 hover:bg-slate-50 transition-colors',
                lecturer.isHomebase ? '' : 'bg-purple-50/30'
              ]"
            >
              <td class="py-3 px-2 text-center">
                <input 
                  type="checkbox" 
                  :checked="isSelected(lecturer)"
                  :disabled="lecturer.isHomebase && !lecturer.tugasBelajar"
                  :aria-label="`Hitung ${lecturer.name} sebagai DTPS`"
                  @change="toggleLecturer(lecturer)"
                  :class="[
                    'w-5 h-5 rounded border-2 transition-all cursor-pointer',
                    lecturer.isHomebase 
                      ? 'text-indigo-600 border-indigo-300 cursor-not-allowed' 
                      : 'text-purple-600 border-purple-300 hover:border-purple-500'
                  ]"
                />
              </td>
              <td class="py-3 px-4">
                <router-link v-if="lecturer.sintaLecturer?.sintaId" :to="{ name: 'DosenProfil', params: { sintaId: String(lecturer.sintaLecturer.sintaId) } }" class="font-medium text-slate-800 hover:text-blue-700 hover:underline">{{ lecturer.name }}</router-link>
                <div v-else class="font-medium text-slate-800">{{ lecturer.name }}</div>
                <span v-if="lecturer.tugasBelajar" class="mt-1 inline-block rounded-md bg-amber-50 px-1.5 py-0.5 text-[11px] font-semibold text-amber-800" :title="lecturer.statusNote || 'Status dari PDDikti'">Tugas belajar{{ lecturer.statusManual ? ' (manual)' : '' }}</span>
              </td>
              <td class="py-3 px-4 text-center">
                <span :class="[
                  'px-2 py-1 rounded-full text-xs font-bold',
                  lecturer.isHomebase 
                    ? 'bg-indigo-100 text-indigo-700' 
                    : 'bg-purple-100 text-purple-700'
                ]">
                  {{ lecturer.homebase }}
                </span>
              </td>
              <td class="py-3 px-3 text-center">
                <div class="flex flex-col items-center gap-0.5">
                  <span v-if="lecturer.pendidikan" class="rounded px-1.5 py-0.5 text-[11px] font-bold" :class="/s3|doktor/i.test(lecturer.pendidikan) ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'">{{ lecturer.pendidikan }}</span>
                  <span v-if="lecturer.jabfung" class="text-[11px] text-slate-500">{{ lecturer.jabfung }}</span>
                  <span v-if="!lecturer.pendidikan && !lecturer.jabfung" class="text-slate-300">-</span>
                </div>
              </td>
              <td class="py-3 px-2 text-center">
                <span v-if="lecturer.researchCount > 0" class="font-semibold tabular-nums text-slate-800">{{ lecturer.researchCount }}</span>
                <span v-else class="text-slate-300">-</span>
              </td>
              <td class="py-3 px-2 text-center">
                <span v-if="lecturer.serviceCount > 0" class="font-semibold tabular-nums text-slate-800">{{ lecturer.serviceCount }}</span>
                <span v-else class="text-slate-300">-</span>
              </td>
              <td class="py-3 px-4 text-right">
                <span class="text-sm font-semibold tabular-nums text-slate-800">{{ formatCurrencyShort(lecturer.totalFunding) }}</span>
              </td>
              <td class="py-3 px-4 text-center">
                <span :class="[
                  'px-2 py-1 rounded-lg text-xs font-bold',
                  lecturer.isHomebase 
                    ? 'bg-indigo-100 text-indigo-700' 
                    : isSelected(lecturer) 
                      ? 'bg-green-100 text-green-700' 
                      : 'bg-slate-100 text-slate-500'
                ]">
                  {{ lecturer.isHomebase ? 'DTPS' : isSelected(lecturer) ? 'Ditambahkan' : 'Lintas Prodi' }}
                </span>
              </td>
            </tr>
          </tbody>
          <tfoot class="sticky bottom-0 bg-slate-100">
            <tr class="font-bold">
              <td class="py-3 px-2"></td>
              <td class="py-3 px-4 text-slate-800">
                TOTAL DTPS ({{ currentDtpsCount }} dosen)
                <span class="block text-xs font-normal text-slate-500">Judul unik; judul yang dikerjakan beberapa dosen dihitung sekali</span>
              </td>
              <td class="py-3 px-4"></td>
              <td class="py-3 px-3"></td>
              <td class="py-3 px-2 text-center">
                <span class="font-semibold tabular-nums text-slate-800">{{ filteredResearchCount }}</span>
              </td>
              <td class="py-3 px-2 text-center">
                <span class="font-semibold tabular-nums text-slate-800">{{ filteredServiceCount }}</span>
              </td>
              <td class="py-3 px-4 text-right">
                <span class="text-sm font-semibold tabular-nums text-slate-800">{{ formatCurrencyShort(totalSelectedFunding) }}</span>
              </td>
              <td class="py-3 px-4"></td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>

    <!-- 4. CARA PERHITUNGAN (ringkas, bisa dibuka) -->
    <details class="card group">
      <summary class="flex cursor-pointer list-none items-center justify-between gap-3">
        <span class="text-sm font-bold text-slate-800">Cara perhitungan indikator (LKPS BAN-PT)</span>
        <svg class="h-4 w-4 text-slate-400 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" /></svg>
      </summary>
      <dl class="mt-4 grid grid-cols-1 gap-3 text-xs md:grid-cols-2">
        <div class="rounded-lg bg-slate-50 p-3"><dt class="font-bold text-slate-700">Rasio Penelitian</dt><dd class="mt-1 tabular-nums text-slate-700">Jumlah judul penelitian ÷ jumlah DTPS</dd></div>
        <div class="rounded-lg bg-slate-50 p-3"><dt class="font-bold text-slate-700">Rasio Pengabdian</dt><dd class="mt-1 tabular-nums text-slate-700">Jumlah kegiatan PkM ÷ jumlah DTPS</dd></div>
        <div class="rounded-lg bg-slate-50 p-3"><dt class="font-bold text-slate-700">Dana per DTPS</dt><dd class="mt-1 tabular-nums text-slate-700">Total dana penelitian + PkM ÷ jumlah DTPS</dd></div>
        <div class="rounded-lg bg-slate-50 p-3"><dt class="font-bold text-slate-700">Total Aktivitas / DTPS</dt><dd class="mt-1 tabular-nums text-slate-700">(Penelitian + PkM) ÷ DTPS = <strong class="text-slate-800">{{ ratioTotalPerDtps }}</strong></dd></div>
      </dl>
      <p class="mt-3 text-xs text-slate-500">Data SINTA, periode {{ periode.short }}.</p>
    </details>
  </div>
</template>

<script>
import { prodiRegistry, prodiList as prodiListData } from '../data/prodi/index.js'
import KpiCard from './ui/KpiCard.vue'
import { useFilters, TS } from '../composables/useFilters.js'
import { normName } from '../data/lecturers.js'
import { buildLkpsSheets } from '../utils/lkps.js'
import { downloadWorkbook, standardInfo, safeFilename } from '../utils/exportExcel.js'
import ExportButton from './ui/ExportButton.vue'
import FadeContent from './vue-bits/FadeContent.vue'

export default {
  name: 'DTPSAkreditasi',
  components: { KpiCard, FadeContent, ExportButton },
  data() {
    return {
      additionalDtps: [], // nama dosen lintas prodi yang ditambahkan
      excludedDtps: []    // dosen homebase tugas belajar yang dilepas dari hitungan
    }
  },
  setup() {
    const { selectedProdi: prodiObj, scopeLabel, singleProdi, periode, inPeriod } = useFilters()
    const target = singleProdi(p => !!prodiRegistry[p.slug]?.config)
    return { prodiObj, scopeLabel, target, periode, inPeriod }
  },
  computed: {
    selectedProdi() {
      return this.target?.name || null
    },
    // Selisih daftar DTPS SITRIA vs daftar homebase PDDikti (bila sudah direkam)
    homebaseDiff() {
      const slug = this.target?.slug
      const hb = slug && prodiRegistry[slug]?.pddiktiHomebase
      if (!hb) return null
      const norm = normName
      const pd = new Set(hb.lecturers.map(l => norm(l.name)))
      const pdName = new Set(hb.lecturers.map(l => norm(l.pddiktiName)))
      const sitria = (prodiRegistry[slug]?.config?.lecturers || [])
      const notInPddikti = sitria.filter(l => !l.keepWithoutHomebase && !pd.has(norm(l.name)) && !pdName.has(norm(l.name))).map(l => l.name)
      const sitriaSet = new Set(sitria.map(l => norm(l.name)))
      const notInSitria = hb.lecturers.filter(l => !sitriaSet.has(norm(l.name)) && !/tidak tetap/i.test(l.ikatanKerja || '')).map(l => l.name)
      if (!notInPddikti.length && !notInSitria.length) return null
      return { semester: hb.metadata?.semester, notInPddikti, notInSitria }
    },
    // LKPS selalu 3 kolom: TS-2, TS-1, TS. TS = akhir periode terpilih.
    lkpsTs() {
      return this.periode.to || TS
    },
    lecturers() {
      const allLecturers = []
      prodiListData.filter(p => p.hasData).forEach(p => {
        const data = prodiRegistry[p.slug]
        if (data?.sintaData?.lecturers) allLecturers.push(...data.sintaData.lecturers)
      })
      return allLecturers
    },

    prodiList() {
      return prodiListData.filter(p => p.hasData).map(p => p.name).sort()
    },

    availableYears() {
      const years = new Set()
      this.lecturers.forEach(lecturer => {
        if (lecturer.research) {
          lecturer.research.forEach(r => {
            if (r.year && r.year !== 'Unknown') years.add(r.year)
          })
        }
        if (lecturer.services) {
          lecturer.services.forEach(s => {
            if (s.year && s.year !== 'Unknown') years.add(s.year)
          })
        }
      })
      return Array.from(years).sort((a, b) => b.localeCompare(a))
    },

    // Daftar nama dosen per prodi
    lecturersByProdi() {
      const result = {}
      prodiListData.filter(p => p.hasData).forEach(p => {
        const data = prodiRegistry[p.slug]
        if (data?.config) {
          result[p.name] = data.config.lecturers || []
        }
      })
      return result
    },

    // Semua dosen dengan data penelitian/pengabdian
    allLecturersWithData() {
      const result = []
      const homebaseLecturers = this.lecturersByProdi[this.selectedProdi] || []
      const homebaseNames = new Set(homebaseLecturers.map(l => this.normalizeName(l.name)))

      // Ambil semua nama dosen dari semua prodi
      const allProdiLecturers = []
      for (const [prodiName, lecturers] of Object.entries(this.lecturersByProdi)) {
        lecturers.forEach(l => {
          allProdiLecturers.push({
            ...l,
            ...this.statusOf(l, prodiName),
            homebase: prodiName,
            isHomebase: prodiName === this.selectedProdi
          })
        })
      }

      // Hitung data penelitian dan pengabdian per dosen
      allProdiLecturers.forEach(lecturer => {
        // Cocokkan lewat SINTA ID (pasti), baru nama lengkap ternormalisasi sebagai cadangan.
        // Dulu memakai kata pertama nama, sehingga mis. "Dwi Nur Amalia" mendapat data "Dwi Arief".
        const normalizedName = this.normalizeName(lecturer.name)
        const sintaLecturer =
          (lecturer.sintaId && this.lecturers.find(l => String(l.sintaId) === String(lecturer.sintaId))) ||
          this.lecturers.find(l => this.normalizeName(l.name) === normalizedName)

        let researchCount = 0
        let serviceCount = 0
        let totalFunding = 0
        let items = []  // kunci judul unik untuk total DTPS

        if (sintaLecturer) {
          // Filter by year range
          if (sintaLecturer.research) {
            const filteredResearch = sintaLecturer.research.filter(r => 
              this.isInYearRange(r.year)
            )
            researchCount = filteredResearch.length
            totalFunding += filteredResearch.reduce((sum, r) => sum + (r.fundingAmount || 0), 0)
            items.push(...filteredResearch.map(r => ({ key: `r|${r.title}|${r.year || ''}`, type: 'r', funding: r.fundingAmount || 0 })))
          }
          if (sintaLecturer.services) {
            const filteredServices = sintaLecturer.services.filter(s => 
              this.isInYearRange(s.year)
            )
            serviceCount = filteredServices.length
            totalFunding += filteredServices.reduce((sum, s) => sum + (s.fundingAmount || 0), 0)
            items.push(...filteredServices.map(s => ({ key: `s|${s.title}|${s.year || ''}`, type: 's', funding: s.fundingAmount || 0 })))
          }
        }

        result.push({
          name: lecturer.name,
          fullName: lecturer.fullName || lecturer.name,
          tugasBelajar: lecturer.tugasBelajar,
          statusManual: lecturer.statusManual,
          statusNote: lecturer.statusNote,
          pendidikan: lecturer.pendidikan,
          jabfung: lecturer.jabfung,
          sintaLecturer: sintaLecturer || null,
          homebase: lecturer.homebase,
          isHomebase: lecturer.isHomebase,
          researchCount,
          items,
          serviceCount,
          totalFunding
        })
      })

      // Sort: homebase first, then by name
      return result.sort((a, b) => {
        if (a.isHomebase !== b.isHomebase) return a.isHomebase ? -1 : 1
        return a.name.localeCompare(b.name)
      })
    },

    // Dosen yang terpilih sebagai DTPS (homebase + additional)
    selectedDtps() {
      return this.allLecturersWithData.filter(l => 
        (l.isHomebase && !this.excludedDtps.includes(l.name)) || this.additionalDtps.includes(l.name)
      )
    },

    currentDtpsCount() {
      return this.selectedDtps.length
    },

    hasCustomSelection() {
      return this.additionalDtps.length > 0 || this.excludedDtps.length > 0
    },

    dtpsQualification() {
      const list = this.selectedDtps
      const withPend = list.filter(l => !!l.pendidikan).length
      const s3 = list.filter(l => /s3|doktor/i.test(l.pendidikan || '')).length
      const withJabfung = list.filter(l => !!l.jabfung).length
      const lkgb = list.filter(l => /lektor kepala|guru besar|profesor/i.test(l.jabfung || '')).length
      return {
        withPend,
        s3,
        s3Pct: list.length ? Math.round((s3 / list.length) * 100) : 0,
        withJabfung,
        lkgb,
      }
    },

    // Judul unik yang melibatkan minimal satu DTPS terpilih (judul kolaborasi dihitung sekali)
    selectedUniqueItems() {
      const map = new Map()
      this.selectedDtps.forEach(l => (l.items || []).forEach(it => map.set(it.key, it)))
      return [...map.values()]
    },

    filteredResearchCount() {
      return this.selectedUniqueItems.filter(it => it.type === 'r').length
    },

    filteredServiceCount() {
      return this.selectedUniqueItems.filter(it => it.type === 's').length
    },

    totalSelectedFunding() {
      return this.selectedUniqueItems.reduce((sum, it) => sum + it.funding, 0)
    },

    ratioResearchPerDtps() {
      if (this.currentDtpsCount === 0) return '0.00'
      return (this.filteredResearchCount / this.currentDtpsCount).toFixed(2)
    },

    ratioServicePerDtps() {
      if (this.currentDtpsCount === 0) return '0.00'
      return (this.filteredServiceCount / this.currentDtpsCount).toFixed(2)
    },

    ratioTotalPerDtps() {
      if (this.currentDtpsCount === 0) return '0.00'
      return ((this.filteredResearchCount + this.filteredServiceCount) / this.currentDtpsCount).toFixed(2)
    },

    avgFundingPerDtps() {
      if (this.currentDtpsCount === 0) return 0
      return this.totalSelectedFunding / this.currentDtpsCount
    }
  },
  methods: {
    async exportLkps() {
      const sheets = buildLkpsSheets({
        dtps: this.selectedDtps,
        prodiName: this.selectedProdi,
        ts: this.lkpsTs,
        info: standardInfo({ scope: `${this.selectedProdi} (${this.selectedDtps.length} DTPS)`, periode: `TS-2 s.d. TS (${this.lkpsTs - 2}–${this.lkpsTs})` }),
      })
      await downloadWorkbook(safeFilename(`LKPS_${this.selectedProdi}_TS${this.lkpsTs}`), sheets)
    },
    normalizeName(name) {
      if (!name) return ''
      return name
        .toLowerCase()
        .replace(/,\s*(s\.kom|m\.kom|s\.t|m\.t|s\.si|m\.si|s\.e|m\.m|m\.acc|ak|mba|m\.sc|cpec|chcm|cdms|csca|ir\.|dr\.|prof\.|drs\.|drh\.)\.?/gi, '')
        .replace(/\s+/g, ' ')
        .trim()
    },

    isInYearRange(year) {
      if (!year || year === 'Unknown') return false
      return this.inPeriod(year)
    },

    isSelected(lecturer) {
      if (lecturer.isHomebase) return !this.excludedDtps.includes(lecturer.name)
      return this.additionalDtps.includes(lecturer.name)
    },
    // Status aktif + kualifikasi (pendidikan & jabatan fungsional dari PDDikti)
    statusOf(l, prodiName) {
      const slug = prodiListData.find(p => p.name === prodiName)?.slug
      const hb = (slug && prodiRegistry[slug]?.pddiktiHomebase?.lecturers) || []
      const row = hb.find(x => normName(x.name) === normName(l.name))
      const pdList = (slug && prodiRegistry[slug]?.pddiktiData?.lecturers) || []
      const pd = (l.pddiktiId && pdList.find(x => String(x.pddiktiId) === String(l.pddiktiId)))
        || pdList.find(x => normName(x.name) === normName(l.name))
      const status = l.statusOverride || row?.statusAktif || pd?.profile?.status_aktivitas || ''
      const pendidikan = pd?.profile?.pendidikan_tertinggi || row?.pendidikan || ''
      const jabfung = pd?.profile?.jabatan_akademik || ''
      return {
        tugasBelajar: /tugas belajar/i.test(status),
        statusManual: !!l.statusOverride,
        statusNote: l.statusNote || '',
        pendidikan,
        jabfung,
      }
    },

    storageKey(prodi) {
      return `sitria-dtps-sim-v1:${prodi || ''}`
    },
    loadSimulation() {
      if (!this.selectedProdi) return
      try {
        const saved = JSON.parse(localStorage.getItem(this.storageKey(this.selectedProdi)) || 'null')
        this.additionalDtps = Array.isArray(saved?.additional) ? saved.additional : []
        this.excludedDtps = Array.isArray(saved?.excluded) ? saved.excluded : []
      } catch {
        this.additionalDtps = []
        this.excludedDtps = []
      }
    },
    saveSimulation() {
      if (!this.selectedProdi) return
      try {
        if (!this.additionalDtps.length && !this.excludedDtps.length) {
          localStorage.removeItem(this.storageKey(this.selectedProdi))
        } else {
          localStorage.setItem(this.storageKey(this.selectedProdi), JSON.stringify({
            additional: this.additionalDtps,
            excluded: this.excludedDtps,
          }))
        }
      } catch { /* ignore storage quota */ }
    },
    resetSimulation() {
      this.additionalDtps = []
      this.excludedDtps = []
      this.saveSimulation()
    },

    toggleLecturer(lecturer) {
      if (lecturer.isHomebase) {
        // homebase hanya bisa dilepas bila tugas belajar (simulasi aturan instrumen)
        if (!lecturer.tugasBelajar) return
        const i = this.excludedDtps.indexOf(lecturer.name)
        i >= 0 ? this.excludedDtps.splice(i, 1) : this.excludedDtps.push(lecturer.name)
        this.saveSimulation()
        return
      }

      const idx = this.additionalDtps.indexOf(lecturer.name)
      if (idx >= 0) {
        this.additionalDtps.splice(idx, 1)
      } else {
        this.additionalDtps.push(lecturer.name)
      }
      this.saveSimulation()
    },

    formatCurrency(amount) {
      if (!amount) return 'Rp 0'
      return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
      }).format(amount)
    },

    formatCurrencyShort(amount) {
      if (!amount) return 'Rp 0'
      if (amount >= 1000000000) {
        return `Rp ${(amount / 1000000000).toFixed(1)}M`
      } else if (amount >= 1000000) {
        return `Rp ${(amount / 1000000).toFixed(1)}jt`
      } else if (amount >= 1000) {
        return `Rp ${(amount / 1000).toFixed(0)}rb`
      }
      return this.formatCurrency(amount)
    }
  },
  mounted() {
    this.loadSimulation()
  },
  watch: {
    selectedProdi() {
      this.loadSimulation()
    }
  }
}
</script>
