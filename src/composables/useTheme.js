// Tema SITRIA: mengikuti tema bawaan perangkat (OS) secara otomatis bila user belum memilih manual.
// Toggle tetap 2 mode sederhana: Terang / Gelap.
import { ref } from 'vue'

const STORE_KEY = 'sitria-theme'
const isDark = ref(
  typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
)

function applyDom(dark) {
  isDark.value = !!dark
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', isDark.value)
    document.documentElement.style.colorScheme = isDark.value ? 'dark' : 'light'
  }
}

function setTheme(dark) {
  applyDom(dark)
  try {
    localStorage.setItem(STORE_KEY, isDark.value ? 'dark' : 'light')
  } catch { /* ignore storage errors */ }
}

// Ikuti perubahan tema perangkat secara live selama user belum menekan toggle manual
if (typeof window !== 'undefined' && window.matchMedia) {
  const mq = window.matchMedia('(prefers-color-scheme: dark)')
  const onChange = (e) => {
    try {
      if (!localStorage.getItem(STORE_KEY)) applyDom(e.matches)
    } catch {
      applyDom(e.matches)
    }
  }
  mq.addEventListener?.('change', onChange)
}

export function useTheme() {
  return {
    isDark,
    setDark: (v) => setTheme(v),
    toggleTheme: () => setTheme(!isDark.value),
  }
}
