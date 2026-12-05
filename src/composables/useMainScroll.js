// Status scroll area konten utama (#snap-main-container di DashboardLayout).
// Singleton: satu listener dipakai bersama layout (header auto-hide) & GlobalFilters.
import { ref } from 'vue'

const scrollTop = ref(0)
const progress = ref(0)
// true = bingkai atas (topbar + filter) disembunyikan di mobile saat scroll ke bawah
const chromeHidden = ref(false)

const HIDE_AFTER = 80 // px dari atas sebelum boleh disembunyikan
const DELTA = 8 // abaikan gerakan kecil/jitter

let el = null
let last = 0
let raf = 0
let users = 0

function update() {
  raf = 0
  const top = el.scrollTop
  const max = el.scrollHeight - el.clientHeight
  scrollTop.value = top
  progress.value = max > 0 ? Math.min(1, top / max) : 0
  if (top < HIDE_AFTER) chromeHidden.value = false
  else if (top - last > DELTA) chromeHidden.value = true
  else if (last - top > DELTA) chromeHidden.value = false
  else return // gerakan kecil: simpan titik acuan lama
  last = top
}
function onScroll() {
  if (!raf) raf = requestAnimationFrame(update)
}

export function useMainScroll() {
  function attach() {
    users++
    if (el) return
    el = document.getElementById('snap-main-container')
    if (!el) return
    last = el.scrollTop
    el.addEventListener('scroll', onScroll, { passive: true })
    update()
  }
  function detach() {
    if (--users > 0 || !el) return
    el.removeEventListener('scroll', onScroll)
    if (raf) cancelAnimationFrame(raf)
    el = null
    raf = 0
  }
  // Tampilkan lagi bingkai (mis. saat pindah halaman)
  function showChrome() {
    chromeHidden.value = false
  }
  return { scrollTop, progress, chromeHidden, attach, detach, showChrome }
}
