<template>
  <figure class="my-3 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
    <div class="mb-3 flex items-start justify-between gap-3">
      <div class="min-w-0">
        <figcaption v-if="spec.title" class="text-sm font-bold text-slate-900">{{ spec.title }}</figcaption>
        <p v-if="spec.subtitle" class="text-xs text-slate-500">{{ spec.subtitle }}</p>
      </div>
      <button
        type="button"
        class="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
        @click="downloadPng"
      >
        <Icon name="download" class="h-3.5 w-3.5" /> Simpan PNG
      </button>
    </div>

    <div :class="isDoughnut ? 'mx-auto h-60 max-w-sm' : isHorizontal ? 'h-72' : 'h-64'">
      <Doughnut v-if="isDoughnut" ref="chartRef" :data="chartData" :options="chartOptions" />
      <Line v-else-if="chartType === 'line'" ref="chartRef" :data="chartData" :options="chartOptions" />
      <Bar v-else ref="chartRef" :data="chartData" :options="chartOptions" />
    </div>
  </figure>
</template>

<script setup>
import '../lib/chartDefaults.js'
import { computed, ref } from 'vue'
import { Bar, Line, Doughnut } from 'vue-chartjs'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js'
import { formatCurrencyShort, formatNumber } from '../utils/format.js'
import { safeFilename } from '../utils/exportExcel.js'
import { useTheme } from '../composables/useTheme.js'
import Icon from './ui/Icon.vue'

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, ArcElement, Title, Tooltip, Legend, Filler)

const props = defineProps({
  spec: { type: Object, required: true },
})

const { isDark } = useTheme()
const chartRef = ref(null)
const PALETTE = ['#2563eb', '#059669', '#7c3aed', '#d97706', '#e11d48', '#0891b2', '#4f46e5', '#64748b']

const chartType = computed(() => {
  const t = String(props.spec?.type || 'bar').toLowerCase()
  if (t === 'doughnut' || t === 'pie') return 'doughnut'
  if (t === 'line') return 'line'
  if (t === 'horizontalbar' || t === 'horizontal') return 'horizontalBar'
  return 'bar'
})
const isDoughnut = computed(() => chartType.value === 'doughnut')
const isHorizontal = computed(() => chartType.value === 'horizontalBar')

const unit = computed(() => {
  if (props.spec?.unit) return String(props.spec.unit).toLowerCase()
  const hint = `${props.spec?.title || ''} ${(props.spec?.datasets || []).map(d => d.label || '').join(' ')}`.toLowerCase()
  const vals = (props.spec?.datasets || []).flatMap(d => d.data || []).map(Number).filter(Number.isFinite)
  const max = Math.max(0, ...vals)
  if (/dana|pendanaan|hibah|\brp\b|rupiah/.test(hint) && max >= 1e5) return 'currency'
  if (/%|persen|cakupan|rasio.*%/.test(hint)) return 'percent'
  return 'number'
})

function fmtValue(v) {
  const n = Number(v) || 0
  if (unit.value === 'currency') return formatCurrencyShort(n)
  if (unit.value === 'percent') return `${n.toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`
  return Number.isInteger(n) ? formatNumber(n) : n.toLocaleString('id-ID', { maximumFractionDigits: 2 })
}

function fmtTick(v) {
  const n = Number(v) || 0
  if (unit.value === 'currency') {
    if (!n) return 'Rp 0'
    if (n >= 1e9) return `Rp ${(n / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 1 })} M`
    if (n >= 1e6) return `Rp ${(n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 0 })} Jt`
    return `Rp ${(n / 1e3).toLocaleString('id-ID', { maximumFractionDigits: 0 })} rb`
  }
  if (unit.value === 'percent') return `${n}%`
  return formatNumber(n)
}

const chartData = computed(() => {
  const labels = Array.isArray(props.spec?.labels) ? props.spec.labels.map(String) : []
  const rawDs = Array.isArray(props.spec?.datasets) ? props.spec.datasets : []

  if (isDoughnut.value) {
    const ds = rawDs[0] || { label: '', data: [] }
    return {
      labels,
      datasets: [{
        label: ds.label || props.spec?.title || '',
        data: (ds.data || []).map(x => Number(x) || 0),
        backgroundColor: labels.map((_, i) => PALETTE[i % PALETTE.length]),
        borderColor: isDark.value ? '#161b22' : '#ffffff',
        borderWidth: 3,
        borderRadius: 6,
        hoverOffset: 8,
      }],
    }
  }

  return {
    labels,
    datasets: rawDs.map((ds, i) => {
      const color = ds.color || PALETTE[i % PALETTE.length]
      if (chartType.value === 'line') {
        return {
          label: ds.label || `Seri ${i + 1}`,
          data: (ds.data || []).map(x => Number(x) || 0),
          borderColor: color,
          backgroundColor: `${color}22`,
          fill: rawDs.length <= 2,
          tension: 0.35,
          borderWidth: 2.5,
          pointRadius: 4,
          pointHoverRadius: 6,
          pointBackgroundColor: color,
          pointBorderColor: '#ffffff',
          pointBorderWidth: 2,
        }
      }
      return {
        label: ds.label || `Seri ${i + 1}`,
        data: (ds.data || []).map(x => Number(x) || 0),
        backgroundColor: `${color}dc`,
        hoverBackgroundColor: color,
        borderRadius: 8,
        maxBarThickness: 42,
      }
    }),
  }
})

const chartOptions = computed(() => {
  const dark = isDark.value
  const tickColor = dark ? '#8b949e' : '#475569'
  const gridColor = dark ? '#2a303c' : '#e2e8f0'
  const base = {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 550, easing: 'easeOutQuart' },
    plugins: {
      legend: {
        display: isDoughnut.value || (props.spec?.datasets?.length || 0) > 1,
        position: isDoughnut.value ? 'bottom' : 'top',
        labels: { boxWidth: 10, boxHeight: 10, usePointStyle: true, pointStyle: 'circle', color: dark ? '#c9d1d9' : '#475569', font: { size: 11, weight: '600' } },
      },
      tooltip: {
        backgroundColor: 'rgba(15, 23, 42, 0.94)',
        titleColor: '#f8fafc',
        bodyColor: '#e2e8f0',
        padding: 10,
        cornerRadius: 10,
        boxPadding: 4,
        callbacks: {
          label: (ctx) => {
            const raw = isHorizontal.value ? ctx.parsed.x : isDoughnut.value ? ctx.raw : ctx.parsed.y
            if (isDoughnut.value) {
              const total = (ctx.dataset.data || []).reduce((a, b) => a + b, 0) || 1
              const pct = ((raw / total) * 100).toFixed(1)
              return ` ${ctx.label}: ${fmtValue(raw)} (${pct}%)`
            }
            return ` ${ctx.dataset.label}: ${fmtValue(raw)}`
          },
        },
      },
    },
  }

  if (isDoughnut.value) {
    return { ...base, cutout: '62%' }
  }

  return {
    ...base,
    indexAxis: isHorizontal.value ? 'y' : 'x',
    interaction: { mode: 'index', intersect: false },
    scales: {
      x: {
        beginAtZero: isHorizontal.value,
        grid: { display: isHorizontal.value, color: gridColor },
        border: { display: false },
        ticks: {
          color: tickColor,
          font: { size: 11, weight: '500' },
          ...(isHorizontal.value ? { callback: fmtTick } : {}),
        },
      },
      y: {
        beginAtZero: !isHorizontal.value,
        grid: { display: !isHorizontal.value, color: gridColor },
        border: { display: false },
        ticks: {
          color: tickColor,
          font: { size: 11, weight: '500' },
          ...(!isHorizontal.value ? { callback: fmtTick } : {}),
        },
      },
    },
  }
})

function downloadPng() {
  const url = chartRef.value?.chart?.toBase64Image('image/png', 1)
  if (!url) return
  const a = document.createElement('a')
  a.href = url
  a.download = `${safeFilename(props.spec?.title || 'grafik-tria')}.png`
  a.click()
}
</script>
