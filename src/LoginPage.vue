<template>
  <div class="min-h-screen flex items-center justify-center p-4 bg-slate-50">
    <form @submit.prevent="submit" class="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-sm p-8 space-y-5">
      <div class="flex items-center gap-3">
        <img :src="`${baseUrl}images/logoSITRIA.png`" alt="SITRIA" class="w-11 h-11 object-contain" />
        <div>
          <h1 class="font-black text-lg text-slate-800 leading-tight">SITRIA · FSTI</h1>
          <p class="text-xs text-slate-400">Masuk untuk melihat dashboard</p>
        </div>
      </div>

      <label class="block">
        <span class="text-xs font-semibold text-slate-500">Email</span>
        <input v-model="email" type="email" required autocomplete="username" class="input-field mt-1" />
      </label>
      <label class="block">
        <span class="text-xs font-semibold text-slate-500">Password</span>
        <input v-model="password" type="password" required autocomplete="current-password" class="input-field mt-1" />
      </label>

      <p v-if="error" class="text-sm text-rose-600">{{ error }}</p>

      <button type="submit" :disabled="loading" class="btn-primary w-full disabled:opacity-60">
        {{ loading ? 'Memproses…' : 'Masuk' }}
      </button>
    </form>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { supabase } from './lib/supabase.js'

const baseUrl = import.meta.env.BASE_URL
const email = ref('')
const password = ref('')
const error = ref('')
const loading = ref(false)

async function submit() {
  loading.value = true
  error.value = ''
  const { error: err } = await supabase.auth.signInWithPassword({ email: email.value, password: password.value })
  loading.value = false
  if (err) {
    error.value = 'Email atau password salah.'
    return
  }
  // main.js mendengarkan perubahan sesi dan me-reload halaman
}
</script>
