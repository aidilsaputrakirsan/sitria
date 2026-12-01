import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
import LoginPage from './LoginPage.vue'
import router from './router'
import { supabase } from './lib/supabase.js'
import { loadData } from './data/prodi/index.js'

async function start() {
  const { data: { session } } = await supabase.auth.getSession()

  // Login / logout → muat ulang supaya data dimuat (atau dibersihkan) dari awal
  supabase.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_IN' && !session) location.reload()
    if (event === 'SIGNED_OUT') location.reload()
  })

  if (!session) {
    createApp(LoginPage).mount('#app')
    return
  }

  try {
    await loadData()
  } catch (e) {
    console.error(e)
    document.getElementById('app').innerHTML =
      '<p style="padding:2rem;font-family:sans-serif">Gagal memuat data. Coba muat ulang halaman.</p>'
    return
  }

  createApp(App).use(router).mount('#app')
}

start()
