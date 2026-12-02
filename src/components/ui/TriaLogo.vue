<template>
  <!--
    Logo TRIA: tiga simpul = tridharma (cyan Pengajaran, biru Penelitian, hijau Pengabdian),
    dihubungkan garis lengkung (data lintas darma), titik terang di tengah = insight.
    state="thinking": simpul berdenyut bergiliran, data mengalir di garis, insight bersinar.
  -->
  <svg
    class="tria-logo"
    :class="{ 'is-thinking': thinking, 'is-plain': plain }"
    viewBox="0 0 48 48"
    :width="size"
    :height="size"
    role="img"
    :aria-label="label"
  >
    <defs>
      <linearGradient :id="`${uid}-bg`" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#7c3aed" />
        <stop offset="1" stop-color="#4338ca" />
      </linearGradient>
      <radialGradient :id="`${uid}-glow`" cx=".5" cy=".5" r=".5">
        <stop offset="0" stop-color="#fff" stop-opacity=".95" />
        <stop offset=".45" stop-color="#e9d5ff" stop-opacity=".55" />
        <stop offset="1" stop-color="#e9d5ff" stop-opacity="0" />
      </radialGradient>
    </defs>

    <!-- latar -->
    <rect v-if="!plain" width="48" height="48" rx="14" :fill="`url(#${uid}-bg)`" />
    <rect v-if="!plain" x=".75" y=".75" width="46.5" height="46.5" rx="13.25" fill="none" stroke="#fff" stroke-opacity=".14" stroke-width="1.5" />

    <!-- garis lengkung antar-darma -->
    <g fill="none" :stroke="plain ? 'currentColor' : '#fff'" stroke-width="2" stroke-linecap="round" class="links">
      <path class="link l1" d="M24 12.5 Q 13 17.5 12.5 31.5" />
      <path class="link l2" d="M12.5 31.5 Q 24 38.5 35.5 31.5" />
      <path class="link l3" d="M35.5 31.5 Q 35 17.5 24 12.5" />
    </g>

    <!-- insight di tengah -->
    <circle class="glow" cx="24" cy="25.5" r="8" :fill="`url(#${uid}-glow)`" />
    <path class="core" d="M24 21.6 L25.4 24.1 L27.9 25.5 L25.4 26.9 L24 29.4 L22.6 26.9 L20.1 25.5 L22.6 24.1 Z" :fill="plain ? 'currentColor' : '#fff'" />

    <!-- tiga darma -->
    <g :stroke="plain ? 'none' : '#fff'" stroke-width="1.6">
      <circle class="node n1" cx="24" cy="12.5" r="4.4" fill="#22d3ee" />
      <circle class="node n2" cx="12.5" cy="31.5" r="4.4" fill="#60a5fa" />
      <circle class="node n3" cx="35.5" cy="31.5" r="4.4" fill="#34d399" />
    </g>
  </svg>
</template>

<script setup>
const props = defineProps({
  size: { type: [Number, String], default: 32 },
  thinking: { type: Boolean, default: false },
  plain: { type: Boolean, default: false }, // tanpa latar (untuk tempat kecil di atas warna lain)
  label: { type: String, default: 'TRIA' },
})
const uid = `tria-${Math.random().toString(36).slice(2, 8)}`
</script>

<style scoped>
.tria-logo { display: inline-block; flex-shrink: 0; overflow: visible; }
.link { stroke-opacity: .5; }
.is-plain .link { stroke-opacity: .55; }
.glow { opacity: .55; transform-origin: 24px 25.5px; }
.is-plain .glow { display: none; }
.node, .core { transform-box: fill-box; transform-origin: center; }

@media (prefers-reduced-motion: no-preference) {
  .tria-logo { transition: transform .35s cubic-bezier(.34, 1.56, .64, 1); }
  :is(a, button, .group):hover > .tria-logo:not(.is-thinking),
  :is(a, button, .group):hover .tria-logo:not(.is-thinking) .core { transform: rotate(45deg); }

  .is-thinking .node { animation: node 1.5s ease-in-out infinite; }
  .is-thinking .n2 { animation-delay: .5s; }
  .is-thinking .n3 { animation-delay: 1s; }
  .is-thinking .link { stroke-opacity: .9; stroke-dasharray: 3 4; animation: flow .9s linear infinite; }
  .is-thinking .glow { animation: glow 1.5s ease-in-out infinite; }
  .is-thinking .core { animation: spin 3s linear infinite; }
}

@keyframes node { 0%, 100% { transform: scale(1); } 30% { transform: scale(1.28); } }
@keyframes flow { to { stroke-dashoffset: -14; } }
@keyframes glow { 0%, 100% { opacity: .45; transform: scale(.9); } 50% { opacity: 1; transform: scale(1.2); } }
@keyframes spin { to { transform: rotate(360deg); } }
</style>
