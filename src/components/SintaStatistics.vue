<template>
  <div class="space-y-6">
    <!-- KPI utama: fokus Penelitian & Publikasi -->
    <FadeContent :stagger="0.07" :duration="0.6" class-name="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <KpiCard label="Penelitian" :value="stats.totalResearch" accent="#2563eb" hint="Judul unik tercatat di SINTA" />
      <KpiCard label="Artikel Terindeks" :value="stats.totalScopus + stats.totalSinta" accent="#4f46e5">
        <template #hint>
          <span class="font-semibold text-indigo-600">{{ stats.totalScopus }} Scopus</span> ·
          <span class="font-semibold text-sky-600">{{ stats.totalSinta }} SINTA</span>
        </template>
      </KpiCard>
      <KpiCard label="Sitasi" :value="stats.totalCitations" accent="#e11d48" hint="Kumulatif, Google Scholar via SINTA" />
      <KpiCard label="HKI &amp; Buku" :value="stats.totalIpr + stats.totalBooks" accent="#d97706">
        <template #hint>
          <span class="font-semibold text-amber-700">{{ stats.totalIpr }} HKI</span> ·
          <span class="font-semibold text-teal-700">{{ stats.totalBooks }} Buku</span> (kumulatif)
        </template>
      </KpiCard>
    </FadeContent>

    <!-- Sumber pelengkap: satu baris ringkas -->
    <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
      <div v-for="m in secondaryStats" :key="m.label" class="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3">
        <span class="text-xs font-semibold text-slate-500">{{ m.label }}</span>
        <span class="text-lg font-black tabular-nums text-slate-800">{{ m.value }}</span>
      </div>
    </div>

    <!-- Charts Row 1 -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- Publikasi Breakdown -->
      <div class="card hover:shadow-lg transition-shadow">
        <div class="mb-4">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2">
              <h3 class="text-lg font-bold text-slate-800">Kategori Publikasi</h3>
            </div>
            <div class="flex gap-2 text-xs">
              <span class="px-2 py-0.5 bg-indigo-100 text-indigo-700 rounded">Scopus</span>
              <span class="px-2 py-0.5 bg-sky-100 text-sky-700 rounded">SINTA</span>
            </div>
          </div>
          <p class="text-xs text-slate-500 mt-1">Data kumulatif keseluruhan karir dosen</p>
        </div>
        <div class="h-64">
          <Bar v-if="hasPublicationData" :data="publicationChartData" :options="publicationChartOptions" />
          <div v-else class="h-full flex items-center justify-center text-slate-500 text-sm">Data publikasi tidak tersedia</div>
        </div>
      </div>

      <!-- Top Dosen by Sitasi -->
      <div class="card hover:shadow-lg transition-shadow">
        <div class="mb-4">
          <div class="flex items-center gap-2">
            <h3 class="text-lg font-bold text-slate-800">Top Dosen - Sitasi</h3>
          </div>
          <p class="text-xs text-slate-500 mt-1">Sitasi kumulatif dari Google Scholar (lebih komprehensif)</p>
        </div>
        <div class="h-64">
          <Bar :data="citationChartData" :options="horizontalBarOptions" />
        </div>
      </div>
    </div>

    <!-- Charts Row 2 -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- Distribusi IPR -->
      <div class="card hover:shadow-lg transition-shadow">
        <div class="mb-4">
          <div class="flex items-center gap-2">
            <h3 class="text-lg font-bold text-slate-800">Proporsi IPR/HKI</h3>
          </div>
          <p class="text-xs text-slate-500 mt-1">Hak Kekayaan Intelektual terdaftar</p>
        </div>
        <div class="h-64 flex items-center justify-center">
          <div v-if="stats.totalIpr > 0" class="w-full h-full">
            <Doughnut :data="iprChartData" :options="doughnutOptions" />
          </div>
          <div v-else class="flex flex-col items-center justify-center text-slate-400 space-y-2">
            <IconTile name="document" color="#94a3b8" size="lg" />
            <p class="text-sm font-medium">Belum ada data IPR terverifikasi</p>
          </div>
        </div>
      </div>

      <!-- Produktivitas Dosen -->
      <div class="card hover:shadow-lg transition-shadow">
        <div class="mb-4">
          <div class="flex items-center gap-2">
            <h3 class="text-lg font-bold text-slate-800">Produktivitas Tridarma</h3>
          </div>
          <p class="text-xs text-slate-500 mt-1">Top 10 dosen | Publikasi = Scopus + SINTA Garuda</p>
        </div>
        <div class="h-64">
          <Bar :data="productivityChartData" :options="stackedBarOptions" />
        </div>
      </div>
    </div>

    <!-- Tabel Detail -->
    <div class="card">
      <div class="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div class="flex flex-col">
          <div class="flex flex-wrap items-center gap-2.5">
            <h3 class="text-lg font-bold text-slate-800">Performa Riset &amp; Publikasi per Dosen</h3>
            <span class="text-xs px-2 py-0.5 rounded-full font-medium" :class="isAllTime ? 'bg-slate-100 text-slate-600' : 'bg-green-100 text-green-700'">
              {{ periode.short }}
            </span>
          </div>
          <p class="text-xs text-slate-500 mt-1">
            {{ isAllTime ? 'Data kumulatif keseluruhan karier' : `Periode ${periode.short} berlaku untuk Penelitian, Scopus, & SINTA` }} · Sitasi, H-Index, HKI, &amp; Buku bersifat kumulatif.
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <div class="inline-flex rounded-xl bg-slate-100 p-0.5 text-xs font-semibold" role="group" aria-label="Tingkat rincian kolom">
            <button
              type="button"
              class="rounded-lg px-2.5 py-1.5 transition-colors"
              :class="!detailCols ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'"
              :aria-pressed="!detailCols"
              @click="detailCols = false"
            >Ringkas</button>
            <button
              type="button"
              class="rounded-lg px-2.5 py-1.5 transition-colors"
              :class="detailCols ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'"
              :aria-pressed="detailCols"
              @click="detailCols = true"
            >Rincian Q1–S6</button>
          </div>
          <ExportButton label="Unduh Excel" :action="exportDetail" />
        </div>
      </div>

      <div class="overflow-x-auto rounded-xl border border-slate-100">
        <!-- ui-lint-allow-table: matriks dengan kolom sticky sendiri -->
        <table class="w-full">
          <thead>
            <tr class="bg-slate-50 border-b border-slate-200">
              <th class="sticky left-0 z-10 bg-slate-50 text-left py-4 px-4 font-bold text-slate-600 uppercase tracking-wider text-xs shadow-[2px_0_4px_-2px_rgba(15,23,42,0.08)]" :rowspan="detailCols ? 2 : 1">
                <button @click="sortBy('name')" class="flex items-center gap-1 hover:text-slate-900 transition-colors">
                  Nama Dosen
                  <SortIcon :active="sortColumn === 'name'" :direction="sortDirection" />
                </button>
              </th>
              <th class="text-center py-3 px-2 font-bold text-blue-600 uppercase tracking-wider text-xs" :rowspan="detailCols ? 2 : 1">
                <button @click="sortBy('research')" class="flex items-center gap-1 justify-center w-full">
                  Penelitian
                  <SortIcon :active="sortColumn === 'research'" :direction="sortDirection" />
                </button>
              </th>
              <template v-if="!detailCols">
                <th class="text-center py-3 px-3 font-bold text-indigo-600 uppercase tracking-wider text-xs border-l border-slate-200">
                  <button @click="sortBy('scopus')" class="flex items-center gap-1 justify-center w-full">
                    Scopus
                    <SortIcon :active="sortColumn === 'scopus'" :direction="sortDirection" />
                  </button>
                </th>
                <th class="text-center py-3 px-3 font-bold text-sky-600 uppercase tracking-wider text-xs">
                  <button @click="sortBy('sinta')" class="flex items-center gap-1 justify-center w-full">
                    SINTA
                    <SortIcon :active="sortColumn === 'sinta'" :direction="sortDirection" />
                  </button>
                </th>
              </template>
              <template v-else>
                <th class="text-center py-3 px-2 font-bold text-orange-600 uppercase tracking-wider text-xs" rowspan="2">
                  <button @click="sortBy('google')" class="flex items-center gap-1 justify-center w-full">
                    G.Scholar
                    <SortIcon :active="sortColumn === 'google'" :direction="sortDirection" />
                  </button>
                </th>
                <th class="text-center py-2 px-2 font-bold text-indigo-600 uppercase tracking-wider text-xs border-l border-slate-200 bg-indigo-50/50" colspan="6">
                  Scopus (Internasional)
                </th>
                <th class="text-center py-2 px-2 font-bold text-sky-600 uppercase tracking-wider text-xs border-l border-slate-200 bg-sky-50/50" colspan="8">
                  SINTA (Nasional)
                </th>
              </template>
              <th class="text-center py-3 px-2 font-bold text-rose-600 uppercase tracking-wider text-xs border-l border-slate-200" :rowspan="detailCols ? 2 : 1">
                <button @click="sortBy('citations')" class="flex items-center gap-1 justify-center w-full">
                  Sitasi
                  <SortIcon :active="sortColumn === 'citations'" :direction="sortDirection" />
                </button>
              </th>
              <th class="text-center py-3 px-2 font-bold text-purple-600 uppercase tracking-wider text-xs" :rowspan="detailCols ? 2 : 1">
                <button @click="sortBy('hIndex')" class="flex items-center gap-1 justify-center w-full">
                  H-Index
                  <SortIcon :active="sortColumn === 'hIndex'" :direction="sortDirection" />
                </button>
              </th>
              <th class="text-center py-3 px-2 font-bold text-amber-600 uppercase tracking-wider text-xs" :rowspan="detailCols ? 2 : 1">
                <button @click="sortBy('ipr')" class="flex items-center gap-1 justify-center w-full">
                  HKI
                  <SortIcon :active="sortColumn === 'ipr'" :direction="sortDirection" />
                </button>
              </th>
              <th class="text-center py-3 px-2 font-bold text-teal-600 uppercase tracking-wider text-xs" :rowspan="detailCols ? 2 : 1">
                Buku
              </th>
              <th class="text-center py-3 px-4 font-bold text-slate-500 uppercase tracking-wider text-xs" :rowspan="detailCols ? 2 : 1">SINTA</th>
            </tr>
            <tr v-if="detailCols" class="bg-slate-50/50 border-b border-slate-200">
              <th class="text-center py-2 px-1.5 font-semibold text-indigo-800 text-[11px] border-l border-slate-200 bg-indigo-100/50 whitespace-nowrap">Q1</th>
              <th class="text-center py-2 px-1.5 font-semibold text-indigo-700 text-[11px] bg-indigo-50/50 whitespace-nowrap">Q2</th>
              <th class="text-center py-2 px-1.5 font-semibold text-indigo-600 text-[11px] bg-indigo-50/30 whitespace-nowrap">Q3</th>
              <th class="text-center py-2 px-1.5 font-semibold text-indigo-500 text-[11px] bg-indigo-50/20 whitespace-nowrap">Q4</th>
              <th class="text-center py-2 px-1.5 font-semibold text-slate-400 text-[11px] whitespace-nowrap" title="Tanpa Quartile">-</th>
              <th class="text-center py-2 px-1.5 font-semibold text-indigo-600 text-[11px] bg-indigo-100/30 whitespace-nowrap">Jml</th>
              <th class="text-center py-2 px-1.5 font-semibold text-sky-800 text-[11px] border-l border-slate-200 bg-sky-100/50 whitespace-nowrap">S1</th>
              <th class="text-center py-2 px-1.5 font-semibold text-sky-700 text-[11px] bg-sky-50/50 whitespace-nowrap">S2</th>
              <th class="text-center py-2 px-1.5 font-semibold text-sky-600 text-[11px] bg-sky-50/40 whitespace-nowrap">S3</th>
              <th class="text-center py-2 px-1.5 font-semibold text-sky-500 text-[11px] bg-sky-50/30 whitespace-nowrap">S4</th>
              <th class="text-center py-2 px-1.5 font-semibold text-sky-400 text-[11px] bg-sky-50/20 whitespace-nowrap">S5</th>
              <th class="text-center py-2 px-1.5 font-semibold text-sky-300 text-[11px] whitespace-nowrap">S6</th>
              <th class="text-center py-2 px-1.5 font-semibold text-slate-400 text-[11px] whitespace-nowrap" title="Tanpa Akreditasi">-</th>
              <th class="text-center py-2 px-1.5 font-semibold text-sky-600 text-[11px] bg-sky-100/30 whitespace-nowrap">Jml</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr
              v-for="(lecturer, index) in sortedLecturers"
              :key="lecturer.sintaId"
              class="group hover:bg-slate-50/80 transition-all duration-200"
            >
              <td class="sticky left-0 z-10 bg-white group-hover:bg-slate-50 py-3 px-4 shadow-[2px_0_4px_-2px_rgba(15,23,42,0.08)]">
                <router-link v-if="lecturer.sintaId" :to="{ name: 'DosenProfil', params: { sintaId: String(lecturer.sintaId) } }" class="font-bold text-slate-800 hover:text-blue-700 hover:underline transition-colors text-sm">{{ lecturer.name }}</router-link>
                <div v-else class="font-bold text-slate-800 text-sm">{{ lecturer.name }}</div>
                <div class="text-xs text-slate-500 font-medium">{{ lecturer.prodi }} · SINTA {{ lecturer.sintaId }}</div>
              </td>
              <td class="text-center py-3 px-2">
                <span :class="[
                  'inline-flex items-center justify-center min-w-[2rem] h-8 px-2 rounded-lg font-bold text-sm border',
                  !isAllTime ? 'bg-blue-100 text-blue-800 border-blue-200' : 'bg-blue-50 text-blue-700 border-blue-100'
                ]">
                  {{ getFilteredResearchCount(lecturer) }}
                </span>
              </td>
              <template v-if="!detailCols">
                <td class="text-center py-3 px-3 border-l border-slate-100 tabular-nums">
                  <span class="font-bold text-sm text-indigo-700">{{ getFilteredScopusCounts(lecturer).total }}</span>
                  <span v-if="getFilteredScopusCounts(lecturer).q1 + getFilteredScopusCounts(lecturer).q2 > 0" class="block text-[11px] font-semibold text-slate-500">
                    Q1–Q2: {{ getFilteredScopusCounts(lecturer).q1 + getFilteredScopusCounts(lecturer).q2 }}
                  </span>
                </td>
                <td class="text-center py-3 px-3 tabular-nums">
                  <span class="font-bold text-sm text-sky-700">{{ getFilteredSintaCounts(lecturer).total }}</span>
                  <span v-if="getFilteredSintaCounts(lecturer).s1 + getFilteredSintaCounts(lecturer).s2 > 0" class="block text-[11px] font-semibold text-slate-500">
                    S1–S2: {{ getFilteredSintaCounts(lecturer).s1 + getFilteredSintaCounts(lecturer).s2 }}
                  </span>
                </td>
              </template>
              <template v-else>
                <td class="text-center py-3 px-2">
                  <span :class="[
                    'inline-flex items-center justify-center min-w-[2rem] h-8 px-2 rounded-lg font-bold text-sm border',
                    (lecturer.documents?.googlescholar?.total || 0) > 0 ? 'bg-orange-50 text-orange-700 border-orange-100' : 'bg-slate-50 text-slate-300 border-slate-100'
                  ]">
                    {{ lecturer.documents?.googlescholar?.total || 0 }}
                  </span>
                </td>
                <!-- Scopus Q1-Q4 (with year filtering) -->
                <td class="text-center py-3 px-1 border-l border-slate-100 bg-indigo-50/20">
                  <span :class="['font-bold text-sm', getFilteredScopusCounts(lecturer).q1 > 0 ? 'text-indigo-800' : 'text-slate-300']">
                    {{ getFilteredScopusCounts(lecturer).q1 }}
                  </span>
                </td>
                <td class="text-center py-3 px-1 bg-indigo-50/10">
                  <span :class="['font-bold text-sm', getFilteredScopusCounts(lecturer).q2 > 0 ? 'text-indigo-700' : 'text-slate-300']">
                    {{ getFilteredScopusCounts(lecturer).q2 }}
                  </span>
                </td>
                <td class="text-center py-3 px-1">
                  <span :class="['font-bold text-sm', getFilteredScopusCounts(lecturer).q3 > 0 ? 'text-indigo-600' : 'text-slate-300']">
                    {{ getFilteredScopusCounts(lecturer).q3 }}
                  </span>
                </td>
                <td class="text-center py-3 px-1">
                  <span :class="['font-bold text-sm', getFilteredScopusCounts(lecturer).q4 > 0 ? 'text-indigo-500' : 'text-slate-300']">
                    {{ getFilteredScopusCounts(lecturer).q4 }}
                  </span>
                </td>
                <td class="text-center py-3 px-1">
                  <span :class="['font-bold text-sm', getFilteredScopusCounts(lecturer).noq > 0 ? 'text-slate-500' : 'text-slate-300']">
                    {{ getFilteredScopusCounts(lecturer).noq }}
                  </span>
                </td>
                <td class="text-center py-3 px-1">
                  <span :class="[
                    'inline-flex items-center justify-center min-w-[1.5rem] h-6 px-1 rounded font-bold text-xs',
                    !isAllTime ? 'bg-indigo-200 text-indigo-800' : 'bg-indigo-100 text-indigo-700'
                  ]">
                    {{ getFilteredScopusCounts(lecturer).total }}
                  </span>
                </td>
                <!-- SINTA S1-S6 (with year filtering) -->
                <td class="text-center py-3 px-1 border-l border-slate-100 bg-sky-50/20">
                  <span :class="['font-bold text-sm', getFilteredSintaCounts(lecturer).s1 > 0 ? 'text-sky-800' : 'text-slate-300']">
                    {{ getFilteredSintaCounts(lecturer).s1 }}
                  </span>
                </td>
                <td class="text-center py-3 px-1 bg-sky-50/10">
                  <span :class="['font-bold text-sm', getFilteredSintaCounts(lecturer).s2 > 0 ? 'text-sky-700' : 'text-slate-300']">
                    {{ getFilteredSintaCounts(lecturer).s2 }}
                  </span>
                </td>
                <td class="text-center py-3 px-1">
                  <span :class="['font-bold text-sm', getFilteredSintaCounts(lecturer).s3 > 0 ? 'text-sky-600' : 'text-slate-300']">
                    {{ getFilteredSintaCounts(lecturer).s3 }}
                  </span>
                </td>
                <td class="text-center py-3 px-1">
                  <span :class="['font-bold text-sm', getFilteredSintaCounts(lecturer).s4 > 0 ? 'text-sky-500' : 'text-slate-300']">
                    {{ getFilteredSintaCounts(lecturer).s4 }}
                  </span>
                </td>
                <td class="text-center py-3 px-1">
                  <span :class="['font-bold text-sm', getFilteredSintaCounts(lecturer).s5 > 0 ? 'text-sky-400' : 'text-slate-300']">
                    {{ getFilteredSintaCounts(lecturer).s5 }}
                  </span>
                </td>
                <td class="text-center py-3 px-1">
                  <span :class="['font-bold text-sm', getFilteredSintaCounts(lecturer).s6 > 0 ? 'text-sky-300' : 'text-slate-300']">
                    {{ getFilteredSintaCounts(lecturer).s6 }}
                  </span>
                </td>
                <td class="text-center py-3 px-1">
                  <span :class="['font-bold text-sm', getFilteredSintaCounts(lecturer).unknown > 0 ? 'text-slate-500' : 'text-slate-300']">
                    {{ getFilteredSintaCounts(lecturer).unknown }}
                  </span>
                </td>
                <td class="text-center py-3 px-1">
                  <span :class="[
                    'inline-flex items-center justify-center min-w-[1.5rem] h-6 px-1 rounded font-bold text-xs',
                    !isAllTime ? 'bg-sky-200 text-sky-800' : 'bg-sky-100 text-sky-700'
                  ]">
                    {{ getFilteredSintaCounts(lecturer).total }}
                  </span>
                </td>
              </template>
              <!-- Sitasi -->
              <td class="text-center py-3 px-2 border-l border-slate-100">
                <span class="font-bold text-rose-700 text-sm">{{ lecturer.stats?.citations || 0 }}</span>
              </td>
              <!-- H-Index -->
              <td class="text-center py-3 px-2">
                <span class="font-bold text-purple-700 text-sm">{{ lecturer.stats?.hIndex || 0 }}</span>
              </td>
              <!-- IPR -->
              <td class="text-center py-3 px-2">
                <span :class="[
                  'inline-flex items-center justify-center min-w-[1.5rem] h-6 px-2 rounded font-bold text-sm',
                  lecturer.ipr?.total > 0 ? 'bg-amber-100 text-amber-700 border border-amber-200' : 'bg-slate-50 text-slate-300'
                ]">
                  {{ lecturer.ipr?.total || 0 }}
                </span>
              </td>
              <!-- Buku -->
              <td class="text-center py-3 px-2">
                <span :class="[
                  'inline-flex items-center justify-center min-w-[1.5rem] h-6 px-2 rounded font-bold text-sm',
                  lecturer.books?.length > 0 ? 'bg-teal-100 text-teal-700 border border-teal-200' : 'bg-slate-50 text-slate-300'
                ]">
                  {{ lecturer.books?.length || 0 }}
                </span>
              </td>
              <td class="text-center py-3 px-4">
                <a
                  :href="`https://sinta.kemdiktisaintek.go.id/authors/profile/${lecturer.sintaId}`"
                  target="_blank"
                  :aria-label="`Buka profil SINTA ${lecturer.name}`"
                  class="text-slate-400 hover:text-green-600 transition-colors"
                >
                  <Icon name="external" class="w-5 h-5 mx-auto" />
                </a>
              </td>
            </tr>
          </tbody>
          <!-- Footer totals -->
          <tfoot class="bg-slate-100 border-t-2 border-slate-300">
            <tr class="font-bold">
              <td class="sticky left-0 z-10 bg-slate-100 py-4 px-4 text-slate-700 text-sm">TOTAL</td>
              <td class="text-center py-4 px-2 text-blue-700 text-sm">{{ filteredTotalResearch }}</td>
              <template v-if="!detailCols">
                <td class="text-center py-4 px-3 border-l border-slate-200 text-indigo-700 text-sm">
                  {{ filteredScopusTotals.total }}
                  <span class="block text-[11px] font-medium text-slate-500">Q1–Q2: {{ filteredScopusTotals.q1 + filteredScopusTotals.q2 }}</span>
                </td>
                <td class="text-center py-4 px-3 text-sky-700 text-sm">
                  {{ filteredSintaTotals.total }}
                  <span class="block text-[11px] font-medium text-slate-500">S1–S2: {{ filteredSintaTotals.s1 + filteredSintaTotals.s2 }}</span>
                </td>
              </template>
              <template v-else>
                <td class="text-center py-4 px-2 text-orange-700 text-sm">{{ stats.totalGoogle }}</td>
                <td class="text-center py-4 px-1 border-l border-slate-200 text-indigo-800 text-sm">{{ filteredScopusTotals.q1 }}</td>
                <td class="text-center py-4 px-1 text-indigo-700 text-sm">{{ filteredScopusTotals.q2 }}</td>
                <td class="text-center py-4 px-1 text-indigo-600 text-sm">{{ filteredScopusTotals.q3 }}</td>
                <td class="text-center py-4 px-1 text-indigo-500 text-sm">{{ filteredScopusTotals.q4 }}</td>
                <td class="text-center py-4 px-1 text-slate-500 text-sm">{{ filteredScopusTotals.noq }}</td>
                <td class="text-center py-4 px-1 text-indigo-700 text-sm bg-indigo-100 rounded">{{ filteredScopusTotals.total }}</td>
                <td class="text-center py-4 px-1 border-l border-slate-200 text-sky-800 text-sm">{{ filteredSintaTotals.s1 }}</td>
                <td class="text-center py-4 px-1 text-sky-700 text-sm">{{ filteredSintaTotals.s2 }}</td>
                <td class="text-center py-4 px-1 text-sky-600 text-sm">{{ filteredSintaTotals.s3 }}</td>
                <td class="text-center py-4 px-1 text-sky-500 text-sm">{{ filteredSintaTotals.s4 }}</td>
                <td class="text-center py-4 px-1 text-sky-400 text-sm">{{ filteredSintaTotals.s5 }}</td>
                <td class="text-center py-4 px-1 text-sky-300 text-sm">{{ filteredSintaTotals.s6 }}</td>
                <td class="text-center py-4 px-1 text-slate-500 text-sm">{{ filteredSintaTotals.unknown }}</td>
                <td class="text-center py-4 px-1 text-sky-700 text-sm bg-sky-100 rounded">{{ filteredSintaTotals.total }}</td>
              </template>
              <td class="text-center py-4 px-2 border-l border-slate-200 text-rose-700 text-sm">{{ stats.totalCitations }}</td>
              <td class="text-center py-4 px-2 text-purple-700 text-sm" title="h-index tidak bisa dijumlahkan; yang ditampilkan median (angka besar) dan rata-rata dosen">
                <span class="block">{{ hIndexSummary.median }}</span>
                <span class="block text-[11px] font-medium text-purple-600">median · rata² {{ hIndexSummary.avg }}</span>
              </td>
              <td class="text-center py-4 px-2 text-amber-700 text-sm">{{ stats.totalIpr }}</td>
              <td class="text-center py-4 px-2 text-teal-700 text-sm">{{ stats.totalBooks }}</td>
              <td class="py-4 px-4"></td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>

  </div>
</template>

<script>
import '../lib/chartDefaults.js'
import Icon from './ui/Icon.vue'
import IconTile from './ui/IconTile.vue'
import { Bar, Doughnut } from 'vue-chartjs';
import {
  Chart as ChartJS,
  Title,
  Tooltip,
  Legend,
  BarElement,
  CategoryScale,
  LinearScale,
  ArcElement
} from 'chart.js';

import { prodiRegistry, prodiList } from '../data/prodi/index.js';
import { useFilters } from '../composables/useFilters.js';
import { downloadWorkbook, standardInfo, safeFilename } from '../utils/exportExcel.js';
import ExportButton from './ui/ExportButton.vue';
import KpiCard from './ui/KpiCard.vue';
import FadeContent from './vue-bits/FadeContent.vue';

ChartJS.register(
  Title,
  Tooltip,
  Legend,
  BarElement,
  CategoryScale,
  LinearScale,
  ArcElement
);

const SortIcon = {
  components: { Icon },
  props: ['active', 'direction'],
  template: `
    <Icon name="chevron-down" :stroke="2.5" class="w-3 h-3 transition-[opacity,transform]" :class="{ 'opacity-10': !active, 'rotate-180': active && direction === 'asc' }" />
  `
};

export default {
  name: 'SintaStatistics',
  components: { Bar, Doughnut, SortIcon, KpiCard, FadeContent, ExportButton, Icon, IconTile },
  setup() {
    const { scopeProdi, scopeLabel, periode, isAllTime, inPeriod } = useFilters();
    return { scopeProdi, scopeLabel, periode, isAllTime, inPeriod };
  },
  data() {
    return {
      sortColumn: 'scopus',
      sortDirection: 'desc',
      detailCols: false,
    };
  },
  computed: {
    // h-index tidak bisa dijumlahkan → ringkas dengan median & rata-rata
    hIndexSummary() {
      const v = this.sintaLecturers.map(l => l.stats?.hIndex || 0).sort((a, b) => a - b);
      if (!v.length) return { median: '-', avg: '-' };
      const mid = Math.floor(v.length / 2);
      const median = v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2;
      const avg = v.reduce((a, b) => a + b, 0) / v.length;
      const fmt = x => x.toLocaleString('id-ID', { maximumFractionDigits: 1 });
      return { median: fmt(median), avg: fmt(avg) };
    },
    metadata() {
      for (const p of prodiList.filter(p => p.hasData)) {
        const data = prodiRegistry[p.slug];
        if (data?.sintaData?.metadata) return data.sintaData.metadata;
      }
      return null;
    },
    sintaLecturers() {
      const all = [];
      this.scopeProdi.forEach(p => {
        const data = prodiRegistry[p.slug];
        if (data?.sintaData?.lecturers) all.push(...data.sintaData.lecturers);
      });
      return all;
    },
    sortedLecturers() {
      const lecturers = [...this.sintaLecturers];
      const col = this.sortColumn;
      const dir = this.sortDirection === 'asc' ? 1 : -1;
      return lecturers.sort((a, b) => {
        let valA, valB;
        if (col === 'name') {
          valA = a.name.toLowerCase(); valB = b.name.toLowerCase();
          return valA < valB ? -1 * dir : valA > valB ? 1 * dir : 0;
        }
        if (col === 'research') { valA = a.research?.length || 0; valB = b.research?.length || 0; }
        else if (col === 'services') { valA = a.services?.length || 0; valB = b.services?.length || 0; }
        else if (col === 'google') { valA = a.documents?.googlescholar?.total || 0; valB = b.documents?.googlescholar?.total || 0; }
        else if (col === 'rama') { valA = a.documents?.rama?.total || 0; valB = b.documents?.rama?.total || 0; }
        else if (col === 'scopus') { valA = a.documents?.scopus?.total || 0; valB = b.documents?.scopus?.total || 0; }
        else if (col === 'sinta') { valA = a.documents?.sinta?.total || 0; valB = b.documents?.sinta?.total || 0; }
        else if (col === 'citations') { valA = a.stats?.citations || 0; valB = b.stats?.citations || 0; }
        else if (col === 'hIndex') { valA = a.stats?.hIndex || 0; valB = b.stats?.hIndex || 0; }
        else if (col === 'ipr') { valA = a.ipr?.total || 0; valB = b.ipr?.total || 0; }
        return (valA - valB) * dir;
      });
    },
    secondaryStats() {
      return [
        { label: 'Google Scholar', value: this.stats.totalGoogle },
        { label: 'RAMA Repositori', value: this.stats.totalRama },
        { label: 'HKI / IPR', value: this.stats.totalIpr },
        { label: 'Buku', value: this.stats.totalBooks },
      ];
    },
    stats() {
      const s = { totalResearch: 0, totalServices: 0, totalScopus: 0, totalSinta: 0, totalCitations: 0, totalIpr: 0, totalBooks: 0, totalGoogle: 0, totalRama: 0 };
      // Penelitian/pengabdian dihitung per judul unik (judul|tahun), bukan per keterlibatan dosen
      const research = new Set(), services = new Set();
      this.sintaLecturers.forEach(l => {
        (l.research || []).forEach(r => r.title && research.add(`${r.title}|${r.year || ''}`));
        (l.services || []).forEach(r => r.title && services.add(`${r.title}|${r.year || ''}`));
        s.totalScopus += l.documents?.scopus?.total || 0;
        s.totalSinta += l.documents?.sinta?.total || 0;
        s.totalGoogle += l.documents?.googlescholar?.total || 0;
        s.totalRama += l.documents?.rama?.total || 0;
        s.totalCitations += l.stats?.citations || 0;
        s.totalIpr += l.ipr?.total || 0;
        s.totalBooks += l.books?.length || 0;
      });
      s.totalResearch = research.size;
      s.totalServices = services.size;
      return s;
    },
    scopusTotals() {
      const t = { q1: 0, q2: 0, q3: 0, q4: 0, noq: 0 };
      this.sintaLecturers.forEach(l => {
        t.q1 += l.documents?.scopus?.q1 || 0;
        t.q2 += l.documents?.scopus?.q2 || 0;
        t.q3 += l.documents?.scopus?.q3 || 0;
        t.q4 += l.documents?.scopus?.q4 || 0;
        t.noq += l.documents?.scopus?.noq || 0;
      });
      return t;
    },
    sintaTotals() {
      const t = { s1: 0, s2: 0, s3: 0, s4: 0, s5: 0, s6: 0, unknown: 0 };
      this.sintaLecturers.forEach(l => {
        t.s1 += l.documents?.sinta?.s1 || 0;
        t.s2 += l.documents?.sinta?.s2 || 0;
        t.s3 += l.documents?.sinta?.s3 || 0;
        t.s4 += l.documents?.sinta?.s4 || 0;
        t.s5 += l.documents?.sinta?.s5 || 0;
        t.s6 += l.documents?.sinta?.s6 || 0;
        t.unknown += l.documents?.sinta?.unknown || 0;
      });
      return t;
    },
    hasPublicationData() { return this.stats.totalScopus > 0 || this.stats.totalSinta > 0; },
    publicationChartData() {
      const scopus = { q1: 0, q2: 0, q3: 0, q4: 0 };
      const sinta = { s1: 0, s2: 0, s3: 0, s4: 0, s5: 0, s6: 0 };
      this.sintaLecturers.forEach(l => {
        if (l.documents?.scopus) {
          scopus.q1 += l.documents.scopus.q1 || 0; scopus.q2 += l.documents.scopus.q2 || 0;
          scopus.q3 += l.documents.scopus.q3 || 0; scopus.q4 += l.documents.scopus.q4 || 0;
        }
        if (l.documents?.sinta) {
          sinta.s1 += l.documents.sinta.s1 || 0; sinta.s2 += l.documents.sinta.s2 || 0;
          sinta.s3 += l.documents.sinta.s3 || 0; sinta.s4 += l.documents.sinta.s4 || 0;
          sinta.s5 += l.documents.sinta.s5 || 0; sinta.s6 += l.documents.sinta.s6 || 0;
        }
      });
      return {
        labels: ['Q1', 'Q2', 'Q3', 'Q4', 'S1', 'S2', 'S3', 'S4', 'S5', 'S6'],
        datasets: [
          { label: 'Scopus Q-Index', data: [scopus.q1, scopus.q2, scopus.q3, scopus.q4, 0, 0, 0, 0, 0, 0], backgroundColor: '#4f46e5', borderRadius: 4 },
          { label: 'SINTA Rank', data: [0, 0, 0, 0, sinta.s1, sinta.s2, sinta.s3, sinta.s4, sinta.s5, sinta.s6], backgroundColor: '#0ea5e9', borderRadius: 4 }
        ]
      };
    },
    citationChartData() {
      const data = this.sintaLecturers.map(l => ({ name: this.getShortName(l.name), val: l.stats?.citations || 0 }))
        .sort((a,b) => b.val - a.val).slice(0, 8);
      return { labels: data.map(d => d.name), datasets: [{ label: 'Sitasi', data: data.map(d => d.val), backgroundColor: '#f43f5e', borderRadius: 4 }] };
    },
    iprChartData() {
      let hc = 0, p = 0, other = 0;
      this.sintaLecturers.forEach(l => {
        hc += l.ipr?.hakCipta || 0;
        p += l.ipr?.paten || 0;
        other += l.ipr?.other || 0;
      });
      // Only include non-zero categories
      const labels = [];
      const data = [];
      const colors = [];
      if (hc > 0) { labels.push('Hak Cipta'); data.push(hc); colors.push('#f59e0b'); }
      if (p > 0) { labels.push('Paten'); data.push(p); colors.push('#3b82f6'); }
      if (other > 0) { labels.push('Lainnya'); data.push(other); colors.push('#94a3b8'); }
      return { labels, datasets: [{ data, backgroundColor: colors, borderWidth: 0 }] };
    },
    productivityChartData() {
      const data = this.sintaLecturers.map(l => ({
        name: this.getShortName(l.name),
        res: l.research?.length || 0,
        ser: l.services?.length || 0,
        pub: (l.documents?.scopus?.total || 0) + (l.documents?.sinta?.total || 0)
      })).sort((a,b) => (b.res+b.ser+b.pub) - (a.res+a.ser+a.pub)).slice(0, 10);
      return {
        labels: data.map(d => d.name),
        datasets: [
          { label: 'Penelitian', data: data.map(d => d.res), backgroundColor: 'rgba(59, 130, 246, 0.7)', stack: 'a' },
          { label: 'Pengabdian', data: data.map(d => d.ser), backgroundColor: 'rgba(16, 185, 129, 0.7)', stack: 'a' },
          { label: 'Publikasi', data: data.map(d => d.pub), backgroundColor: 'rgba(99, 102, 241, 0.7)', stack: 'a' }
        ]
      };
    },
    publicationChartOptions: () => ({ 
      responsive: true, 
      maintainAspectRatio: false, 
      plugins: { 
        legend: { display: false },
        tooltip: {
          titleFont: { size: 14 },
          bodyFont: { size: 13 },
          padding: 12
        }
      },
      scales: {
        x: { ticks: { font: { size: 12, weight: 'bold' } } },
        y: { ticks: { font: { size: 12 } }, grid: { color: 'rgba(0,0,0,0.05)' } }
      }
    }),
    horizontalBarOptions: () => ({ 
      responsive: true, 
      maintainAspectRatio: false, 
      indexAxis: 'y', 
      plugins: { 
        legend: { display: false },
        tooltip: { titleFont: { size: 14 }, bodyFont: { size: 13 } }
      },
      scales: {
        x: { ticks: { font: { size: 12 } }, grid: { color: 'rgba(0,0,0,0.05)' } },
        y: { ticks: { font: { size: 12, weight: 'bold' } } }
      }
    }),
    stackedBarOptions: () => ({ 
      responsive: true, 
      maintainAspectRatio: false, 
      plugins: { 
        legend: { position: 'bottom', labels: { boxWidth: 10, usePointStyle: true, font: { size: 12 } } },
        tooltip: { titleFont: { size: 14 }, bodyFont: { size: 13 } }
      }, 
      scales: { 
        x: { stacked: true, ticks: { font: { size: 11, weight: 'bold' } } }, 
        y: { stacked: true, ticks: { font: { size: 12 } } } 
      } 
    }),
    doughnutOptions: () => ({ 
      responsive: true, 
      maintainAspectRatio: false, 
      cutout: '70%', 
      plugins: { 
        legend: { position: 'bottom', labels: { font: { size: 12, weight: 'bold' } } },
        tooltip: { titleFont: { size: 14 }, bodyFont: { size: 13 } }
      } 
    }),
    // Computed for filtered totals
    filteredTotalResearch() {
      return this.sintaLecturers.reduce((sum, l) => sum + this.getFilteredResearchCount(l), 0);
    },
    filteredTotalServices() {
      return this.sintaLecturers.reduce((sum, l) => sum + this.getFilteredServicesCount(l), 0);
    },
    filteredScopusTotals() {
      const t = { q1: 0, q2: 0, q3: 0, q4: 0, noq: 0, total: 0 };
      this.sintaLecturers.forEach(l => {
        const c = this.getFilteredScopusCounts(l);
        t.q1 += c.q1; t.q2 += c.q2; t.q3 += c.q3; t.q4 += c.q4; t.noq += c.noq; t.total += c.total;
      });
      return t;
    },
    filteredSintaTotals() {
      const t = { s1: 0, s2: 0, s3: 0, s4: 0, s5: 0, s6: 0, unknown: 0, others: 0, total: 0 };
      this.sintaLecturers.forEach(l => {
        const c = this.getFilteredSintaCounts(l);
        t.s1 += c.s1; t.s2 += c.s2; t.s3 += c.s3; t.s4 += c.s4; t.s5 += c.s5; t.s6 += c.s6; 
        t.unknown += c.unknown; t.others += c.others; t.total += c.total;
      });
      return t;
    },
  },
  methods: {
    async exportDetail() {
      const rows = this.sortedLecturers.map((l, i) => {
        const sc = this.getFilteredScopusCounts(l);
        const si = this.getFilteredSintaCounts(l);
        return {
          no: i + 1, name: l.name, prodi: l.prodi,
          research: this.getFilteredResearchCount(l), service: this.getFilteredServicesCount(l),
          q1: sc.q1, q2: sc.q2, q3: sc.q3, q4: sc.q4, noq: sc.noq, scopus: sc.total,
          s1: si.s1, s2: si.s2, s3: si.s3, s4: si.s4, s5: si.s5, s6: si.s6, sinta: si.total,
          gs: l.stats?.googleArticles || 0, cit: l.stats?.googleCitations || 0, h: l.stats?.googleHIndex || 0,
          hki: l.ipr?.total || 0, books: l.booksTotal || l.books?.length || 0,
        };
      });
      const n = (header, key, width = 8) => ({ header, key, width, type: 'number' });
      await downloadWorkbook(safeFilename(`Performa_Dosen_${this.scopeLabel}_${this.periode.short}`), [{
        name: 'Performa Dosen',
        title: 'Detail Performa Dosen (SINTA)',
        info: standardInfo({ scope: this.scopeLabel, periode: this.periode.label }),
        columns: [
          { header: 'No', key: 'no', width: 5 }, { header: 'Nama Dosen', key: 'name', width: 34 }, { header: 'Prodi', key: 'prodi', width: 20 },
          n('Penelitian', 'research', 11), n('Pengabdian', 'service', 11),
          n('Scopus Q1', 'q1'), n('Q2', 'q2'), n('Q3', 'q3'), n('Q4', 'q4'), n('Tanpa Q', 'noq'), n('Total Scopus', 'scopus', 11),
          n('SINTA S1', 's1'), n('S2', 's2'), n('S3', 's3'), n('S4', 's4'), n('S5', 's5'), n('S6', 's6'), n('Total SINTA', 'sinta', 11),
          n('Artikel G.Scholar*', 'gs', 12), n('Sitasi G.Scholar*', 'cit', 12), n('h-index G.Scholar*', 'h', 12), n('HKI*', 'hki'), n('Buku*', 'books'),
        ],
        rows,
        notes: ['Kolom bertanda * bersifat kumulatif (tidak mengikuti periode) karena SINTA tidak mencatat tahunnya per item.'],
      }]);
    },
    sortBy(column) {
      if (this.sortColumn === column) this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
      else { this.sortColumn = column; this.sortDirection = 'desc'; }
    },
    getShortName(name) { const p = name.split(' '); return p.length <= 2 ? name : p.slice(0,2).join(' '); },
    formatDate(ds) { if (!ds) return ''; return new Date(ds).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }); },
    getFilteredResearchCount(lecturer) {
      if (this.isAllTime) return lecturer.researchTotal || lecturer.research?.length || 0;
      return (lecturer.research || []).filter(r => {
        const year = parseInt(r.year);
        return this.inPeriod(year);
      }).length;
    },
    getFilteredServicesCount(lecturer) {
      if (this.isAllTime) return lecturer.servicesTotal || lecturer.services?.length || 0;
      return (lecturer.services || []).filter(s => {
        const year = parseInt(s.year);
        return this.inPeriod(year);
      }).length;
    },
    // Scopus year filtering - returns object with q1,q2,q3,q4,noq,total
    getFilteredScopusCounts(lecturer) {
      const scopus = lecturer.documents?.scopus;
      if (this.isAllTime || !scopus?.scopusList) {
        return {
          q1: scopus?.q1 || 0,
          q2: scopus?.q2 || 0,
          q3: scopus?.q3 || 0,
          q4: scopus?.q4 || 0,
          noq: scopus?.noq || 0,
          total: scopus?.total || 0
        };
      }
      const counts = { q1: 0, q2: 0, q3: 0, q4: 0, noq: 0, total: 0 };
      (scopus.scopusList || []).forEach(item => {
        const year = parseInt(item.year);
        if (this.inPeriod(year)) {
          const q = item.q?.toUpperCase() || '';
          if (q === 'Q1') counts.q1++;
          else if (q === 'Q2') counts.q2++;
          else if (q === 'Q3') counts.q3++;
          else if (q === 'Q4') counts.q4++;
          else counts.noq++;
      counts.total++;
        }
      });
      return counts;
    },
    // SINTA year filtering - returns object with s1-s6, unknown, others, total
    getFilteredSintaCounts(lecturer) {
      const sinta = lecturer.documents?.sinta;
      if (this.isAllTime || !sinta?.sintaList) {
        // Calculate known sum to find 'others' (hidden due to pagination limit)
        const total = sinta?.total || 0;
        const s1 = sinta?.s1 || 0;
        const s2 = sinta?.s2 || 0;
        const s3 = sinta?.s3 || 0;
        const s4 = sinta?.s4 || 0;
        const s5 = sinta?.s5 || 0;
        const s6 = sinta?.s6 || 0;
        const unknown = sinta?.unknown || 0;
        
        // Others = Total - Known Items. Ensure not negative.
        const knownSum = s1 + s2 + s3 + s4 + s5 + s6 + unknown;
        const others = Math.max(0, total - knownSum);

        return { s1, s2, s3, s4, s5, s6, unknown, others, total };
      }
      
      const counts = { s1: 0, s2: 0, s3: 0, s4: 0, s5: 0, s6: 0, unknown: 0, others: 0, total: 0 };
      let listTotal = 0;
      
      (sinta.sintaList || []).forEach(item => {
        const year = parseInt(item.year);
        if (this.inPeriod(year)) {
          const rank = (item.rank || '').toUpperCase();
          if (rank === 'S1') counts.s1++;
          else if (rank === 'S2') counts.s2++;
          else if (rank === 'S3') counts.s3++;
          else if (rank === 'S4') counts.s4++;
          else if (rank === 'S5') counts.s5++;
          else if (rank === 'S6') counts.s6++;
          else counts.unknown++;
          listTotal++;
        }
      });

      // For filtered view, 'others' is tricky because we don't know the years of hidden items.
      // We assume filtered view only shows what we HAVE. 
      // So others = 0 for filtered view to be safe/accurate to what represents "filtered".
      // OR we could estimate, but better to be strict: "Shown filtered items".
      
      counts.total = listTotal;
      return counts;
    }
  }
}
</script>

<style scoped>
.card { @apply bg-white p-6 rounded-2xl border border-slate-200 shadow-sm transition-all; }


.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
