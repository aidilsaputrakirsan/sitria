import { h } from 'vue'
import Icon from './Icon.vue'

/**
 * Bungkus ikon jadi komponen, untuk tempat yang menerima prop `icon`
 * (menu sidebar, TabNav/GooeyNav, KpiCard, kartu dashboard).
 *   import { icon } from '@/components/ui/icons'
 *   { label: 'Statistik', icon: icon('chart') }
 */
const cache = {}
export function icon(name) {
  if (!cache[name]) {
    const Comp = (_, { attrs }) => h(Icon, { ...attrs, name })
    Comp.displayName = `Icon-${name}`
    cache[name] = Comp
  }
  return cache[name]
}

export { Icon }
