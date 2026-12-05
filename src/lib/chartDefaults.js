// Default Chart.js bersama untuk semua grafik SITRIA (cukup di-import sekali per komponen grafik:
// `import '../lib/chartDefaults.js'`). Opsi per grafik tetap bisa menimpa nilai di sini.
import { Chart, DoughnutController, PieController } from 'chart.js'
import { watch } from 'vue'
import { useBreakpoint } from '../composables/useBreakpoint.js'

const { isMobile } = useBreakpoint()

// Ramah sentuhan: tooltip muncul saat jari di dekat kolom/titik, tidak harus tepat mengenainya
Chart.defaults.interaction.mode = 'index'
Chart.defaults.interaction.intersect = false
// ...kecuali donat/pie: tooltip hanya saat irisan benar-benar disentuh
// (daftarkan controller dulu agar Chart.overrides.doughnut/pie pasti sudah ada)
Chart.register(DoughnutController, PieController)
for (const type of ['doughnut', 'pie']) {
  Chart.overrides[type].interaction = { mode: 'nearest', intersect: true }
}

// Label sumbu tidak dimiringkan; label yang tidak muat dilewati otomatis
Chart.defaults.scale.ticks.maxRotation = 0
Chart.defaults.scale.ticks.autoSkip = true
Chart.defaults.scale.ticks.autoSkipPadding = 8

watch(isMobile, mobile => {
  // Mobile: huruf sedikit lebih kecil & legend lebih ringkas agar area plot tidak habis
  Chart.defaults.font.size = mobile ? 11 : 12
  Chart.defaults.plugins.legend.labels.boxWidth = mobile ? 8 : 12
  Chart.defaults.plugins.legend.labels.padding = mobile ? 8 : 12
  Chart.defaults.plugins.tooltip.padding = mobile ? 8 : 10
}, { immediate: true })
