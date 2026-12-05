import { createApp } from 'vue'
import './style.css'
// App & LoginPage dimuat dinamis: pengguna yang sudah login tidak mengunduh animasi halaman login
// (motion-v, Aurora, dll.), dan halaman login tidak mengunduh dashboard.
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
    const { default: LoginPage } = await import('./LoginPage.vue')
    createApp(LoginPage).mount('#app')
    return
  }

  // Unduh kode dashboard bersamaan dengan data, bukan berurutan
  const appModules = Promise.all([import('./App.vue'), import('./router')])
  appModules.catch(() => {}) // hindari 'unhandled rejection' bila loadData gagal duluan
  try {
    await loadData()
  } catch (e) {
    console.error(e)
    document.getElementById('app').innerHTML =
      '<p style="padding:2rem;font-family:sans-serif">Gagal memuat data. Coba muat ulang halaman.</p>'
    return
  }

  const [{ default: App }, { default: router }] = await appModules
  createApp(App).use(router).mount('#app')
}

start()
