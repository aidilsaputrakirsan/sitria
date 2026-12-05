// Satu sumber kebenaran untuk breakpoint di JS (selaras dengan Tailwind: md = 768px).
// Pakai ini, bukan window.innerWidth / matchMedia sendiri.
import { useMediaQuery } from '@vueuse/core'

const isMobile = useMediaQuery('(max-width: 767.98px)')
// di bawah lg (1024px): layout dua kolom `lg:grid-cols-*` sudah bertumpuk
const isBelowLg = useMediaQuery('(max-width: 1023.98px)')

export function useBreakpoint() {
  return { isMobile, isBelowLg }
}
