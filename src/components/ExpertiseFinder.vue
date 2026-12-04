<template>
  <div class="space-y-6">
    <!-- Hero pencarian tenang & fokus -->
    <section class="rounded-3xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50 via-white to-teal-50/60 dark:from-[#13231f] dark:via-[#161b22] dark:to-[#132126] p-6 shadow-sm md:p-8">
      <div class="max-w-3xl">
        <h2 class="font-display text-2xl font-extrabold tracking-tight text-slate-900 md:text-3xl">Cari Pakar &amp; Pembimbing</h2>
        <p class="mt-2 text-sm text-slate-600 md:text-base">
          Tulis ide atau judul penelitian. Sistem mencocokkan kata kuncinya dengan riwayat karya setiap dosen dalam cakupan <strong class="text-slate-800">{{ scopeLabel }}</strong> (kumulatif semua tahun).
        </p>

        <div class="mt-5 flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm focus-within:border-emerald-400 focus-within:ring-2 focus-within:ring-emerald-100 md:flex-row">
          <textarea
            v-model="query"
            rows="2"
            placeholder="Contoh: sistem deteksi sampah otomatis berbasis IoT dan machine learning"
            aria-label="Ide atau kata kunci penelitian"
            class="flex-1 resize-none border-none bg-transparent p-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-0"
            @keydown.enter.exact.prevent="findExperts"
            @input="hasSearched = false"
          ></textarea>
          <button
            type="button"
            @click="findExperts"
            :disabled="!query.trim()"
            class="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 md:self-stretch"
          >
            <Icon name="search" class="h-4 w-4" />
            Cari Pakar
          </button>
        </div>

        <div class="mt-3 flex flex-wrap items-center gap-2">
          <span class="text-xs font-medium text-slate-500">Coba:</span>
          <button
            v-for="ex in examples"
            :key="ex"
            type="button"
            @click="query = ex; findExperts()"
            class="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
          >{{ ex }}</button>
        </div>
        <p v-if="lastTokens.length" class="mt-3 text-xs text-slate-600">
          Kata kunci terbaca: <span class="font-mono font-semibold text-emerald-700">{{ lastTokens.join(', ') }}</span>
        </p>
      </div>
    </section>

    <!-- Hasil -->
    <section v-if="results.length">
      <div class="mb-4 flex items-center justify-between">
        <h3 class="flex items-center gap-2 text-lg font-black text-slate-900">
          Rekomendasi Dosen
          <span class="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-700">{{ results.length }}</span>
        </h3>
        <button type="button" @click="clearResults" class="text-sm font-semibold text-slate-500 transition-colors hover:text-rose-600">Reset</button>
      </div>

      <div class="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        <article
          v-for="(result, idx) in results"
          :key="result.id || result.name"
          class="flex flex-col rounded-2xl border bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
          :class="idx === 0 ? 'border-emerald-300 ring-2 ring-emerald-100' : 'border-slate-200'"
        >
          <div class="mb-4 flex items-start justify-between gap-3">
            <div class="flex min-w-0 items-center gap-3">
              <div
                class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold"
                :class="idx === 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'"
              >{{ idx + 1 }}</div>
              <div class="min-w-0">
                <h4 class="truncate font-bold text-slate-900">
                  <router-link
                    v-if="result.id"
                    :to="{ name: 'DosenProfil', params: { sintaId: String(result.id) } }"
                    class="hover:text-blue-700 hover:underline"
                  >{{ result.name }}</router-link>
                  <span v-else>{{ result.name }}</span>
                </h4>
                <p class="truncate text-xs text-slate-500">
                  {{ result.prodiName }}<template v-if="result.sinta_score"> · SINTA {{ result.sinta_score }}</template>
                </p>
              </div>
            </div>
            <div class="shrink-0 text-right">
              <div class="text-2xl font-black tabular-nums text-emerald-700">{{ result.relevance }}%</div>
              <div class="text-xs font-semibold text-slate-500">Relevansi</div>
            </div>
          </div>

          <div class="mb-4 h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div class="h-full rounded-full bg-emerald-500 transition-all duration-300" :style="{ width: result.relevance + '%' }"></div>
          </div>

          <p class="mb-2 text-[11px] font-bold text-slate-500">Kata kunci yang cocok</p>
          <div class="flex flex-wrap gap-1.5">
            <span
              v-for="keyword in result.matched_keywords"
              :key="keyword"
              class="rounded-md border border-emerald-100 bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-800"
            >{{ keyword }}</span>
          </div>

          <div class="mt-4 border-t border-slate-100 pt-3">
            <p class="mb-1 text-[11px] font-semibold text-slate-500">Keahlian utama</p>
            <p class="line-clamp-2 text-xs leading-relaxed text-slate-600">{{ Object.keys(result.keywords).slice(0, 5).join(', ') }}</p>
          </div>

          <div v-if="result.id" class="mt-auto pt-4">
            <router-link
              :to="{ name: 'DosenProfil', params: { sintaId: String(result.id) } }"
              class="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
            >
              Lihat profil lengkap
              <Icon name="arrow-right" class="h-3.5 w-3.5" />
            </router-link>
          </div>
        </article>
      </div>
      <p class="mt-4 text-xs text-slate-500">
        Relevansi dibandingkan terhadap dosen dengan kecocokan tertinggi (= 100%), bukan skor mutlak.
      </p>
    </section>

    <div v-else-if="hasSearched" class="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center">
      <p class="font-semibold text-slate-700">Belum ada dosen yang cocok.</p>
      <p class="mt-1 text-sm text-slate-500">Coba kata kunci yang lebih spesifik, misalnya nama metode atau bidang.</p>
    </div>
  </div>
</template>

<script>
import Icon from './ui/Icon.vue';
import { prodiRegistry, prodiList } from '../data/prodi/index.js';
import { useFilters } from '../composables/useFilters.js';

// Kata umum yang tidak membedakan keahlian (agar "saya ingin membuat sistem" tidak cocok ke semua dosen)
const STOPWORDS = new Set([
  'saya', 'ingin', 'akan', 'membuat', 'buat', 'yang', 'dan', 'atau', 'untuk', 'dengan', 'pada', 'dari', 'dalam',
  'berbasis', 'menggunakan', 'penggunaan', 'sebuah', 'suatu', 'ini', 'itu', 'adalah', 'oleh', 'sebagai', 'tentang',
  'penelitian', 'riset', 'judul', 'ide', 'studi', 'kasus', 'analisis', 'sistem', 'aplikasi', 'pengembangan',
  'the', 'and', 'for', 'with', 'using', 'based', 'study', 'system',
]);

export default {
  name: 'ExpertiseFinder',
  components: { Icon },
  setup() {
    const { prodiNames, scopeLabel } = useFilters();
    return { prodiNames, scopeLabel };
  },
  data() {
    return {
      query: '',
      results: [],
      hasSearched: false,
      lastTokens: [],
      examples: ['deteksi penyakit dengan deep learning', 'e-government dan tata kelola TI', 'UMKM dan pemasaran digital'],
    };
  },
  computed: {
    profiles() {
      const all = [];
      prodiList.filter(p => p.hasData && this.prodiNames.has(p.name)).forEach(p => {
        const data = prodiRegistry[p.slug];
        if (data?.expertiseData?.profiles) {
          all.push(...data.expertiseData.profiles.map(prof => ({ ...prof, prodiName: p.name })));
        }
      });
      return all;
    }
  },
  methods: {
    findExperts() {
      if (!this.query.trim()) return;
      this.hasSearched = true;
      const words = this.tokenize(this.query);
      this.lastTokens = words;

      const ranked = this.profiles
        .map(profile => {
          let score = 0;
          const matched = [];
          words.forEach(word => {
            for (const [key, weight] of Object.entries(profile.keywords)) {
              if (key.includes(word) || word.includes(key)) {
                score += weight;
                if (!matched.includes(key)) matched.push(key);
              }
            }
          });
          return { ...profile, score, matched_keywords: matched.slice(0, 6) };
        })
        .filter(p => p.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 6);

      const top = ranked[0]?.score || 1;
      this.results = ranked.map(r => ({ ...r, relevance: Math.max(1, Math.round((r.score / top) * 100)) }));
    },
    tokenize(text) {
      return text.toLowerCase()
        .replace(/[^a-z0-9\s-]/g, ' ')
        .split(/\s+/)
        .filter(w => w.length > 2 && !STOPWORDS.has(w));
    },
    clearResults() {
      this.query = '';
      this.results = [];
      this.hasSearched = false;
      this.lastTokens = [];
    }
  }
};
</script>
