<template>
  <div class="min-h-screen flex flex-col lg:flex-row bg-slate-50">
    <!-- ============ Panel kiri: cerita singkat SITRIA (5W1H tersirat) ============ -->
    <section class="relative lg:w-[56%] bg-slate-950 text-white overflow-hidden">
      <div class="absolute inset-0 opacity-70 pointer-events-none">
        <Aurora :color-stops="['#1e3a8a', '#2563eb', '#38bdf8']" :amplitude="1" :blend="0.55" :speed="0.5" :height="0.6" />
      </div>
      <div class="absolute inset-0 bg-gradient-to-b from-transparent via-slate-950/40 to-slate-950 pointer-events-none"></div>

      <div class="relative z-10 h-full flex flex-col justify-between gap-10 px-6 py-8 sm:px-10 lg:px-14 lg:py-12">
        <!-- Brand -->
        <div class="flex items-center justify-between gap-4">
          <div class="flex items-center gap-3 min-w-0">
            <img :src="`${baseUrl}images/logo-mark.png`" alt="SITRIA" class="h-11 w-auto shrink-0 drop-shadow-[0_4px_16px_rgba(56,189,248,0.35)]" />
            <p class="font-display font-bold tracking-tight leading-tight">
              SITRIA <span class="hidden sm:inline text-slate-500 font-medium">— FSTI Institut Teknologi Kalimantan</span>
            </p>
          </div>
          <a href="https://fsti.itk.ac.id" target="_blank" rel="noopener" class="shrink-0 rounded-xl bg-white/95 px-3 py-1.5 hover:bg-white transition-colors" title="Fakultas Sains dan Teknologi Informasi ITK">
            <img :src="`${baseUrl}images/logo-fsti.png`" alt="FSTI ITK" class="h-7 w-auto" />
          </a>
        </div>

        <!-- What + Why -->
        <div class="max-w-xl">
          <h1 class="font-display text-[2rem] sm:text-5xl lg:text-[3.4rem] font-extrabold leading-[1.08] tracking-[-0.03em]">
            Tridarma dosen,<br />
            dari
            <span v-if="reduceMotion" class="text-sky-300 underline decoration-sky-400/50 decoration-[3px] underline-offset-[10px]">penelitian</span>
            <RotatingText
              v-else
              :texts="['penelitian', 'pengabdian', 'pengajaran', 'pendanaan']"
              :rotation-interval="2400"
              :stagger-duration="0.02"
              main-class-name="inline-flex overflow-hidden text-sky-300 underline decoration-sky-400/50 decoration-[3px] underline-offset-[10px]"
            />
            <br />sampai kepakaran.
          </h1>
          <p v-if="reduceMotion" class="mt-6 text-[15px] text-slate-300/90 leading-relaxed max-w-lg">{{ intro }}</p>
          <BlurText
            v-else
            text="SITRIA merangkum data SINTA, PDDIKTI, dan Repository ITK menjadi satu dashboard, supaya bahan akreditasi dan audit mutu tidak lagi dikumpulkan satu per satu."
            :delay="35"
            animate-by="words"
            direction="bottom"
            class-name="mt-6 text-[15px] text-slate-300/90 leading-relaxed max-w-lg"
          />
        </div>

        <!-- Pertanyaan yang bisa dijawab (how + who, tersirat) -->
        <div class="max-w-xl">
          <p class="text-sm text-slate-400 mb-3">Pertanyaan yang biasanya butuh berhari-hari, di sini cukup beberapa klik:</p>
          <FadeContent trigger="mount" :stagger="0.1" :duration="0.6" :delay="0.5" class-name="divide-y divide-white/10 border-y border-white/10">
            <div v-for="q in questions" :key="q" class="group flex items-baseline gap-3 py-3 cursor-default">
              <span class="text-sky-400/70 group-hover:text-sky-300 group-hover:translate-x-1 transition-all">→</span>
              <p class="text-[15px] text-slate-200 group-hover:text-white transition-colors">{{ q }}</p>
            </div>
          </FadeContent>
        </div>

        <!-- Footer kecil -->
        <div class="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-500">
          <span><Counter :value="prodiCount" :font-size="13" font-weight="700" text-color="#e2e8f0" /> program studi</span>
          <span><Counter :value="jurusanList.length" :font-size="13" font-weight="700" text-color="#e2e8f0" /> jurusan</span>
          <span>Data diperbarui berkala</span>
        </div>
      </div>
    </section>

    <!-- ============ Panel kanan: form login ============ -->
    <section class="relative flex-1 flex items-center justify-center px-4 py-12 sm:px-8 overflow-hidden">
      <div class="absolute inset-0 pointer-events-auto">
        <DotGrid :dot-size="4" :gap="22" base-color="#dbe3ef" active-color="#2563eb" :proximity="110" :opacity="0.9" />
      </div>

      <FadeContent trigger="mount" :duration="0.8" :delay="0.15" class-name="relative z-10 w-full max-w-sm">
        <BorderGlow
          background-color="#ffffff"
          glow-color="217 91 60"
          :border-radius="24"
          :glow-radius="36"
          :colors="['#2563eb', '#38bdf8', '#6366f1']"
          animated
          class-name="shadow-xl shadow-slate-900/5"
        >
          <form @submit.prevent="submit" class="p-8 space-y-5">
            <div>
              <h2 class="font-display text-2xl font-extrabold text-slate-900 tracking-tight">
                <ShinyText text="Selamat datang" color="#0f172a" shine-color="#60a5fa" :speed="3" />
              </h2>
              <p class="text-sm text-slate-500 mt-1">Masuk dengan akun yang sudah didaftarkan admin.</p>
            </div>

            <label class="block">
              <span class="text-xs font-semibold text-slate-500">Email</span>
              <div class="relative mt-1">
                <svg class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 8l9 6 9-6M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>
                <input v-model="email" type="email" required autocomplete="username" placeholder="nama@itk.ac.id" class="input-field !pl-10" />
              </div>
            </label>

            <label class="block">
              <span class="text-xs font-semibold text-slate-500">Password</span>
              <div class="relative mt-1">
                <svg class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/></svg>
                <input v-model="password" :type="showPassword ? 'text' : 'password'" required autocomplete="current-password" placeholder="••••••••" class="input-field !pl-10 !pr-11" />
                <button type="button" @click="showPassword = !showPassword" class="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-slate-400 hover:text-blue-600 hover:bg-slate-100 transition-colors" :aria-label="showPassword ? 'Sembunyikan password' : 'Tampilkan password'">
                  <svg v-if="!showPassword" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" d="M2.46 12C3.73 7.94 7.52 5 12 5s8.27 2.94 9.54 7c-1.27 4.06-5.06 7-9.54 7S3.73 16.06 2.46 12z"/></svg>
                  <svg v-else class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 3l18 18M10.58 10.58a2 2 0 002.83 2.83M9.88 5.09A9.77 9.77 0 0112 5c4.48 0 8.27 2.94 9.54 7a10.05 10.05 0 01-4.13 5.41M6.23 6.23A10.04 10.04 0 002.46 12c1.27 4.06 5.06 7 9.54 7a9.8 9.8 0 005.06-1.39"/></svg>
                </button>
              </div>
            </label>

            <Transition name="shake">
              <p v-if="error" :key="errorKey" role="alert" class="flex items-center gap-2 text-sm text-rose-600 bg-rose-50 border border-rose-100 rounded-lg px-3 py-2">
                <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/></svg>
                {{ error }}
              </p>
            </Transition>

            <button type="submit" :disabled="loading" class="btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-60 disabled:hover:translate-y-0">
              <svg v-if="loading" class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3" class="opacity-25"/><path fill="currentColor" class="opacity-75" d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z"/></svg>
              {{ loading ? 'Memeriksa akun…' : 'Masuk ke dashboard' }}
            </button>

            <p class="text-[11px] text-center text-slate-400 leading-relaxed">
              Akses terbatas untuk sivitas FSTI ITK.<br />Belum punya akun? Hubungi pengelola SITRIA.
            </p>
          </form>
        </BorderGlow>
      </FadeContent>
    </section>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { supabase } from './lib/supabase.js'
import { prodiCount, jurusanList } from './data/prodi/index.js'
import Aurora from './components/vue-bits/Aurora.vue'
import BlurText from './components/vue-bits/BlurText.vue'
import RotatingText from './components/vue-bits/RotatingText.vue'
import ShinyText from './components/vue-bits/ShinyText.vue'
import Counter from './components/vue-bits/Counter.vue'
import BorderGlow from './components/vue-bits/BorderGlow.vue'
import DotGrid from './components/vue-bits/DotGrid.vue'
import FadeContent from './components/vue-bits/FadeContent.vue'

const baseUrl = import.meta.env.BASE_URL
const reduceMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const intro = 'SITRIA merangkum data SINTA, PDDIKTI, dan Repository ITK menjadi satu dashboard, supaya bahan akreditasi dan audit mutu tidak lagi dikumpulkan satu per satu.'

// Konten informatif (tidak sensitif — data asli baru dimuat setelah login)
const questions = [
  'Berapa publikasi Scopus Q1–Q2 prodi kita tahun ini?',
  'Siapa dosen yang paling pas membimbing topik ini?',
  'Dari mana saja dana hibah penelitian kita berasal?',
  'Topik riset apa yang sedang tumbuh di fakultas?',
]

const email = ref('')
const password = ref('')
const showPassword = ref(false)
const error = ref('')
const errorKey = ref(0)
const loading = ref(false)

async function submit() {
  loading.value = true
  error.value = ''
  const { error: err } = await supabase.auth.signInWithPassword({ email: email.value, password: password.value })
  loading.value = false
  if (err) {
    error.value = 'Email atau password salah.'
    errorKey.value++
    return
  }
  // main.js mendengarkan perubahan sesi dan me-reload halaman
}
</script>

<style scoped>
.shake-enter-active {
  animation: shake 0.4s ease;
}
@keyframes shake {
  0%, 100% { transform: translateX(0); }
  20%, 60% { transform: translateX(-6px); }
  40%, 80% { transform: translateX(6px); }
}
</style>
