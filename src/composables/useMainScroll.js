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
let lastHeight = 0
let lockUntil = 0
let raf = 0
let users = 0

const TRANSITION_MS = 320 // sedikit di atas durasi animasi .chrome di DashboardLayout

function update() {
  raf = 0
  const top = el.scrollTop
  const height = el.clientHeight
  const max = el.scrollHeight - height
  scrollTop.value = top
  progress.value = max > 0 ? Math.min(1, Math.max(0, top / max)) : 0

  // Perubahan scrollTop akibat bingkai menyusut/muncul (tinggi scroller berubah → browser
  // menggeser posisi) BUKAN gerakan pengguna. Tanpa pengaman ini, di dasar halaman terjadi
  // loop: sembunyi → scroller memanjang → posisi terpotong mundur → dianggap scroll ke atas
  // → muncul → ... (layar goyang).
  const layoutShift = height !== lastHeight
  lastHeight = height
  if (layoutShift || performance.now() < lockUntil) { last = top; return }
  // Rubber-band iOS (di luar rentang) diabaikan
  if (top < 0 || top > max) return

  let next = chromeHidden.value
  if (top < HIDE_AFTER) next = false
  else if (top - last > DELTA) next = true
  // Di dasar halaman jangan memunculkan bingkai (sumber loop di atas)
  else if (last - top > DELTA && max - top > DELTA * 2) next = false
  else if (Math.abs(top - last) <= DELTA) return // gerakan kecil: simpan titik acuan lama

  if (next !== chromeHidden.value) {
    chromeHidden.value = next
    lockUntil = performance.now() + TRANSITION_MS
  }
  last = top
}
function onScroll() {
  if (!raf) raf = requestAnimationFrame(update)
}

// Elemen scroller utama, untuk aksi langsung (mis. scrollTo ke jawaban terbaru di TRIA)
export function getScroller() {
  return document.getElementById('snap-main-container')
}

export function useMainScroll() {
  function attach() {
    users++
    if (el) return
    el = getScroller()
    if (!el) return
    last = el.scrollTop
    lastHeight = el.clientHeight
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
