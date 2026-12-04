<template>
  <span
    class="si-tile"
    :class="[`si-tile--${size}`, { 'is-solid': solid }]"
    :style="{ '--c': color }"
    aria-hidden="true"
  >
    <Icon v-if="name" :name="name" :stroke="strokeW" class="si-tile__icon" />
    <component :is="icon" v-else-if="icon" class="si-tile__icon" />
  </span>
</template>

<script setup>
import { computed } from 'vue'
import Icon from './Icon.vue'

/**
 * Wadah ikon berwarna: gradien halus dari warna aksen + cincin tipis.
 * `solid` = keadaan aktif (latar penuh, ikon putih).
 */
const props = defineProps({
  name: { type: String, default: '' },
  icon: { type: [Object, Function], default: null },
  color: { type: String, default: '#2563eb' },
  size: { type: String, default: 'md' }, // sm 32 · md 44 · lg 52 · xl 64
  solid: { type: Boolean, default: false },
})
const strokeW = computed(() => (props.size === 'sm' ? 1.9 : 1.75))
</script>

<style>
.si-tile {
  --c: #2563eb;
  position: relative;
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  color: var(--c);
  background:
    radial-gradient(120% 90% at 20% 0%, rgb(255 255 255 / .9), transparent 55%),
    linear-gradient(145deg, color-mix(in srgb, var(--c) 18%, white), color-mix(in srgb, var(--c) 7%, white));
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--c) 22%, transparent),
    0 1px 2px color-mix(in srgb, var(--c) 18%, transparent);
  transition: background .25s ease, box-shadow .25s ease, transform .3s cubic-bezier(.34, 1.56, .64, 1), color .2s ease;
}
.si-tile .si .t { fill-opacity: .24; }

.si-tile--sm { width: 2rem; height: 2rem; border-radius: .6rem; }
.si-tile--sm .si-tile__icon { width: 1.25rem; height: 1.25rem; }
.si-tile--md { width: 2.75rem; height: 2.75rem; border-radius: .85rem; }
.si-tile--md .si-tile__icon { width: 1.5rem; height: 1.5rem; }
.si-tile--lg { width: 3.25rem; height: 3.25rem; border-radius: 1rem; }
.si-tile--lg .si-tile__icon { width: 1.75rem; height: 1.75rem; }
.si-tile--xl { width: 4rem; height: 4rem; border-radius: 1.25rem; }
.si-tile--xl .si-tile__icon { width: 2.25rem; height: 2.25rem; }

/* Aktif: solid, ikon putih */
.si-tile.is-solid {
  color: #fff;
  background:
    radial-gradient(120% 90% at 20% 0%, rgb(255 255 255 / .28), transparent 60%),
    linear-gradient(145deg, color-mix(in srgb, var(--c) 82%, white), var(--c));
  box-shadow:
    inset 0 0 0 1px rgb(255 255 255 / .18),
    0 4px 10px -2px color-mix(in srgb, var(--c) 45%, transparent);
}
.si-tile.is-solid .si .t { fill-opacity: .3; }

@media (prefers-reduced-motion: no-preference) {
  :is(a, button, .group):is(:hover, :focus-visible) .si-tile { transform: translateY(-1px) scale(1.04); }
}
:is(a, button, .group):is(:hover, :focus-visible) .si-tile:not(.is-solid) {
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--c) 35%, transparent),
    0 4px 10px -3px color-mix(in srgb, var(--c) 35%, transparent);
}

html.dark .si-tile:not(.is-solid) {
  color: color-mix(in srgb, var(--c) 72%, white);
  background: linear-gradient(145deg, color-mix(in srgb, var(--c) 24%, #161b22), color-mix(in srgb, var(--c) 12%, #161b22));
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--c) 32%, transparent);
}
</style>
