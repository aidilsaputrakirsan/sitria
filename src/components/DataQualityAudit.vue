<template>
  <div class="space-y-6">
    <!-- KPI Ringkasan -->
    <div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <KpiCard
        label="Karya belum di SINTA"
        :value="summary.onlyOaWorks"
        accent="#d97706"
        :hint="`${summary.onlyOaLecturers} dosen · OpenAlex (${periode.short})`"
      />
      <KpiCard
        label="Kegiatan tanpa dana"
        :value="summary.noFundItems"
        accent="#e11d48"
        :hint="`${summary.noFundLecturers} dosen sebagai ketua · ${periode.short}`"
      />
      <KpiCard
        label="Selisih homebase"
        :value="summary.homebaseIssues"
        accent="#7c3aed"
        hint="PDDikti vs daftar dosen SITRIA"
      />
      <KpiCard
        label="Tanpa aktivitas SINTA"
        :value="summary.inactiveLecturers"
        accent="#475569"
        :hint="`0 penelitian, PkM, & publikasi · ${periode.short}`"
      />
    </div>

    <!-- Filter & Aksi -->
    <section class="card space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-base font-bold text-slate-900">Daftar Tindak Lanjut Kualitas Data</h2>
          <p class="text-xs text-slate-500">
            {{ scopeLabel }} · {{ periode.short }} · {{ rows.length }} dari {{ totalLecturers }} dosen memiliki catatan
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <router-link
            :to="{ name: 'Asisten', query: { ...$route.query, q: `Berdasarkan data ${scopeLabel} (${periode.short}), buat prioritas tindak lanjut perbaikan data SINTA/PDDikti (karya belum di SINTA, hibah tanpa nominal dana, dan dosen tanpa aktivitas) untuk rapat prodi.` } }"
            class="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-violet-200 hover:text-violet-700"
          >
            <Icon name="brain" class="h-4 w-4" /> Tanya TRIA
          </router-link>
          <ExportButton primary :label="`Unduh laporan audit (${filtered.length} dosen)`" :action="exportAudit" />
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <div class="relative min-w-[220px] flex-1">
          <Icon name="search" class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            v-model="q"
            type="search"
            placeholder="Cari nama dosen atau prodi…"
            aria-label="Cari dosen di audit kualitas data"
            class="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-800 placeholder-slate-400 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>
        <div class="flex flex-wrap gap-1.5" role="group" aria-label="Saring jenis catatan">
          <button
            v-for="c in chips"
            :key="c.key"
            type="button"
            class="rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors"
            :class="filter === c.key ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900'"
            :aria-pressed="filter === c.key"
            @click="filter = c.key"
          >
            {{ c.label }} <span class="tabular-nums opacity-80">{{ c.count }}</span>
          </button>
        </div>
      </div>

      <div v-if="filtered.length" class="overflow-x-auto rounded-xl border border-slate-100">
        <table class="w-full text-sm">
          <thead>
            <tr class="border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold text-slate-600">
              <th class="px-4 py-3">Dosen</th>
              <th class="px-3 py-3 text-center">Belum di SINTA</th>
              <th class="px-3 py-3 text-center">Tanpa Dana</th>
              <th class="px-3 py-3 text-center">Tanpa Tahun</th>
              <th class="px-4 py-3">Catatan Utama</th>
              <th class="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="r in filtered" :key="r.sintaId" class="hover:bg-slate-50/70">
              <td class="px-4 py-3">
                <router-link :to="{ name: 'DosenProfil', params: { sintaId: r.sintaId } }" class="font-semibold text-slate-800 hover:text-blue-700 hover:underline">
                  {{ r.name }}
                </router-link>
                <p class="text-xs text-slate-500">{{ r.prodiName }}</p>
              </td>
              <td class="px-3 py-3 text-center tabular-nums">
                <span v-if="r.onlyOa" class="inline-flex min-w-[2rem] justify-center rounded-md bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-800">{{ r.onlyOa }}</span>
                <span v-else class="text-slate-300">–</span>
              </td>
              <td class="px-3 py-3 text-center tabular-nums">
                <span v-if="r.noFund" class="inline-flex min-w-[2rem] justify-center rounded-md bg-rose-50 px-2 py-0.5 text-xs font-bold text-rose-700">{{ r.noFund }}</span>
                <span v-else class="text-slate-300">–</span>
              </td>
              <td class="px-3 py-3 text-center tabular-nums">
                <span v-if="r.noYear" class="inline-flex min-w-[2rem] justify-center rounded-md bg-orange-50 px-2 py-0.5 text-xs font-bold text-orange-700">{{ r.noYear }}</span>
                <span v-else class="text-slate-300">–</span>
              </td>
              <td class="px-4 py-3">
                <div class="flex flex-wrap gap-1.5">
                  <span v-if="r.homebaseIssue" class="rounded-md bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-800">{{ r.homebaseIssue }}</span>
                  <span v-if="r.inactive" class="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">Tanpa aktivitas {{ periode.short }}</span>
                  <span v-if="r.onlyOa" class="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">{{ r.onlyOa }} karya OpenAlex belum di SINTA</span>
                  <span v-if="r.noFund" class="rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">{{ r.noFund }} hibah ketua tanpa nominal dana</span>
                  <span v-if="r.noYear" class="rounded-md bg-orange-50 px-2 py-0.5 text-[11px] font-semibold text-orange-700">{{ r.noYear }} kegiatan tanpa tahun</span>
                </div>
              </td>
              <td class="px-4 py-3 text-right">
                <router-link :to="{ name: 'DosenProfil', params: { sintaId: r.sintaId } }" class="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline">
                  Cek profil <Icon name="arrow-right" class="h-3.5 w-3.5" />
                </router-link>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-else class="rounded-2xl border border-dashed border-emerald-200 bg-emerald-50/40 p-8 text-center">
        <p class="font-semibold text-emerald-800">Tidak ada catatan kualitas data untuk filter ini.</p>
        <p class="mt-1 text-xs text-slate-600">Semua dosen pada cakupan dan kategori ini tampak sudah rapi.</p>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { allLecturers, normName } from '../data/lecturers.js'
import { prodiRegistry } from '../data/prodi/index.js'
import { useFilters } from '../composables/useFilters.js'
import { downloadWorkbook, standardInfo, safeFilename } from '../utils/exportExcel.js'
import KpiCard from './ui/KpiCard.vue'
import Icon from './ui/Icon.vue'
import ExportButton from './ui/ExportButton.vue'

const { prodiNames, scopeLabel, periode, inPeriod } = useFilters()
const q = ref('')
const filter = ref('all')

const audited = computed(() => {
  const list = allLecturers().filter(l => prodiNames.value.has(l.prodi.name))
  return list.map(l => {
    const sv = l.sinta || {}
    const me = normName(l.name)
    const isLeader = it => normName(it.leader) === me

    const allActs = [...(sv.research || []), ...(sv.services || [])]
    const periodRes = (sv.research || []).filter(r => inPeriod(r.year))
    const periodSvc = (sv.services || []).filter(r => inPeriod(r.year))
    const periodPubs = (sv.documents?.scopus?.scopusList || []).filter(x => inPeriod(x.year)).length
      + (sv.documents?.sinta?.sintaList || []).filter(x => inPeriod(x.year)).length

    const noYear = allActs.filter(r => !parseInt(r.year)).length
    const noFund = [...periodRes, ...periodSvc].filter(r => isLeader(r) && !r.fundingAmount).length
    const inactive = periodRes.length === 0 && periodSvc.length === 0 && periodPubs === 0

    // OpenAlex only works
    const pubData = prodiRegistry[l.prodi.slug]?.publications
    const onlyOaWorks = (pubData?.works || []).filter(
      w => w.onlyOpenAlex && (w.authors || []).includes(l.sintaId) && inPeriod(w.year)
    )
    const onlyOa = onlyOaWorks.length

    // Homebase mismatch
    let homebaseIssue = ''
    const hbKnown = !!prodiRegistry[l.prodi.slug]?.pddiktiHomebase
    if (l.homebase && l.homebase.prodi.slug !== l.prodi.slug) {
      homebaseIssue = `Homebase PDDikti: ${l.homebase.prodi.name}`
    } else if (!l.homebase && hbKnown && !l.config?.keepWithoutHomebase) {
      homebaseIssue = 'Tidak ada di homebase PDDikti'
    }

    const issueCount = (onlyOa > 0 ? 1 : 0) + (noFund > 0 ? 1 : 0) + (noYear > 0 ? 1 : 0) + (homebaseIssue ? 1 : 0) + (inactive ? 1 : 0)
    return {
      sintaId: l.sintaId,
      name: l.name,
      prodiName: l.prodi.name,
      onlyOa,
      onlyOaTitles: onlyOaWorks.slice(0, 3).map(w => `${w.year || '-'} — ${w.title}`).join('; '),
      noFund,
      noYear,
      homebaseIssue,
      inactive,
      issueCount,
    }
  })
})

const totalLecturers = computed(() => audited.value.length)
const rows = computed(() => audited.value.filter(r => r.issueCount > 0).sort((a, b) => b.issueCount - a.issueCount || b.onlyOa - a.onlyOa || a.name.localeCompare(b.name)))

const summary = computed(() => {
  const list = audited.value
  return {
    onlyOaWorks: list.reduce((n, r) => n + r.onlyOa, 0),
    onlyOaLecturers: list.filter(r => r.onlyOa > 0).length,
    noFundItems: list.reduce((n, r) => n + r.noFund, 0),
    noFundLecturers: list.filter(r => r.noFund > 0).length,
    homebaseIssues: list.filter(r => !!r.homebaseIssue).length,
    inactiveLecturers: list.filter(r => r.inactive).length,
  }
})

const chips = computed(() => [
  { key: 'all', label: 'Semua catatan', count: rows.value.length },
  { key: 'onlyOa', label: 'Belum di SINTA', count: rows.value.filter(r => r.onlyOa > 0).length },
  { key: 'noFund', label: 'Tanpa dana', count: rows.value.filter(r => r.noFund > 0).length },
  { key: 'homebase', label: 'Selisih homebase', count: rows.value.filter(r => !!r.homebaseIssue).length },
  { key: 'inactive', label: 'Tanpa aktivitas', count: rows.value.filter(r => r.inactive).length },
])

const filtered = computed(() => {
  const term = q.value.trim().toLowerCase()
  return rows.value.filter(r => {
    if (filter.value === 'onlyOa' && !r.onlyOa) return false
    if (filter.value === 'noFund' && !r.noFund) return false
    if (filter.value === 'homebase' && !r.homebaseIssue) return false
    if (filter.value === 'inactive' && !r.inactive) return false
    if (term && !r.name.toLowerCase().includes(term) && !r.prodiName.toLowerCase().includes(term)) return false
    return true
  })
})

async function exportAudit() {
  const info = standardInfo({ scope: scopeLabel.value, periode: periode.value.label })
  await downloadWorkbook(safeFilename(`Audit_Kualitas_Data_${scopeLabel.value}_${periode.value.short}`), [
    {
      name: 'Rekap Audit',
      title: `Audit Kualitas Data Dosen — ${scopeLabel.value}`,
      info,
      columns: [
        { header: 'No', key: 'no', width: 5 },
        { header: 'Nama Dosen', key: 'name', width: 28 },
        { header: 'Prodi', key: 'prodiName', width: 24 },
        { header: 'SINTA ID', key: 'sintaId', width: 12 },
        { header: 'Karya Belum di SINTA', key: 'onlyOa', width: 18, type: 'number' },
        { header: 'Hibah Tanpa Dana', key: 'noFund', width: 16, type: 'number' },
        { header: 'Kegiatan Tanpa Tahun', key: 'noYear', width: 18, type: 'number' },
        { header: 'Selisih Homebase', key: 'homebaseIssue', width: 28 },
        { header: 'Tanpa Aktivitas', key: 'inactiveText', width: 16 },
        { header: 'Contoh Karya Belum di SINTA', key: 'onlyOaTitles', width: 55 },
      ],
      rows: filtered.value.map((r, i) => ({
        no: i + 1,
        ...r,
        inactiveText: r.inactive ? 'Ya' : 'Tidak',
      })),
    },
  ])
}
</script>
