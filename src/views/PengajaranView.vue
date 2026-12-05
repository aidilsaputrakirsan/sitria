<template>
  <div class="space-y-6">
    <PageHeader
      title="Pengajaran"
      description="Mata kuliah diampu dan bimbingan tugas akhir per dosen (PDDikti & Repository ITK)."
      :meta="meta"
    >
      <template v-if="data" #actions>
        <ExportButton label="Unduh rekap (Excel)" :action="exportPengajaran" />
      </template>
    </PageHeader>

    <SingleProdiNote v-if="targetProdi" :prodi="targetProdi" />

    <!-- Empty state -->
    <div v-if="!data" class="bg-white rounded-2xl border-2 border-dashed border-slate-200 p-12 text-center">
      <p class="text-sm text-slate-500">Data PDDikti untuk prodi ini belum tersedia.</p>
    </div>

    <template v-else>
      <!-- Summary Stats -->
      <FadeContent :stagger="0.08" :duration="0.6" class-name="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KpiCard v-for="s in summary" :key="s.label" :label="s.label" :value="s.value" :hint="s.hint" accent="#0891b2" size="sm" />
      </FadeContent>

      <!-- Two-column: lecturer list + detail panel -->
      <div class="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-6">
        <!-- Lecturer list -->
        <!-- Desktop: panel daftar sticky setinggi layar (tidak ikut memanjang setinggi detail → tidak ada area kosong),
             tetap terlihat saat detail di-scroll. Mobile: bertumpuk di atas detail. -->
        <div ref="listRef" class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden scroll-mt-4 lg:sticky lg:top-4 lg:flex lg:max-h-[calc(100dvh-7.5rem)] lg:flex-col lg:self-start">
          <div class="p-3 border-b border-slate-100 bg-slate-50/50 lg:shrink-0">
            <input
              v-model="search"
              type="text"
              placeholder="Cari dosen..."
              aria-label="Cari dosen"
              class="w-full text-base sm:text-sm bg-white border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-200"
            />
          </div>
          <p class="px-4 pt-2.5 pb-1 text-[11px] font-semibold text-slate-500 lg:shrink-0">
            {{ filteredLecturers.length }} dosen<template v-if="search.trim()"> cocok</template>
          </p>
          <!-- Desktop: daftar ber-scroll di dalam panel sticky. Mobile: daftar ringkas + "tampilkan semua" (tanpa scroll bersarang) -->
          <div ref="listScrollRef" @keydown.down.prevent="stepLecturer(1)" @keydown.up.prevent="stepLecturer(-1)" class="lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain">
            <button
              v-for="(lec, idx) in shownLecturers"
              :key="lec.pddiktiId"
              @click="pick(lec)"
              :aria-current="data.lecturers.indexOf(lec) === selectedIdx ? 'true' : undefined"
              class="w-full text-left px-4 py-3 border-b border-slate-100 transition-colors flex items-start gap-3"
              :class="data.lecturers.indexOf(lec) === selectedIdx ? 'bg-blue-50' : 'hover:bg-slate-50'"
            >
              <img
                v-if="photoFor(lec)"
                :src="photoFor(lec)"
                alt=""
                class="h-9 w-9 shrink-0 rounded-full border object-cover"
                :class="data.lecturers.indexOf(lec) === selectedIdx ? 'border-blue-400 ring-2 ring-blue-200' : 'border-slate-100'"
                referrerpolicy="no-referrer"
                loading="lazy"
                @error="brokenPhotos.add(photoFor(lec))"
              />
              <div
                v-else
                class="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                :class="data.lecturers.indexOf(lec) === selectedIdx ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'"
              >
                {{ initials(lec.name) }}
              </div>
              <div class="flex-1 min-w-0">
                <p class="text-sm font-semibold text-slate-800 truncate">{{ lec.name }}</p>
                <p class="text-xs text-slate-500 truncate">
                  {{ lec.profile?.jabatan_akademik || '—' }} · {{ lec.stats?.totalUniqueCourses || 0 }} matkul
                </p>
              </div>
            </button>
            <div v-if="!filteredLecturers.length" class="p-6 text-center text-sm text-slate-500">
              Tidak ada hasil.
            </div>
            <button
              v-if="shownLecturers.length < filteredLecturers.length"
              type="button"
              class="w-full px-4 py-3 text-sm font-semibold text-blue-700 hover:bg-blue-50"
              @click="showAllLecturers = true"
            >Tampilkan semua {{ filteredLecturers.length }} dosen</button>
          </div>
        </div>

        <!-- Detail panel -->
        <div v-if="selected" ref="detailRef" class="space-y-4 scroll-mt-4">
          <button
            v-if="isStacked"
            type="button"
            class="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-semibold text-blue-700 hover:bg-blue-50"
            @click="listRef?.scrollIntoView({ behavior: 'smooth', block: 'start' })"
          >
            <Icon name="chevron-down" class="h-4 w-4 rotate-180" /> Pilih dosen lain
          </button>
          <!-- Identity card -->
          <div class="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div class="flex items-start gap-4 flex-wrap">
              <img
                v-if="photoFor(selected)"
                :src="photoFor(selected)"
                alt=""
                class="h-16 w-16 shrink-0 rounded-2xl border border-slate-100 object-cover"
                referrerpolicy="no-referrer"
                @error="brokenPhotos.add(photoFor(selected))"
              />
              <div v-else class="w-16 h-16 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center text-lg font-bold shrink-0">
                {{ initials(selected.name) }}
              </div>
              <div class="flex-1 min-w-0">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <h2 class="text-xl font-black text-slate-900">{{ selected.name }}</h2>
                  <router-link
                    v-if="selectedSintaId"
                    :to="{ name: 'DosenProfil', params: { sintaId: selectedSintaId } }"
                    class="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-blue-700 hover:border-blue-300 hover:bg-blue-50"
                  >
                    Profil lengkap <Icon name="arrow-right" class="h-3.5 w-3.5" />
                  </router-link>
                </div>
                <p class="text-sm text-slate-500 mt-0.5">
                  {{ selected.profile?.nama_prodi || '—' }} · {{ selected.profile?.nama_pt || '—' }}
                </p>
                <div class="mt-3 flex flex-wrap gap-2">
                  <span v-if="selected.profile?.jabatan_akademik" class="px-2.5 py-1 bg-blue-50 text-blue-700 text-xs font-semibold rounded-full">
                    {{ selected.profile.jabatan_akademik }}
                  </span>
                  <span v-if="selected.profile?.pendidikan_tertinggi" class="px-2.5 py-1 bg-purple-50 text-purple-700 text-xs font-semibold rounded-full">
                    Pendidikan {{ selected.profile.pendidikan_tertinggi }}
                  </span>
                  <span v-if="selected.profile?.status_ikatan_kerja" class="px-2.5 py-1 bg-emerald-50 text-emerald-700 text-xs font-semibold rounded-full">
                    {{ selected.profile.status_ikatan_kerja }}
                  </span>
                  <span v-if="selected.profile?.status_aktivitas" class="px-2.5 py-1 bg-slate-100 text-slate-600 text-xs font-semibold rounded-full">
                    {{ selected.profile.status_aktivitas }}
                  </span>
                </div>
              </div>
            </div>

            <!-- Mini stats -->
            <div class="grid grid-cols-3 gap-3 mt-5 pt-5 border-t border-slate-100">
              <div>
                <p class="text-xs font-bold text-slate-500">Semester Mengajar</p>
                <p class="text-xl font-black text-slate-900 mt-0.5">{{ selected.stats.totalSemestersTaught }}</p>
              </div>
              <div>
                <p class="text-xs font-bold text-slate-500">Mata Kuliah Unik</p>
                <p class="text-xl font-black text-slate-900 mt-0.5">{{ selected.stats.totalUniqueCourses }}</p>
              </div>
              <div>
                <p class="text-xs font-bold text-slate-500">Total Kelas</p>
                <p class="text-xl font-black text-slate-900 mt-0.5">{{ selected.stats.totalClassesTaught }}</p>
              </div>
            </div>
          </div>

          <!-- Sub-tabs: khusus Mata Kuliah & Bimbingan TA -->
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="bg-white rounded-2xl border border-slate-200 p-1.5 shadow-sm inline-flex gap-1">
              <button
                v-for="t in subTabs"
                :key="t.key"
                @click="activeSubTab = t.key"
                class="px-4 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-2"
                :class="activeSubTab === t.key ? 'bg-blue-50 text-blue-700' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'"
              >
                <span>{{ t.label }}</span>
                <span class="text-xs font-bold px-1.5 rounded-full" :class="activeSubTab === t.key ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500'">{{ t.count }}</span>
              </button>
            </div>
            <router-link
              v-if="selectedSintaId"
              :to="{ name: 'DosenProfil', params: { sintaId: selectedSintaId } }"
              class="text-xs font-medium text-slate-500 hover:text-blue-700"
            >Riwayat pendidikan &amp; HKI ada di Profil Dosen →</router-link>
          </div>

          <!-- Mata Kuliah -->
          <div v-if="activeSubTab === 'matkul'" class="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
            <div v-if="!selected.teachingBySemester?.length" class="text-sm text-slate-500 text-center py-6">
              Belum ada riwayat mengajar.
            </div>
            <div v-for="sem in selected.teachingBySemester" :key="sem.semester">
              <div class="flex items-center gap-3 mb-3">
                <h3 class="text-sm font-bold text-slate-800">{{ sem.semester }}</h3>
                <span class="text-xs text-slate-500">{{ sem.classes.length }} kelas</span>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div v-for="(c, i) in sem.classes" :key="i" class="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
                  <div class="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-xs font-bold text-slate-500 shrink-0">
                    {{ c.nama_kelas || '—' }}
                  </div>
                  <div class="min-w-0">
                    <p class="text-sm font-semibold text-slate-800 truncate">{{ c.nama_matkul }}</p>
                    <p class="text-xs text-slate-500 truncate">{{ c.kode_matkul }}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Bimbingan TA -->
          <div v-if="activeSubTab === 'bimbingan'" class="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
            <div v-if="!supervisionFor(selected)?.totalSupervised" class="text-center py-10">
              <IconTile name="graduation" color="#0891b2" size="xl" class="mx-auto mb-3" />
              <p class="text-sm font-semibold text-slate-700">Belum ada data bimbingan TA</p>
              <p class="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                Data sedang disinkronkan dari repository.itk.ac.id.
                Akan terisi otomatis setelah scraper selesai.
              </p>
            </div>
            <template v-else>
              <!-- Distribusi per tahun -->
              <div>
                <p class="text-xs font-bold text-slate-500 mb-2">Distribusi per Tahun</p>
                <div class="flex items-end gap-2 h-24 border-b border-slate-100 pb-1">
                  <div
                    v-for="(count, year) in supervisionFor(selected).byYear"
                    :key="year"
                    class="flex-1 flex flex-col items-center gap-1 min-w-0"
                    :title="`${year}: ${count} TA`"
                  >
                    <div class="w-full bg-blue-500 rounded-t" :style="{ height: barHeight(count, supervisionFor(selected).byYear) + '%' }"></div>
                    <span class="text-xs font-semibold text-slate-500">{{ year }}</span>
                    <span class="text-xs font-bold text-slate-700">{{ count }}</span>
                  </div>
                </div>
              </div>

              <!-- Breakdown peran -->
              <div v-if="Object.keys(supervisionFor(selected).byRole).length">
                <div class="flex items-center justify-between mb-2">
                  <p class="text-xs font-bold text-slate-500">Peran</p>
                  <button
                    @click="showRoleInfo = !showRoleInfo"
                    class="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1"
                  >
                    <Icon name="info" class="w-3.5 h-3.5" />
                    {{ showRoleInfo ? 'Tutup' : 'Apa arti label ini?' }}
                  </button>
                </div>
                <div v-if="showRoleInfo" class="mb-3 p-3 bg-blue-50 border border-blue-100 rounded-xl text-sm text-slate-700 leading-relaxed">
                  Repository ITK <strong>tidak menyimpan label "Pembimbing 1/2" secara eksplisit</strong>.
                  Label di sini diturunkan dari urutan kontributor pada tiap TA: kontributor pertama
                  konvensional dianggap <strong>Pembimbing Utama (Pembimbing 1)</strong>, kontributor kedua
                  <strong>Pembimbing Pendamping (Pembimbing 2)</strong>. <strong>Penguji</strong> adalah kontributor
                  dengan role <code>REV</code> (reviewer), bukan pembimbing.
                </div>
                <div class="flex flex-wrap gap-2">
                  <span
                    v-for="r in sortedRoles"
                    :key="r.label"
                    class="px-2.5 py-1 text-xs font-semibold rounded-full"
                    :class="roleChipClass(r.label)"
                  >
                    {{ r.label }}: <span class="font-bold">{{ r.count }}</span>
                  </span>
                </div>
              </div>

              <!-- Daftar tesis -->
              <div>
                <p class="text-xs font-bold text-slate-500 mb-2">
                  Daftar Tugas Akhir ({{ supervisionFor(selected).totalSupervised }})
                </p>
                <div class="space-y-2 md:max-h-[480px] md:overflow-y-auto md:pr-1">
                  <a
                    v-for="t in supervisionFor(selected).theses"
                    :key="t.eprintId"
                    :href="t.url"
                    target="_blank"
                    rel="noopener"
                    class="flex items-start gap-3 p-3 bg-slate-50 rounded-xl hover:bg-blue-50 transition-colors group"
                  >
                    <span class="px-2 py-0.5 bg-white border border-slate-200 text-slate-600 text-xs font-bold rounded-full shrink-0 mt-0.5">
                      {{ t.year || '—' }}
                    </span>
                    <div class="min-w-0 flex-1">
                      <p class="text-sm font-semibold text-slate-800 group-hover:text-blue-700 line-clamp-2">{{ t.title }}</p>
                      <p class="text-xs text-slate-500 mt-0.5 truncate">
                        <span v-if="t.students?.length">Mhs: {{ t.students.join(', ') }}</span>
                        <span v-else>—</span>
                      </p>
                      <p class="text-xs mt-0.5 flex items-center gap-2">
                        <span
                          class="px-1.5 py-0.5 rounded font-bold"
                          :class="roleChipClass(t.slot)"
                        >{{ t.slot || roleLabel(t.role) }}</span>
                        <span class="text-slate-500">ID #{{ t.eprintId }}</span>
                      </p>
                    </div>
                  </a>
                </div>
              </div>
            </template>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import Icon from '../components/ui/Icon.vue'
import IconTile from '../components/ui/IconTile.vue'
import { ref, computed, watch, reactive, nextTick } from 'vue'
import { useBreakpoint } from '../composables/useBreakpoint.js'
import { prodiRegistry } from '../data/prodi/index.js'
import { normName } from '../utils/names.js'
import { useFilters } from '../composables/useFilters.js'
import SingleProdiNote from '../components/ui/SingleProdiNote.vue'
import { syncLabel } from '../utils/format.js'
import { downloadWorkbook, standardInfo, safeFilename } from '../utils/exportExcel.js'
import PageHeader from '../components/ui/PageHeader.vue'
import KpiCard from '../components/ui/KpiCard.vue'
import ExportButton from '../components/ui/ExportButton.vue'
import FadeContent from '../components/vue-bits/FadeContent.vue'

const meta = `${syncLabel('PDDikti', 'pddiktiData')} · ${syncLabel('Repository ITK', 'supervisionData').replace(/^Data /, '')}`

// Prodi dari filter global; bila cakupan masih jurusan/FSTI pakai prodi pertama yang punya data PDDikti
const { singleProdi } = useFilters()
const targetProdi = singleProdi(p => !!prodiRegistry[p.slug]?.pddiktiData)
const selectedProdi = computed(() => targetProdi.value?.slug || null)
const data = computed(() => selectedProdi.value ? prodiRegistry[selectedProdi.value]?.pddiktiData : null)

const search = ref('')
const selectedIdx = ref(0)
const activeSubTab = ref('matkul')

watch(selectedProdi, () => {
  selectedIdx.value = 0
  search.value = ''
})

const filteredLecturers = computed(() => {
  if (!data.value) return []
  const q = search.value.trim().toLowerCase()
  if (!q) return data.value.lecturers
  return data.value.lecturers.filter(l => l.name.toLowerCase().includes(q))
})

const selected = computed(() => data.value?.lecturers[selectedIdx.value] || null)

// Layout bertumpuk (< lg): daftar dosen ringkas (8 dulu), memilih dosen → gulir ke panel detail
const { isBelowLg: isStacked } = useBreakpoint()
const MOBILE_LIST = 8
const showAllLecturers = ref(false)
watch([selectedProdi, search], () => { showAllLecturers.value = false })
const shownLecturers = computed(() =>
  isStacked.value && !showAllLecturers.value && !search.value.trim()
    ? filteredLecturers.value.slice(0, MOBILE_LIST)
    : filteredLecturers.value
)
const listRef = ref(null)
const detailRef = ref(null)
function pick(lec) {
  selectedIdx.value = data.value.lecturers.indexOf(lec)
  nextTick(() => {
    const el = detailRef.value
    if (!el) return
    // Bertumpuk: selalu gulir ke detail. Desktop: hanya bila awal detail sudah ter-scroll lewat,
    // supaya dosen baru dibaca dari atas (bukan dari tengah tabel dosen sebelumnya).
    if (isStacked.value || el.getBoundingClientRect().top < 0) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  })
}
const listScrollRef = ref(null)

// Navigasi keyboard di desktop: ↑/↓ saat fokus di daftar → dosen sebelumnya/berikutnya
function stepLecturer(dir) {
  const list = filteredLecturers.value
  const i = list.indexOf(selected.value)
  const next = list[Math.min(list.length - 1, Math.max(0, i + dir))]
  if (!next || next === selected.value) return
  pick(next)
  nextTick(() => listScrollRef.value?.querySelector('[aria-current="true"]')?.focus())
}

// Dosen PDDikti -> SINTA ID (lewat pddiktiId, cadangannya nama) -> foto SINTA, sama seperti Direktori Dosen
function sintaIdFor(lec) {
  const cfg = selectedProdi.value ? prodiRegistry[selectedProdi.value]?.config?.lecturers : null
  if (!lec || !cfg) return null
  const byPddikti = lec.pddiktiId && cfg.find(c => c.pddiktiId === lec.pddiktiId)
  const hit = byPddikti || cfg.find(c => normName(c.name) === normName(lec.name))
  return hit?.sintaId ? String(hit.sintaId) : null
}
const selectedSintaId = computed(() => sintaIdFor(selected.value))

const photoBySinta = computed(() => {
  const list = selectedProdi.value ? prodiRegistry[selectedProdi.value]?.sintaData?.lecturers || [] : []
  return new Map(list.filter(l => l.photo).map(l => [String(l.sintaId), l.photo]))
})
// Foto yang gagal dimuat diganti inisial
const brokenPhotos = reactive(new Set())
function photoFor(lec) {
  const url = photoBySinta.value.get(sintaIdFor(lec))
  return url && !brokenPhotos.has(url) ? url : null
}

const sortedStudy = computed(() => {
  if (!selected.value?.studyHistory) return []
  const order = { 'S3': 4, 'S2': 3, 'S1': 2, 'D4': 2, 'D3': 1 }
  return [...selected.value.studyHistory].sort((a, b) => (order[b.jenjang] || 0) - (order[a.jenjang] || 0))
})

const sortedPaten = computed(() => {
  if (!selected.value?.paten) return []
  return [...selected.value.paten].sort((a, b) => (b.tahun_kegiatan || 0) - (a.tahun_kegiatan || 0))
})

const supervisionData = computed(() => selectedProdi.value ? prodiRegistry[selectedProdi.value]?.supervisionData : null)

function supervisionFor(lec) {
  if (!supervisionData.value || !lec) return null
  return supervisionData.value.lecturers.find(l => l.name === lec.name) || null
}

const ROLE_LABELS = {
  THS: 'Pembimbing',
  REV: 'Penguji',
  ADP: 'Pembimbing',
  EDT: 'Editor',
  CRE: 'Pencipta',
  UNKNOWN: 'Tak Terklasifikasi',
}
function roleLabel(r) {
  return ROLE_LABELS[r] || r || '—'
}

const ROLE_ORDER = ['Pembimbing 1', 'Pembimbing 2', 'Pembimbing 3', 'Penguji']
function roleChipClass(label) {
  if (label === 'Pembimbing 1') return 'bg-blue-100 text-blue-800'
  if (label === 'Pembimbing 2') return 'bg-indigo-100 text-indigo-800'
  if (label && label.startsWith('Pembimbing')) return 'bg-violet-100 text-violet-800'
  if (label === 'Penguji') return 'bg-amber-100 text-amber-800'
  return 'bg-slate-100 text-slate-700'
}

const showRoleInfo = ref(false)
const sortedRoles = computed(() => {
  const map = supervisionFor(selected.value)?.byRole || {}
  const entries = Object.entries(map).map(([label, count]) => ({ label, count }))
  return entries.sort((a, b) => {
    const ai = ROLE_ORDER.indexOf(a.label); const bi = ROLE_ORDER.indexOf(b.label)
    if (ai !== -1 && bi !== -1) return ai - bi
    if (ai !== -1) return -1
    if (bi !== -1) return 1
    return b.count - a.count
  })
})

function barHeight(value, byYear) {
  const max = Math.max(...Object.values(byYear || {}), 1)
  return Math.max(8, Math.round((value / max) * 100))
}

const subTabs = computed(() => [
  { key: 'matkul', label: 'Mata Kuliah', count: selected.value?.stats?.totalUniqueCourses || 0 },
  { key: 'bimbingan', label: 'Bimbingan TA', count: supervisionFor(selected.value)?.totalSupervised || 0 },
])

const summary = computed(() => {
  if (!data.value) return []
  const lecs = data.value.lecturers
  const totalClasses = lecs.reduce((s, l) => s + (l.stats?.totalClassesTaught || 0), 0)
  const totalUnique = new Set(lecs.flatMap(l => l.teachingHistory?.map(t => t.kode_matkul) || [])).size
  const totalTa = (supervisionData.value?.lecturers || []).reduce((s, l) => s + (l.totalSupervised || 0), 0)
  return [
    { label: 'Dosen', value: lecs.length, hint: 'Tercatat di PDDikti' },
    { label: 'Mata Kuliah Unik', value: totalUnique, hint: 'Gabungan seluruh dosen' },
    { label: 'Total Kelas', value: totalClasses, hint: 'Lintas semester' },
    { label: 'Bimbingan / Uji TA', value: totalTa, hint: 'Repository ITK (kumulatif)' },
  ]
})

function initials(name) {
  return name.split(' ').map(s => s[0]).filter(Boolean).slice(0, 2).join('').toUpperCase()
}

async function exportPengajaran() {
  if (!data.value || !targetProdi.value) return
  const info = standardInfo({ scope: targetProdi.value.name, periode: 'Kumulatif (PDDikti & Repository ITK)' })
  const rekapRows = data.value.lecturers.map((l, i) => {
    const sup = supervisionFor(l)
    return {
      no: i + 1,
      name: l.name,
      jabfung: l.profile?.jabatan_akademik || '',
      pendidikan: l.profile?.pendidikan_tertinggi || '',
      semester: l.stats?.totalSemestersTaught || 0,
      matkul: l.stats?.totalUniqueCourses || 0,
      kelas: l.stats?.totalClassesTaught || 0,
      ta: sup?.totalSupervised || 0,
    }
  })
  const kelasRows = data.value.lecturers.flatMap(l =>
    (l.teachingBySemester || []).flatMap(sem =>
      (sem.classes || []).map(c => ({
        dosen: l.name,
        semester: sem.semester,
        kode: c.kode_matkul || '',
        matkul: c.nama_matkul || '',
        kelas: c.nama_kelas || '',
      }))
    )
  ).map((r, i) => ({ no: i + 1, ...r }))

  await downloadWorkbook(safeFilename(`Pengajaran_${targetProdi.value.name}`), [
    {
      name: 'Rekap Dosen',
      title: `Rekap Pengajaran & Bimbingan — ${targetProdi.value.name}`,
      info,
      columns: [
        { header: 'No', key: 'no', width: 5 },
        { header: 'Nama Dosen', key: 'name', width: 28 },
        { header: 'Jabatan Fungsional', key: 'jabfung', width: 18 },
        { header: 'Pendidikan', key: 'pendidikan', width: 12 },
        { header: 'Semester', key: 'semester', width: 10, type: 'number' },
        { header: 'Matkul Unik', key: 'matkul', width: 12, type: 'number' },
        { header: 'Total Kelas', key: 'kelas', width: 12, type: 'number' },
        { header: 'Bimbingan/Uji TA', key: 'ta', width: 16, type: 'number' },
      ],
      rows: rekapRows,
    },
    {
      name: 'Riwayat Mengajar',
      title: `Daftar Kelas Diampu — ${targetProdi.value.name}`,
      info,
      columns: [
        { header: 'No', key: 'no', width: 5 },
        { header: 'Nama Dosen', key: 'dosen', width: 28 },
        { header: 'Semester', key: 'semester', width: 18 },
        { header: 'Kode', key: 'kode', width: 14 },
        { header: 'Mata Kuliah', key: 'matkul', width: 42 },
        { header: 'Kelas', key: 'kelas', width: 12 },
      ],
      rows: kelasRows,
    },
  ])
}
</script>
