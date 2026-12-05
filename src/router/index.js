
import { createRouter, createWebHistory } from 'vue-router'
import { FILTER_KEYS } from '../composables/useFilters.js'

const DashboardView = () => import('../views/DashboardView.vue')
const PengajaranView = () => import('../views/PengajaranView.vue')
const RisetKaryaView = () => import('../views/RisetKaryaView.vue')
const PengabdianView = () => import('../views/PengabdianView.vue')
const SdmPakarView = () => import('../views/SdmPakarView.vue')
const FundingView = () => import('../views/FundingView.vue')
const DosenListView = () => import('../views/DosenListView.vue')
const DosenProfileView = () => import('../views/DosenProfileView.vue')
const SumberDataView = () => import('../views/SumberDataView.vue')
const AsistenView = () => import('../views/AsistenView.vue')
const RoadmapView = () => import('../views/RoadmapView.vue')

// Tab "Pemetaan Roadmap" dulu ada di Penelitian & Pengabdian; kini di menu Roadmap FSTI.
const toRoadmapMapping = jenis => to => (to.query.tab === 'pemetaan'
  ? { path: '/roadmap', query: { ...to.query, tab: 'pemetaan', ...(jenis ? { jenis } : {}) } }
  : true)

const routes = [
  {
    path: '/',
    redirect: '/dashboard'
  },
  {
    path: '/dashboard',
    name: 'Dashboard',
    component: DashboardView,
    meta: { title: 'Ringkasan', filters: ['scope', 'periode'] }
  },
  {
    path: '/roadmap',
    name: 'Roadmap',
    component: RoadmapView,
    meta: { title: 'Roadmap FSTI', filters: ['scope', 'periode'] }
  },
  {
    path: '/pengajaran',
    name: 'Pengajaran',
    component: PengajaranView,
    meta: { title: 'Pengajaran', filters: ['scope'] }
  },
  {
    path: '/penelitian',
    name: 'Penelitian',
    component: RisetKaryaView,
    beforeEnter: toRoadmapMapping(),
    meta: { title: 'Penelitian', filters: ['scope', 'periode'] }
  },
  {
    path: '/pengabdian',
    name: 'Pengabdian',
    component: PengabdianView,
    beforeEnter: toRoadmapMapping('pkm'),
    meta: { title: 'Pengabdian', filters: ['scope', 'periode'] }
  },
  {
    path: '/sdm-pakar',
    name: 'SdmPakar',
    component: SdmPakarView,
    beforeEnter: to => (to.query.tab === 'pakar' ? { path: '/dosen', query: { ...to.query, tab: 'pakar' } } : true),
    meta: { title: 'Akreditasi & Mutu', filters: ['scope', 'periode'] }
  },
  {
    path: '/dosen',
    name: 'Dosen',
    component: DosenListView,
    meta: { title: 'Dosen & Pakar', filters: ['scope', 'periode'] }
  },
  {
    path: '/dosen/:sintaId',
    name: 'DosenProfil',
    component: DosenProfileView,
    meta: { title: 'Profil Dosen', filters: ['periode'] }
  },
  {
    path: '/funding',
    name: 'Funding',
    component: FundingView,
    meta: { title: 'Pendanaan', filters: ['scope', 'periode'] }
  },
  {
    path: '/tria',
    name: 'Asisten',
    component: AsistenView,
    // chat: tampilan layar penuh ala aplikasi chat di mobile (header khusus, tanpa navigasi bawah)
    meta: { title: 'TRIA', filters: ['scope', 'periode'], chat: true }
  },
  { path: '/asisten', redirect: to => ({ path: '/tria', query: to.query }) }, // alamat lama
  {
    path: '/sumber-data',
    name: 'SumberData',
    component: SumberDataView,
    meta: { title: 'Sumber Data', filters: [] }
  },
]

const router = createRouter({
  // BASE_URL mengikuti `base` di vite.config.js ('/' saat dev, '/sitria/' saat build)
  history: createWebHistory(import.meta.env.BASE_URL),
  routes
})

// Filter global (prodi & periode) ikut terbawa saat pindah menu.
router.beforeEach((to, from) => {
  if (to.path !== from.path) {
    const carry = {}
    for (const k of FILTER_KEYS) {
      if (from.query[k] !== undefined && to.query[k] === undefined) carry[k] = from.query[k]
    }
    if (Object.keys(carry).length) return { ...to, query: { ...to.query, ...carry } }
  }
  document.title = `${to.meta.title} - SITRIA`
})

export default router
