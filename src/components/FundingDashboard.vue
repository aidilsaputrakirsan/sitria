<template>
  <div class="space-y-6">
    <!-- 1. FILTER PRODI + KPI DANA -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <p class="text-sm font-semibold text-slate-700">{{ scopeLabel }} · {{ periode.short }}</p>
      <p class="text-xs text-slate-500">Jumlah dihitung per <strong class="text-slate-500">judul unik</strong> di SINTA</p>
    </div>

    <FadeContent :stagger="0.07" :duration="0.6" class-name="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <KpiCard label="Dana Penelitian" :value="totalResearchFunding" kind="currency" accent="#2563eb" :hint="`${totalResearchCount} judul penelitian`" />
      <KpiCard label="Dana Pengabdian" :value="totalServiceFunding" kind="currency" accent="#059669" :hint="`${totalServiceCount} kegiatan pengabdian`" />
      <KpiCard label="Total Dana" :value="totalFunding" kind="currency" accent="#d97706" hint="Penelitian + pengabdian" />
      <KpiCard label="Rata-rata per Dosen" :value="avgFundingPerLecturer" kind="currency" accent="#7c3aed" :hint="`Dibagi ${lecturerCount} dosen`" />
    </FadeContent>

    <!-- 3. RINGKASAN PER PRODI (dipindah ke atas) -->
    <div class="card hover:shadow-lg transition-shadow">
      <div class="mb-4">
        <div class="flex items-center gap-2">
          <h3 class="text-lg font-bold text-slate-800">
            {{ selectedProdi === 'all' ? 'Ringkasan per Program Studi' : 'Ringkasan ' + selectedProdi }}
          </h3>
        </div>
        <p class="text-xs text-slate-500 mt-1">
          {{ selectedProdi === 'all' ? 'Perbandingan kinerja antar program studi' : 'Detail kinerja prodi terpilih' }}
        </p>
      </div>


      <div class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead>
            <tr class="border-b border-slate-200">
              <th class="text-left py-3 px-4 font-bold text-slate-700">{{ selectedProdi === 'all' ? 'Prodi' : 'Indikator' }}</th>
              <th class="text-center py-3 px-4 font-bold text-slate-700">{{ selectedProdi === 'all' ? 'Dosen' : '' }}</th>
              <th class="text-center py-3 px-4 font-bold text-slate-700">Penelitian</th>
              <th class="text-center py-3 px-4 font-bold text-slate-700">Pengabdian</th>
              <th class="text-right py-3 px-4 font-bold text-slate-700">Dana Penelitian</th>
              <th class="text-right py-3 px-4 font-bold text-slate-700">Dana Pengabdian</th>
              <th class="text-right py-3 px-4 font-bold text-slate-700">Total Dana</th>
              <th class="text-right py-3 px-4 font-bold text-slate-700">Rata-rata/Dosen</th>
            </tr>
          </thead>
          <tbody>
            <template v-if="selectedProdi === 'all'">
              <template v-for="group in prodiSummaryByJurusan" :key="group.jurusan">
              <!-- Baris judul jurusan -->
              <tr class="bg-slate-50/70">
                <td colspan="8" class="px-4 pt-4 pb-2 text-xs font-semibold text-slate-500">Jurusan {{ group.jurusan }}</td>
              </tr>
              <tr v-for="summary in group.rows" :key="summary.prodi" class="border-b border-slate-100 hover:bg-slate-50">
                <td class="py-3 px-4 font-medium text-slate-800">{{ summary.prodi }}</td>
                <td class="py-3 px-4 text-center">{{ summary.lecturerCount }}</td>
                <td class="py-3 px-4 text-center">
                  <span class="font-semibold tabular-nums text-slate-800">{{ summary.totalResearchCount }}</span>
                </td>
                <td class="py-3 px-4 text-center">
                  <span class="font-semibold tabular-nums text-slate-800">{{ summary.totalServiceCount }}</span>
                </td>
                <td class="py-3 px-4 text-right tabular-nums text-slate-700">{{ formatCurrency(summary.totalResearchFunding) }}</td>
                <td class="py-3 px-4 text-right tabular-nums text-slate-700">{{ formatCurrency(summary.totalServiceFunding) }}</td>
                <td class="py-3 px-4 text-right font-bold tabular-nums text-slate-800">{{ formatCurrency(summary.totalResearchFunding + summary.totalServiceFunding) }}</td>
                <td class="py-3 px-4 text-right tabular-nums text-slate-700">{{ formatCurrency((summary.totalResearchFunding + summary.totalServiceFunding) / summary.lecturerCount) }}</td>
              </tr>
              </template>
            </template>
            <template v-else>
              <tr class="border-b border-slate-100">
                <td class="py-3 px-4 font-medium text-slate-800">Jumlah Total</td>
                <td class="py-3 px-4 text-center font-bold">{{ lecturerCount }} dosen</td>
                <td class="py-3 px-4 text-center">
                  <span class="font-semibold tabular-nums text-slate-800">{{ totalResearchCount }}</span>
                </td>
                <td class="py-3 px-4 text-center">
                  <span class="font-semibold tabular-nums text-slate-800">{{ totalServiceCount }}</span>
                </td>
                <td class="py-3 px-4 text-right tabular-nums text-slate-700 font-bold">{{ formatCurrency(totalResearchFunding) }}</td>
                <td class="py-3 px-4 text-right tabular-nums text-slate-700 font-bold">{{ formatCurrency(totalServiceFunding) }}</td>
                <td class="py-3 px-4 text-right font-bold tabular-nums text-slate-800">{{ formatCurrency(totalFunding) }}</td>
                <td class="py-3 px-4 text-right tabular-nums text-slate-700">-</td>
              </tr>
              <tr class="border-b border-slate-100 bg-purple-50">
                <td class="py-3 px-4 font-medium text-purple-800">Rata-rata per Dosen</td>
                <td class="py-3 px-4 text-center">-</td>
                <td class="py-3 px-4 text-center">
                  <span class="font-semibold tabular-nums text-slate-800">{{ (totalResearchCount / lecturerCount).toFixed(1) }}</span>
                </td>
                <td class="py-3 px-4 text-center">
                  <span class="font-semibold tabular-nums text-slate-800">{{ (totalServiceCount / lecturerCount).toFixed(1) }}</span>
                </td>
                <td class="py-3 px-4 text-right tabular-nums text-slate-700">{{ formatCurrency(totalResearchFunding / lecturerCount) }}</td>
                <td class="py-3 px-4 text-right tabular-nums text-slate-700">{{ formatCurrency(totalServiceFunding / lecturerCount) }}</td>
                <td class="py-3 px-4 text-right tabular-nums text-slate-700 font-bold">{{ formatCurrency(avgFundingPerLecturer) }}</td>
                <td class="py-3 px-4 text-right tabular-nums text-slate-700">-</td>
              </tr>
            </template>
          </tbody>
          <tfoot v-if="selectedProdi === 'all'">
            <tr class="bg-slate-100 font-bold">
              <td class="py-3 px-4 text-slate-800">TOTAL SEMUA PRODI</td>
              <td class="py-3 px-4 text-center">{{ lecturerCount }}</td>
              <td class="py-3 px-4 text-center">
                <span class="font-semibold tabular-nums text-slate-800">{{ totalResearchCount }}</span>
              </td>
              <td class="py-3 px-4 text-center">
                <span class="font-semibold tabular-nums text-slate-800">{{ totalServiceCount }}</span>
              </td>
              <td class="py-3 px-4 text-right tabular-nums text-slate-700">{{ formatCurrency(totalResearchFunding) }}</td>
              <td class="py-3 px-4 text-right tabular-nums text-slate-700">{{ formatCurrency(totalServiceFunding) }}</td>
              <td class="py-3 px-4 text-right tabular-nums text-slate-700">{{ formatCurrency(totalFunding) }}</td>
              <td class="py-3 px-4 text-right tabular-nums text-slate-700">{{ formatCurrency(avgFundingPerLecturer) }}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>

    <!-- 4. KINERJA DOSEN -->
    <div class="card hover:shadow-lg transition-shadow">
      <div class="mb-4">
        <div class="flex items-center justify-between">
          <div>
            <div class="flex items-center gap-2">
              <h3 class="text-lg font-bold text-slate-800">Kinerja Dosen</h3>
            </div>
            <p class="text-xs text-slate-500 mt-1">Detail hibah per dosen di prodi terpilih</p>
          </div>
          <div class="flex items-center gap-3">
            <span class="text-xs text-slate-500">Periode: <strong class="text-slate-700">{{ periode.short }}</strong></span>
            <ExportButton label="Unduh Excel" :action="exportFunding" />
          </div>
        </div>
      </div>

      <div class="overflow-x-auto max-h-[500px] overflow-y-auto">
        <table class="w-full text-sm">
          <thead class="sticky top-0 bg-white z-10">
            <tr class="border-b border-slate-200 bg-slate-50">
              <th class="text-left py-3 px-4 font-bold text-slate-700">Nama Dosen</th>
              <th class="text-center py-3 px-2 font-bold text-slate-700 bg-blue-50" colspan="2">
                <div>Penelitian</div>
              </th>
              <th class="text-center py-3 px-2 font-bold text-slate-700 bg-emerald-50" colspan="2">
                <div>Pengabdian</div>
              </th>
              <th class="text-center py-3 px-2 font-bold text-slate-700">Total Judul</th>
              <th class="text-right py-3 px-4 font-bold text-slate-700 bg-amber-50">Total Dana</th>
            </tr>
            <tr class="border-b border-slate-200 bg-slate-50 text-[10px]">
              <th></th>
              <th class="text-center py-2 px-1 bg-blue-50 text-blue-600">Ketua</th>
              <th class="text-center py-2 px-1 text-blue-500">Anggota*</th>
              <th class="text-center py-2 px-1 bg-emerald-50 text-emerald-600">Ketua</th>
              <th class="text-center py-2 px-1 text-emerald-500">Anggota*</th>
              <th></th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="lecturer in lecturerPerformance" :key="lecturer.name" class="border-b border-slate-100 hover:bg-slate-50">
              <td class="py-3 px-4">
                <router-link
                  v-if="lecturer.sintaId"
                  :to="{ name: 'DosenProfil', params: { sintaId: String(lecturer.sintaId) } }"
                  class="font-medium text-slate-800 hover:text-blue-700 hover:underline"
                >{{ lecturer.name }}</router-link>
                <div v-else class="font-medium text-slate-800">{{ lecturer.name }}</div>
              </td>
              <td class="py-3 px-2 text-center">
                <span v-if="lecturer.researchAsLeader > 0" class="font-semibold tabular-nums text-slate-800">{{ lecturer.researchAsLeader }}</span>
                <span v-else class="text-slate-300">-</span>
              </td>
              <td class="py-3 px-2 text-center">
                <span v-if="lecturer.researchAsMember > 0" class="tabular-nums text-slate-600">{{ lecturer.researchAsMember }}</span>
                <span v-else class="text-slate-300">-</span>
              </td>
              <td class="py-3 px-2 text-center">
                <span v-if="lecturer.serviceAsLeader > 0" class="font-semibold tabular-nums text-slate-800">{{ lecturer.serviceAsLeader }}</span>
                <span v-else class="text-slate-300">-</span>
              </td>
              <td class="py-3 px-2 text-center">
                <span v-if="lecturer.serviceAsMember > 0" class="tabular-nums text-slate-600">{{ lecturer.serviceAsMember }}</span>
                <span v-else class="text-slate-300">-</span>
              </td>
              <td class="py-3 px-2 text-center">
                <span class="font-semibold tabular-nums text-slate-800">{{ lecturer.totalTitles }}</span>
              </td>
              <td class="py-3 px-4 text-right">
                <span class="text-sm font-semibold tabular-nums text-slate-800">{{ formatCurrencyShort(lecturer.totalFunding) }}</span>
              </td>
            </tr>
          </tbody>
          <tfoot class="sticky bottom-0 bg-slate-100">
            <tr class="font-bold">
              <td class="py-3 px-4 text-slate-800">TOTAL ({{ lecturerPerformance.length }} dosen)</td>
              <td class="py-3 px-2 text-center">
                <span class="font-semibold tabular-nums text-slate-800">{{ lecturerPerformanceTotal.researchAsLeader }}</span>
              </td>
              <td class="py-3 px-2 text-center">
                <span class="font-semibold tabular-nums text-slate-800">{{ lecturerPerformanceTotal.researchAsMember }}</span>
              </td>
              <td class="py-3 px-2 text-center">
                <span class="font-semibold tabular-nums text-slate-800">{{ lecturerPerformanceTotal.serviceAsLeader }}</span>
              </td>
              <td class="py-3 px-2 text-center">
                <span class="font-semibold tabular-nums text-slate-800">{{ lecturerPerformanceTotal.serviceAsMember }}</span>
              </td>
              <td class="py-3 px-2 text-center">
                <span class="font-semibold tabular-nums text-slate-800">{{ lecturerPerformanceTotal.totalTitles }}</span>
              </td>
              <td class="py-3 px-4 text-right">
                <span class="text-sm font-semibold tabular-nums text-slate-800">{{ formatCurrencyShort(lecturerPerformanceTotal.totalFunding) }}</span>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      <p class="mt-3 text-xs leading-relaxed text-slate-500">
        <strong class="text-slate-600">*Anggota</strong> hanya dihitung bila ketuanya dari luar prodi, sehingga total di tabel ini bisa lebih besar dari KPI di atas.
        Total dana dihitung dari judul tempat dosen menjadi ketua.
      </p>
    </div>

    <!-- 5. VISUALISASI GRAFIK -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- Funding by Year Chart -->
      <div class="card transition-shadow hover:shadow-md">
        <div class="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 class="text-lg font-bold text-slate-800">Tren Pendanaan per Tahun</h3>
            <p class="text-xs text-slate-500 mt-0.5">Dana penelitian vs pengabdian · klik batang untuk fokus tahun</p>
          </div>
          <div class="inline-flex rounded-xl bg-slate-100 p-0.5 text-xs font-semibold" role="group" aria-label="Mode tampilan grafik">
            <button
              type="button"
              class="rounded-lg px-2.5 py-1 transition-colors"
              :class="chartMode === 'grouped' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'"
              :aria-pressed="chartMode === 'grouped'"
              @click="chartMode = 'grouped'"
            >Berdampingan</button>
            <button
              type="button"
              class="rounded-lg px-2.5 py-1 transition-colors"
              :class="chartMode === 'stacked' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'"
              :aria-pressed="chartMode === 'stacked'"
              @click="chartMode = 'stacked'"
            >Tumpuk</button>
          </div>
        </div>

        <div class="mb-3 flex flex-wrap items-center gap-3 text-xs">
          <span class="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 font-semibold text-blue-700">
            <span class="h-2 w-2 rounded-full bg-blue-600"></span>
            Penelitian · {{ formatCurrencyShort(totalResearchFunding) }}
          </span>
          <span class="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700">
            <span class="h-2 w-2 rounded-full bg-emerald-500"></span>
            Pengabdian · {{ formatCurrencyShort(totalServiceFunding) }}
          </span>
        </div>

        <div class="h-64">
          <Bar :data="fundingByYearData" :options="barChartOptions" />
        </div>
      </div>

      <!-- Funding by Source Chart -->
      <div class="card transition-shadow hover:shadow-md flex flex-col">
        <div class="mb-4">
          <h3 class="text-lg font-bold text-slate-800">Distribusi Sumber Pendanaan</h3>
          <p class="text-xs text-slate-500 mt-0.5">Internal = institusi · Eksternal (BIMA) = Kemdiktisaintek</p>
        </div>

        <div v-if="fundingSourceItems.length" class="flex-1 grid grid-cols-1 sm:grid-cols-[210px_1fr] items-center gap-6">
          <div class="relative mx-auto h-52 w-52">
            <Doughnut :data="fundingBySourceData" :options="doughnutOptions" />
            <div class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-4">
              <span class="text-[11px] font-semibold text-slate-500 truncate max-w-[120px]">
                {{ activeSourceItem ? activeSourceItem.label : 'Total Hibah' }}
              </span>
              <span class="mt-0.5 text-lg font-black tabular-nums text-slate-900">
                {{ formatCurrencyShort(activeSourceItem ? activeSourceItem.amount : totalFunding) }}
              </span>
              <span v-if="activeSourceItem" class="text-[11px] font-bold tabular-nums" :style="{ color: activeSourceItem.color }">
                {{ activeSourceItem.pct.toFixed(1) }}%
              </span>
            </div>
          </div>

          <ul class="space-y-3">
            <li
              v-for="(item, idx) in fundingSourceItems"
              :key="item.key"
              class="rounded-xl border p-3 transition-colors cursor-default"
              :class="hoveredSourceIdx === idx ? 'border-slate-300 bg-slate-50' : 'border-slate-100 bg-white hover:border-slate-200'"
              @mouseenter="hoveredSourceIdx = idx"
              @mouseleave="hoveredSourceIdx = null"
            >
              <div class="flex items-center justify-between gap-2 text-xs">
                <span class="flex items-center gap-2 font-semibold text-slate-700">
                  <span class="h-2.5 w-2.5 rounded-full shrink-0" :style="{ background: item.color }"></span>
                  {{ item.label }}
                </span>
                <span class="font-bold tabular-nums text-slate-900">{{ formatCurrencyShort(item.amount) }}</span>
              </div>
              <div class="mt-2 flex items-center gap-2">
                <div class="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                  <div class="h-full rounded-full transition-all duration-500" :style="{ width: `${item.pct}%`, background: item.color }"></div>
                </div>
                <span class="w-11 text-right text-[11px] font-semibold tabular-nums text-slate-500">{{ item.pct.toFixed(1) }}%</span>
              </div>
            </li>
          </ul>
        </div>
        <div v-else class="flex h-52 items-center justify-center text-sm text-slate-500">
          Belum ada data pendanaan pada periode ini.
        </div>
      </div>
    </div>

    <!-- 6. RINCIAN JENIS HIBAH -->
    <div class="card hover:shadow-lg transition-shadow">
      <div class="mb-4">
        <div class="flex items-center justify-between">
          <div>
            <div class="flex items-center gap-2">
              <h3 class="text-lg font-bold text-slate-800">Rincian per Jenis Hibah</h3>
            </div>
            <p class="text-xs text-slate-500 mt-1">{{ grantTypeDetails.length }} skema hibah · judul unik</p>
          </div>
        </div>
      </div>


      <div class="overflow-x-auto max-h-[400px] overflow-y-auto">
        <table class="w-full text-sm">
          <thead class="sticky top-0 bg-white">
            <tr class="border-b border-slate-200">
              <th class="text-left py-3 px-4 font-bold text-slate-700">Jenis Hibah</th>
              <th class="text-center py-3 px-4 font-bold text-slate-700">Jumlah</th>
              <th class="text-center py-3 px-4 font-bold text-slate-700">Penelitian</th>
              <th class="text-center py-3 px-4 font-bold text-slate-700">Pengabdian</th>
              <th class="text-right py-3 px-4 font-bold text-slate-700">Total Dana</th>
              <th class="text-right py-3 px-4 font-bold text-slate-700">Rata-rata/Kegiatan</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(grant, idx) in grantTypeDetails" :key="idx" class="border-b border-slate-100 hover:bg-slate-50">
              <td class="py-3 px-4">
                <div class="font-medium text-slate-800">{{ grant.name }}</div>
                <div class="text-xs text-slate-500">{{ grant.source }}</div>
              </td>
              <td class="py-3 px-4 text-center">
                <span class="font-semibold tabular-nums text-slate-800">{{ grant.count }}</span>
              </td>
              <td class="py-3 px-4 text-center">
                <span v-if="grant.researchCount > 0" class="font-semibold tabular-nums text-slate-800">{{ grant.researchCount }}</span>
                <span v-else class="text-slate-300">-</span>
              </td>
              <td class="py-3 px-4 text-center">
                <span v-if="grant.serviceCount > 0" class="font-semibold tabular-nums text-slate-800">{{ grant.serviceCount }}</span>
                <span v-else class="text-slate-300">-</span>
              </td>
              <td class="py-3 px-4 text-right tabular-nums text-slate-700 font-bold">{{ formatCurrency(grant.totalFunding) }}</td>
              <td class="py-3 px-4 text-right tabular-nums text-slate-700">{{ formatCurrency(grant.avgFunding) }}</td>
            </tr>
          </tbody>
          <tfoot class="sticky bottom-0 bg-slate-100">
            <tr class="font-bold">
              <td class="py-3 px-4 text-slate-800">TOTAL</td>
              <td class="py-3 px-4 text-center">
                <span class="font-semibold tabular-nums text-slate-800">{{ totalResearchCount + totalServiceCount }}</span>
              </td>
              <td class="py-3 px-4 text-center">
                <span class="font-semibold tabular-nums text-slate-800">{{ totalResearchCount }}</span>
              </td>
              <td class="py-3 px-4 text-center">
                <span class="font-semibold tabular-nums text-slate-800">{{ totalServiceCount }}</span>
              </td>
              <td class="py-3 px-4 text-right tabular-nums text-slate-700">{{ formatCurrency(totalFunding) }}</td>
              <td class="py-3 px-4 text-right tabular-nums text-slate-700">{{ formatCurrency(totalFunding / (totalResearchCount + totalServiceCount || 1)) }}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>

    <!-- 7. DAFTAR DETAIL HIBAH -->
    <div class="card hover:shadow-lg transition-shadow">
      <div class="mb-4">
        <div class="flex items-center justify-between">
          <div>
            <div class="flex items-center gap-2">
              <h3 class="text-lg font-bold text-slate-800">Daftar Detail Kegiatan</h3>
            </div>
            <p class="text-xs text-slate-500 mt-1">{{ filteredItems.length }} kegiatan · terbaru & dana terbesar di atas</p>
          </div>
          <div class="flex gap-2">
            <button
              @click="itemType = 'all'"
              :class="[
                'px-3 py-1.5 rounded-lg text-xs font-bold transition-all',
                itemType === 'all' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              ]"
            >
              Semua
            </button>
            <button
              @click="itemType = 'research'"
              :class="[
                'px-3 py-1.5 rounded-lg text-xs font-bold transition-all',
                itemType === 'research' ? 'bg-blue-500 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              ]"
            >
              Penelitian
            </button>
            <button
              @click="itemType = 'service'"
              :class="[
                'px-3 py-1.5 rounded-lg text-xs font-bold transition-all',
                itemType === 'service' ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              ]"
            >
              Pengabdian
            </button>
          </div>
        </div>
      </div>


      <div class="space-y-3 max-h-[600px] overflow-y-auto">
        <div
          v-for="(item, idx) in paginatedItems"
          :key="idx"
          class="p-4 bg-slate-50 rounded-xl hover:bg-slate-100 transition-all"
        >
          <div class="flex items-start justify-between gap-4">
            <div class="flex-1">
              <div class="flex items-center gap-2 mb-1">
                <span :class="[
                  'px-2 py-0.5 rounded text-[10px] font-bold uppercase',
                  item.type === 'research' ? 'bg-blue-100 text-blue-700' : 'bg-emerald-100 text-emerald-700'
                ]">
                  {{ item.type === 'research' ? 'Penelitian' : 'Pengabdian' }}
                </span>
                <span class="px-2 py-0.5 bg-slate-200 text-slate-600 rounded text-[10px] font-bold">{{ item.year }}</span>
                <span v-if="item.status" :class="[
                  'px-2 py-0.5 rounded text-[10px] font-bold',
                  item.status === 'Approved' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                ]">
                  {{ item.status }}
                </span>
              </div>
              <h4 class="font-semibold text-slate-800 text-sm leading-tight">{{ item.title }}</h4>
              <div class="mt-2 text-xs text-slate-500 space-y-1">
                <div v-if="item.leader"><span class="font-medium">Ketua:</span> {{ item.leader }}</div>
                <div v-if="item.members && item.members.length"><span class="font-medium">Anggota:</span> {{ item.members.join(', ') }}</div>
                <div v-if="item.grantType"><span class="font-medium">Jenis:</span> {{ item.grantType }}</div>
                <div v-if="item.source"><span class="font-medium">Sumber:</span> {{ item.source }}</div>
              </div>
            </div>
            <div class="text-right">
              <div class="text-lg font-black text-amber-600">{{ item.fundingFormatted || formatCurrency(item.fundingAmount) }}</div>
              <div class="text-xs text-slate-500">{{ item.prodi }}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Pagination -->
      <div v-if="totalPages > 1" class="flex items-center justify-center gap-2 mt-4 pt-4 border-t border-slate-200">
        <button
          @click="currentPage = Math.max(1, currentPage - 1)"
          :disabled="currentPage === 1"
          class="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-50"
        >
          Prev
        </button>
        <span class="text-sm text-slate-600">{{ currentPage }} / {{ totalPages }}</span>
        <button
          @click="currentPage = Math.min(totalPages, currentPage + 1)"
          :disabled="currentPage === totalPages"
          class="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-50"
        >
          Next
        </button>
      </div>
    </div>
  </div>
</template>

<script>
import { Bar, Doughnut } from 'vue-chartjs'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js'
import { prodiRegistry, prodiList as prodiListData } from '../data/prodi/index.js'
import KpiCard from './ui/KpiCard.vue'
import { useFilters } from '../composables/useFilters.js'
import { useTheme } from '../composables/useTheme.js'
import { formatCurrencyShort as formatRupiahShort } from '../utils/format.js'
import { downloadWorkbook, standardInfo, safeFilename } from '../utils/exportExcel.js'
import ExportButton from './ui/ExportButton.vue'
import FadeContent from './vue-bits/FadeContent.vue'

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend)

export default {
  name: 'FundingDashboard',
  components: { Bar, Doughnut, KpiCard, FadeContent, ExportButton },
  setup() {
    const { scope, scopeLabel, selectedProdi: prodiObj, prodiNames, periode, periodeKey, isAllTime, inPeriod } = useFilters()
    const { isDark } = useTheme()
    return { scope, scopeLabel, prodiObj, prodiNames, periode, periodeKey, isAllTime, inPeriod, isDark }
  },
  data() {
    return {
      itemType: 'all',
      currentPage: 1,
      itemsPerPage: 20,
      chartMode: 'grouped',
      hoveredSourceIdx: null
    }
  },
  computed: {
    // 'all' = semua prodi dalam cakupan (FSTI / jurusan); selain itu nama satu prodi
    selectedProdi() {
      return this.prodiObj ? this.prodiObj.name : 'all'
    },
    lecturers() {
      const allLecturers = []
      prodiListData.filter(p => p.hasData && this.prodiNames.has(p.name)).forEach(p => {
        const data = prodiRegistry[p.slug]
        if (data?.sintaData?.lecturers) allLecturers.push(...data.sintaData.lecturers)
      })
      return allLecturers
    },

    prodiList() {
      return prodiListData.filter(p => p.hasData).map(p => p.name).sort()
    },

    // Daftar nama DTPS per prodi (dari lecturers per prodi sebagai master data)
    dtpsNamesByProdi() {
      const result = {}
      prodiListData.filter(p => p.hasData && this.prodiNames.has(p.name)).forEach(p => {
        const data = prodiRegistry[p.slug]
        if (data?.config?.lecturers) {
          result[p.name] = new Set()
          data.config.lecturers.forEach(l => {
            const normalizedName = this.normalizeName(l.name)
            result[p.name].add(normalizedName)
          })
        }
      })
      return result
    },

    // Semua nama DTPS (gabungan semua prodi)
    allDtpsNames() {
      const allNames = new Set()
      for (const names of Object.values(this.dtpsNamesByProdi)) {
        names.forEach(n => allNames.add(n))
      }
      return allNames
    },

    // Nama DTPS sesuai filter prodi yang dipilih
    currentDtpsNames() {
      if (this.selectedProdi === 'all') {
        return this.allDtpsNames
      }
      return this.dtpsNamesByProdi[this.selectedProdi] || new Set()
    },

    filteredLecturers() {
      if (this.selectedProdi === 'all') return this.lecturers
      return this.lecturers.filter(l => l.prodi === this.selectedProdi)
    },

    // Collect all research and service items with prodi info (DEDUPLICATED by title+year+type)
    allItems() {
      const itemsMap = new Map() // Use Map to deduplicate by unique key

      this.filteredLecturers.forEach(lecturer => {
        if (lecturer.research && Array.isArray(lecturer.research)) {
          lecturer.research.forEach(r => {
            if (r.title && this.inPeriod(r.year)) {
              // Create unique key: title + year + type
              const key = `research|${r.title}|${r.year || ''}`
              if (!itemsMap.has(key)) {
                itemsMap.set(key, {
                  ...r,
                  type: 'research',
                  prodi: lecturer.prodi,
                  lecturerName: lecturer.name
                })
              }
            }
          })
        }
        if (lecturer.services && Array.isArray(lecturer.services)) {
          lecturer.services.forEach(s => {
            if (s.title && this.inPeriod(s.year)) {
              // Create unique key: title + year + type
              const key = `service|${s.title}|${s.year || ''}`
              if (!itemsMap.has(key)) {
                itemsMap.set(key, {
                  ...s,
                  type: 'service',
                  prodi: lecturer.prodi,
                  lecturerName: lecturer.name
                })
              }
            }
          })
        }
      })

      // Convert Map to array and sort
      return Array.from(itemsMap.values()).sort((a, b) => {
        if (b.year !== a.year) return (b.year || '0').localeCompare(a.year || '0')
        return (b.fundingAmount || 0) - (a.fundingAmount || 0)
      })
    },

    filteredItems() {
      if (this.itemType === 'all') return this.allItems
      return this.allItems.filter(i => i.type === this.itemType)
    },

    totalPages() {
      return Math.ceil(this.filteredItems.length / this.itemsPerPage)
    },

    paginatedItems() {
      const start = (this.currentPage - 1) * this.itemsPerPage
      return this.filteredItems.slice(start, start + this.itemsPerPage)
    },

    lecturerCount() {
      return this.filteredLecturers.length
    },

    totalResearchCount() {
      return this.allItems.filter(i => i.type === 'research').length
    },

    totalServiceCount() {
      return this.allItems.filter(i => i.type === 'service').length
    },

    totalResearchFunding() {
      return this.allItems
        .filter(i => i.type === 'research')
        .reduce((sum, i) => sum + (i.fundingAmount || 0), 0)
    },

    totalServiceFunding() {
      return this.allItems
        .filter(i => i.type === 'service')
        .reduce((sum, i) => sum + (i.fundingAmount || 0), 0)
    },

    totalFunding() {
      return this.totalResearchFunding + this.totalServiceFunding
    },

    avgFundingPerLecturer() {
      if (this.lecturerCount === 0) return 0
      return this.totalFunding / this.lecturerCount
    },

    // Daftar tahun yang tersedia
    availableYears() {
      const years = new Set()
      this.allItems.forEach(item => {
        if (item.year && item.year !== 'Unknown') {
          years.add(item.year)
        }
      })
      return Array.from(years).sort((a, b) => b.localeCompare(a))
    },

    // Kinerja per Dosen
    lecturerPerformance() {
      const lecturerMap = {}
      const dtpsNames = this.currentDtpsNames

      // Filter items by selected year
      const items = this.allItems

      // Initialize all lecturers from current prodi
      this.filteredLecturers.forEach(lecturer => {
        const normalizedName = this.normalizeName(lecturer.name)
        lecturerMap[normalizedName] = {
          name: lecturer.name,
          sintaId: lecturer.sintaId ? String(lecturer.sintaId) : null,
          normalizedName,
          researchAsLeader: 0,
          researchAsMember: 0,
          serviceAsLeader: 0,
          serviceAsMember: 0,
          totalFunding: 0
        }
      })

      // Process each item
      items.forEach(item => {
        const leaderNormalized = this.normalizeName(item.leader)
        const leaderIsDTPS = this.isDTPS(leaderNormalized, dtpsNames)
        const fundingAmount = item.fundingAmount || 0

        // Count as leader if lecturer is the leader
        if (leaderIsDTPS) {
          // Find the lecturer entry
          for (const key of Object.keys(lecturerMap)) {
            if (this.isDTPS(leaderNormalized, new Set([key]))) {
              if (item.type === 'research') {
                lecturerMap[key].researchAsLeader++
              } else {
                lecturerMap[key].serviceAsLeader++
              }
              lecturerMap[key].totalFunding += fundingAmount
              break
            }
          }
        }

        // Count members only if leader is from OUTSIDE prodi
        if (!leaderIsDTPS && item.members && item.members.length) {
          item.members.forEach(member => {
            const memberNormalized = this.normalizeName(member)
            // Check if member is DTPS
            for (const key of Object.keys(lecturerMap)) {
              if (this.isDTPS(memberNormalized, new Set([key]))) {
                if (item.type === 'research') {
                  lecturerMap[key].researchAsMember++
                } else {
                  lecturerMap[key].serviceAsMember++
                }
                break
              }
            }
          })
        }
      })

      // Convert to array and calculate totals
      return Object.values(lecturerMap)
        .map(l => ({
          ...l,
          totalTitles: l.researchAsLeader + l.researchAsMember + l.serviceAsLeader + l.serviceAsMember
        }))
        .filter(l => l.totalTitles > 0 || this.isAllTime)
        .sort((a, b) => b.totalFunding - a.totalFunding || b.totalTitles - a.totalTitles)
    },

    // Total for lecturerPerformance
    lecturerPerformanceTotal() {
      return this.lecturerPerformance.reduce((acc, l) => ({
        researchAsLeader: acc.researchAsLeader + l.researchAsLeader,
        researchAsMember: acc.researchAsMember + l.researchAsMember,
        serviceAsLeader: acc.serviceAsLeader + l.serviceAsLeader,
        serviceAsMember: acc.serviceAsMember + l.serviceAsMember,
        totalTitles: acc.totalTitles + l.totalTitles,
        totalFunding: acc.totalFunding + l.totalFunding
      }), {
        researchAsLeader: 0,
        researchAsMember: 0,
        serviceAsLeader: 0,
        serviceAsMember: 0,
        totalTitles: 0,
        totalFunding: 0
      })
    },

    // Yearly Performance (kept for charts)
    yearlyPerformance() {
      const yearMap = {}
      const dtpsNames = this.currentDtpsNames

      this.allItems.forEach(item => {
        const year = item.year || 'Unknown'
        if (year === 'Unknown') return

        if (!yearMap[year]) {
          yearMap[year] = {
            year,
            researchCount: 0,
            serviceCount: 0,
            totalFunding: 0,
            researchFunding: 0,
            serviceFunding: 0,
            leaders: new Set(),
            leadersDTPS: new Set(),
            leadersExternal: new Set(),
            activeLecturers: new Set(),
            activeDTPS: new Set(),
            activeExternal: new Set()
          }
        }

        const fundingAmount = item.fundingAmount || 0
        if (item.type === 'research') {
          yearMap[year].researchCount++
          yearMap[year].researchFunding += fundingAmount
        } else {
          yearMap[year].serviceCount++
          yearMap[year].serviceFunding += fundingAmount
        }
        yearMap[year].totalFunding += fundingAmount

        if (item.leader) {
          const normalizedLeader = this.normalizeName(item.leader)
          yearMap[year].leaders.add(item.leader)
          yearMap[year].activeLecturers.add(item.leader)

          if (this.isDTPS(normalizedLeader, dtpsNames)) {
            yearMap[year].leadersDTPS.add(item.leader)
            yearMap[year].activeDTPS.add(item.leader)
          } else {
            yearMap[year].leadersExternal.add(item.leader)
            yearMap[year].activeExternal.add(item.leader)
          }
        }

        if (item.members && item.members.length) {
          item.members.forEach(m => {
            const normalizedMember = this.normalizeName(m)
            yearMap[year].activeLecturers.add(m)

            if (this.isDTPS(normalizedMember, dtpsNames)) {
              yearMap[year].activeDTPS.add(m)
            } else {
              yearMap[year].activeExternal.add(m)
            }
          })
        }

        if (item.lecturerName) {
          yearMap[year].activeLecturers.add(item.lecturerName)
          const normalizedName = this.normalizeName(item.lecturerName)
          if (this.isDTPS(normalizedName, dtpsNames)) {
            yearMap[year].activeDTPS.add(item.lecturerName)
          } else {
            yearMap[year].activeExternal.add(item.lecturerName)
          }
        }
      })

      return Object.values(yearMap)
        .map(y => {
          const leaderCount = y.leaders.size || 1
          const leaderDTPSCount = y.leadersDTPS.size
          const leaderExternalCount = y.leadersExternal.size
          const activeLecturers = y.activeLecturers.size || 1
          const activeDTPSCount = y.activeDTPS.size
          const activeExternalCount = y.activeExternal.size
          const totalActivities = y.researchCount + y.serviceCount
          const ratioByDTPS = leaderDTPSCount > 0 ? totalActivities / leaderDTPSCount : 0

          return {
            year: y.year,
            researchCount: y.researchCount,
            serviceCount: y.serviceCount,
            totalFunding: y.totalFunding,
            researchFunding: y.researchFunding,
            serviceFunding: y.serviceFunding,
            leaderCount,
            leaderDTPSCount,
            leaderExternalCount,
            activeLecturers,
            activeDTPSCount,
            activeExternalCount
          }
        })
        .sort((a, b) => b.year.localeCompare(a.year))
    },

    // Rata-rata 3 tahun terakhir
    avg3Year() {
      const recent3 = this.yearlyPerformance.slice(0, 3)

      if (recent3.length === 0) {
        return {
          avgLeaders: 0,
          avgLeadersDTPS: 0,
          avgLeadersExternal: 0,
          avgActiveLecturers: 0,
          avgActiveDTPS: 0,
          avgActiveExternal: 0,
          avgResearch: 0,
          avgService: 0,
          avgFunding: 0,
          avgResearchFunding: 0,
          avgServiceFunding: 0
        }
      }

      const sum = recent3.reduce((acc, y) => ({
        leaders: acc.leaders + y.leaderCount,
        leadersDTPS: acc.leadersDTPS + y.leaderDTPSCount,
        leadersExternal: acc.leadersExternal + y.leaderExternalCount,
        activeLecturers: acc.activeLecturers + y.activeLecturers,
        activeDTPS: acc.activeDTPS + y.activeDTPSCount,
        activeExternal: acc.activeExternal + y.activeExternalCount,
        research: acc.research + y.researchCount,
        service: acc.service + y.serviceCount,
        funding: acc.funding + y.totalFunding,
        researchFunding: acc.researchFunding + y.researchFunding,
        serviceFunding: acc.serviceFunding + y.serviceFunding
      }), {
        leaders: 0, leadersDTPS: 0, leadersExternal: 0,
        activeLecturers: 0, activeDTPS: 0, activeExternal: 0,
        research: 0, service: 0, funding: 0,
        researchFunding: 0, serviceFunding: 0
      })

      const count = recent3.length

      return {
        avgLeaders: sum.leaders / count,
        avgLeadersDTPS: sum.leadersDTPS / count,
        avgLeadersExternal: sum.leadersExternal / count,
        avgActiveLecturers: sum.activeLecturers / count,
        avgActiveDTPS: sum.activeDTPS / count,
        avgActiveExternal: sum.activeExternal / count,
        avgResearch: sum.research / count,
        avgService: sum.service / count,
        avgFunding: sum.funding / count,
        avgResearchFunding: sum.researchFunding / count,
        avgServiceFunding: sum.serviceFunding / count
      }
    },

    // Per prodi summary
    // Ringkasan prodi dikelompokkan per jurusan (urutan mengikuti registry)
    prodiSummaryByJurusan() {
      const groups = []
      prodiListData.filter(p => p.hasData).forEach(p => {
        const row = this.prodiSummaryList.find(r => r.prodi === p.name)
        if (!row) return
        let g = groups.find(x => x.jurusan === p.jurusan)
        if (!g) groups.push(g = { jurusan: p.jurusan, rows: [] })
        g.rows.push(row)
      })
      return groups
    },
    prodiSummaryList() {
      const summaryMap = {}

      this.lecturers.forEach(lecturer => {
        const prodi = lecturer.prodi
        if (!summaryMap[prodi]) {
          summaryMap[prodi] = {
            prodi,
            lecturerCount: 0,
            totalResearchCount: 0,
            totalServiceCount: 0,
            totalResearchFunding: 0,
            totalServiceFunding: 0
          }
        }
        summaryMap[prodi].lecturerCount++
        // Hitung per judul unik (judul|tahun) di dalam prodi: satu judul yang dikerjakan
        // beberapa dosen prodi yang sama hanya dihitung sekali, termasuk dananya.
        const seen = summaryMap[prodi]._seen || (summaryMap[prodi]._seen = new Set())
        ;(lecturer.research || []).forEach(r => {
          const key = `r|${r.title}|${r.year || ''}`
          if (!r.title || seen.has(key) || !this.inPeriod(r.year)) return
          seen.add(key)
          summaryMap[prodi].totalResearchCount++
          summaryMap[prodi].totalResearchFunding += r.fundingAmount || 0
        })
        ;(lecturer.services || []).forEach(sv => {
          const key = `s|${sv.title}|${sv.year || ''}`
          if (!sv.title || seen.has(key) || !this.inPeriod(sv.year)) return
          seen.add(key)
          summaryMap[prodi].totalServiceCount++
          summaryMap[prodi].totalServiceFunding += sv.fundingAmount || 0
        })
      })

      return Object.values(summaryMap).sort((a, b) =>
        (b.totalResearchFunding + b.totalServiceFunding) - (a.totalResearchFunding + a.totalServiceFunding)
      )
    },

    // Grant Type Details
    grantTypeDetails() {
      const grantMap = {}

      this.allItems.forEach(item => {
        const grantType = item.grantType || 'Tidak Diketahui'
        const source = item.source || 'Tidak Diketahui'
        const key = grantType

        if (!grantMap[key]) {
          grantMap[key] = {
            name: grantType,
            source: source,
            count: 0,
            researchCount: 0,
            serviceCount: 0,
            totalFunding: 0
          }
        }

        grantMap[key].count++
        grantMap[key].totalFunding += item.fundingAmount || 0

        if (item.type === 'research') {
          grantMap[key].researchCount++
        } else {
          grantMap[key].serviceCount++
        }

        if (grantMap[key].source === 'Tidak Diketahui' && source !== 'Tidak Diketahui') {
          grantMap[key].source = source
        }
      })

      return Object.values(grantMap)
        .map(g => ({
          ...g,
          avgFunding: g.count > 0 ? g.totalFunding / g.count : 0
        }))
        .sort((a, b) => b.totalFunding - a.totalFunding)
    },

    // Chart data: Funding by Year (nilai asli Rupiah agar sumbu & tooltip adaptif Miliar/Juta)
    fundingByYearData() {
      const yearMap = {}

      this.allItems.forEach(item => {
        const year = item.year || 'Unknown'
        if (!yearMap[year]) {
          yearMap[year] = { research: 0, service: 0 }
        }
        if (item.type === 'research') {
          yearMap[year].research += item.fundingAmount || 0
        } else {
          yearMap[year].service += item.fundingAmount || 0
        }
      })

      const years = Object.keys(yearMap).filter(y => y !== 'Unknown').sort()
      const makeGrad = (ctx, top, bottom) => {
        const { chartArea, ctx: c } = ctx.chart
        if (!chartArea) return top
        const g = c.createLinearGradient(0, chartArea.top, 0, chartArea.bottom)
        g.addColorStop(0, top)
        g.addColorStop(1, bottom)
        return g
      }
      const isStacked = this.chartMode === 'stacked'

      return {
        labels: years,
        datasets: [
          {
            label: 'Penelitian',
            data: years.map(y => yearMap[y].research),
            backgroundColor: (ctx) => makeGrad(ctx, 'rgba(37, 99, 235, 0.92)', 'rgba(96, 165, 250, 0.72)'),
            hoverBackgroundColor: '#1d4ed8',
            borderRadius: isStacked ? { topLeft: 4, topRight: 4 } : { topLeft: 8, topRight: 8 },
            borderSkipped: 'bottom',
            maxBarThickness: 48,
            barPercentage: 0.82,
            categoryPercentage: 0.72
          },
          {
            label: 'Pengabdian',
            data: years.map(y => yearMap[y].service),
            backgroundColor: (ctx) => makeGrad(ctx, 'rgba(5, 150, 105, 0.92)', 'rgba(52, 211, 153, 0.72)'),
            hoverBackgroundColor: '#047857',
            borderRadius: { topLeft: 8, topRight: 8 },
            borderSkipped: 'bottom',
            maxBarThickness: 48,
            barPercentage: 0.82,
            categoryPercentage: 0.72
          }
        ]
      }
    },

    // Rincian sumber pendanaan (hanya tampilkan sumber yang > 0 agar bersih)
    fundingSourceItems() {
      const sourceMap = { internal: 0, external: 0, other: 0 }

      this.allItems.forEach(item => {
        const source = (item.source || '').toLowerCase()
        if (source.includes('internal')) {
          sourceMap.internal += item.fundingAmount || 0
        } else if (source.includes('bima') || source.includes('eksternal') || source.includes('external')) {
          sourceMap.external += item.fundingAmount || 0
        } else {
          sourceMap.other += item.fundingAmount || 0
        }
      })

      const total = sourceMap.internal + sourceMap.external + sourceMap.other
      if (!total) return []

      return [
        { key: 'internal', label: 'Internal', amount: sourceMap.internal, color: '#2563eb' },
        { key: 'external', label: 'Eksternal (BIMA)', amount: sourceMap.external, color: '#f59e0b' },
        { key: 'other', label: 'Lainnya', amount: sourceMap.other, color: '#94a3b8' },
      ]
        .filter(x => x.amount > 0)
        .map(x => ({ ...x, pct: (x.amount / total) * 100 }))
    },

    activeSourceItem() {
      if (this.hoveredSourceIdx === null) return null
      return this.fundingSourceItems[this.hoveredSourceIdx] || null
    },

    // Chart data: Funding by Source
    fundingBySourceData() {
      return {
        labels: this.fundingSourceItems.map(x => x.label),
        datasets: [{
          data: this.fundingSourceItems.map(x => x.amount),
          backgroundColor: this.fundingSourceItems.map(x => x.color),
          borderWidth: 3,
          borderColor: this.isDark ? '#161b22' : '#ffffff',
          borderRadius: 6,
          hoverOffset: 10
        }]
      }
    },

    barChartOptions() {
      const isStacked = this.chartMode === 'stacked'
      const dark = this.isDark
      return {
        responsive: true,
        maintainAspectRatio: false,
        animation: {
          duration: 600,
          easing: 'easeOutQuart'
        },
        interaction: {
          mode: 'index',
          intersect: false
        },
        onClick: (_evt, elements, chart) => {
          if (!elements?.length) return
          const year = chart.data.labels[elements[0].index]
          if (!year) return
          this.periodeKey = this.periodeKey === String(year) ? 'ts3' : String(year)
        },
        onHover: (evt, elements) => {
          if (evt?.native?.target) {
            evt.native.target.style.cursor = elements?.length ? 'pointer' : 'default'
          }
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: 'rgba(15, 23, 42, 0.94)',
            titleColor: '#f8fafc',
            bodyColor: '#e2e8f0',
            footerColor: '#93c5fd',
            borderColor: 'rgba(148, 163, 184, 0.2)',
            borderWidth: 1,
            padding: 12,
            cornerRadius: 12,
            displayColors: true,
            boxPadding: 5,
            titleFont: { size: 12, weight: 'bold' },
            bodyFont: { size: 12 },
            footerFont: { size: 12, weight: 'bold' },
            callbacks: {
              title: (items) => `Tahun ${items[0]?.label || ''}`,
              label: (ctx) => ` ${ctx.dataset.label}: ${formatRupiahShort(ctx.raw)}`,
              footer: (items) => {
                const total = items.reduce((s, it) => s + (it.raw || 0), 0)
                return `Total: ${formatRupiahShort(total)}`
              }
            }
          }
        },
        scales: {
          x: {
            stacked: isStacked,
            grid: { display: false },
            border: { display: false },
            ticks: {
              color: dark ? '#c9d1d9' : '#475569',
              font: { size: 12, weight: '600' }
            }
          },
          y: {
            stacked: isStacked,
            beginAtZero: true,
            border: { display: false, dash: [4, 4] },
            grid: {
              color: dark ? '#2a303c' : '#e2e8f0',
              drawTicks: false
            },
            ticks: {
              color: dark ? '#8b949e' : '#64748b',
              padding: 8,
              font: { size: 11 },
              callback: (v) => {
                if (!v) return 'Rp 0'
                if (v >= 1e9) return `Rp ${(v / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 1 })} M`
                if (v >= 1e6) return `Rp ${(v / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 0 })} Jt`
                return `Rp ${(v / 1e3).toLocaleString('id-ID', { maximumFractionDigits: 0 })} rb`
              }
            }
          }
        }
      }
    },

    doughnutOptions() {
      return {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '68%',
        animation: {
          animateRotate: true,
          animateScale: true,
          duration: 650,
          easing: 'easeOutQuart'
        },
        onHover: (evt, elements) => {
          this.hoveredSourceIdx = elements?.length ? elements[0].index : null
          if (evt?.native?.target) {
            evt.native.target.style.cursor = elements?.length ? 'pointer' : 'default'
          }
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: 'rgba(15, 23, 42, 0.94)',
            titleColor: '#f8fafc',
            bodyColor: '#e2e8f0',
            padding: 10,
            cornerRadius: 10,
            displayColors: true,
            boxPadding: 4,
            callbacks: {
              label: (ctx) => {
                const total = ctx.dataset.data.reduce((a, b) => a + b, 0) || 1
                const pct = ((ctx.raw / total) * 100).toFixed(1)
                return ` ${ctx.label}: ${formatRupiahShort(ctx.raw)} (${pct}%)`
              }
            }
          }
        }
      }
    }
  },
  methods: {
    async exportFunding() {
      const info = standardInfo({ scope: this.scopeLabel, periode: this.periode.label })
      const perf = this.lecturerPerformance.map((l, i) => ({ no: i + 1, ...l }))
      const t = this.lecturerPerformanceTotal
      const items = this.allItems.map((it, i) => ({
        no: i + 1, type: it.type === 'research' ? 'Penelitian' : 'Pengabdian', title: it.title, year: it.year,
        leader: it.leader || '', members: (it.members || []).join('; '), prodi: it.prodi,
        scheme: it.grantType || it.grantCategory || '', source: it.source || '', dana: it.fundingAmount || 0,
      }))
      const n = (header, key, width = 11) => ({ header, key, width, type: 'number' })
      await downloadWorkbook(safeFilename(`Pendanaan_${this.scopeLabel}_${this.periode.short}`), [
        {
          name: 'Kinerja Dosen', title: 'Kinerja Pendanaan per Dosen', info,
          columns: [
            { header: 'No', key: 'no', width: 5 }, { header: 'Nama Dosen', key: 'name', width: 34 },
            n('Penelitian (Ketua)', 'researchAsLeader'), n('Penelitian (Anggota)', 'researchAsMember'),
            n('PkM (Ketua)', 'serviceAsLeader'), n('PkM (Anggota)', 'serviceAsMember'), n('Total Judul', 'totalTitles'),
            { header: 'Dana sebagai Ketua', key: 'totalFunding', width: 18, type: 'currency' },
          ],
          rows: perf,
          totalRow: { name: 'Total', ...t },
          notes: ['Anggota hanya dihitung bila ketuanya dari luar prodi, agar judul tidak terhitung ganda. Dana dihitung pada ketua.'],
        },
        {
          name: 'Daftar Hibah', title: 'Daftar Hibah Penelitian & PkM (judul unik)', info,
          columns: [
            { header: 'No', key: 'no', width: 5 }, { header: 'Jenis', key: 'type', width: 12 }, { header: 'Judul', key: 'title', width: 60 },
            { header: 'Tahun', key: 'year', width: 8 }, { header: 'Ketua', key: 'leader', width: 26 }, { header: 'Anggota', key: 'members', width: 34 },
            { header: 'Prodi', key: 'prodi', width: 18 }, { header: 'Skema', key: 'scheme', width: 26 }, { header: 'Sumber', key: 'source', width: 18 },
            { header: 'Dana', key: 'dana', width: 16, type: 'currency' },
          ],
          rows: items,
        },
      ])
    },
    // Normalize nama dosen - hapus gelar untuk matching
    normalizeName(name) {
      if (!name) return ''
      return name
        .replace(/,?\s*(S\.T\.|S\.E\.|S\.Kom\.|S\.Si\.|S\.P\.|M\.T\.|M\.M\.|M\.Kom\.|M\.Sc\.|M\.Acc\.|M\.Ak\.|MBA\.|Ak\.|Ir\.|Dr\.|Prof\.|Ph\.D\.|CSCA\.|CDMS\.|CPEC\.|CHCM\.)/gi, '')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase()
    },

    // Cek apakah nama termasuk DTPS
    isDTPS(normalizedName, dtpsSet) {
      if (!normalizedName || !dtpsSet) return false

      if (dtpsSet.has(normalizedName)) return true

      for (const dtpsName of dtpsSet) {
        if (dtpsName.includes(normalizedName) || normalizedName.includes(dtpsName)) {
          return true
        }
        const dtpsParts = dtpsName.split(' ')
        const nameParts = normalizedName.split(' ')
        if (dtpsParts.length >= 2 && nameParts.length >= 2) {
          if (dtpsParts[0] === nameParts[0] && dtpsParts[dtpsParts.length - 1] === nameParts[nameParts.length - 1]) {
            return true
          }
        }
      }
      return false
    },

    formatCurrency(value) {
      if (!value) return 'Rp 0'
      return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
      }).format(value)
    },

    formatCurrencyShort(value) {
      return formatRupiahShort(value)
    }
  },
  watch: {
    scope() {
      this.currentPage = 1
    },
    periodeKey() {
      this.currentPage = 1
    },
    itemType() {
      this.currentPage = 1
    }
  }
}
</script>
