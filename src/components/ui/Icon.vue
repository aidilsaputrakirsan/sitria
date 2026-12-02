<template>
  <svg
    class="si"
    :class="`si-${name}`"
    viewBox="0 0 24 24"
    width="1em"
    height="1em"
    fill="none"
    stroke="currentColor"
    :stroke-width="stroke"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
    v-html="body"
  />
</template>

<script>
/**
 * Set ikon SITRIA: grid 24px, stroke 1.75, gaya duotone.
 *  - .t  = lapisan aksen (isi currentColor transparan), ikut warna teks
 *  - .f  = titik/aksen solid
 *  - kelas lain (.m-*) = bagian yang bergerak saat elemen induk di-hover
 * Mikro-animasi dipicu oleh hover/fokus pada a, button, summary, .group,
 * dan dimatikan otomatis bila prefers-reduced-motion aktif.
 */
export const ICONS = {
  // ——— Navigasi utama ———
  dashboard: `
    <rect class="t m-a" x="3.5" y="3.5" width="7.5" height="9.5" rx="2"/>
    <rect class="m-a" x="3.5" y="3.5" width="7.5" height="9.5" rx="2"/>
    <rect class="m-b" x="13" y="3.5" width="7.5" height="5.5" rx="2"/>
    <rect class="m-c" x="3.5" y="15" width="7.5" height="5.5" rx="2"/>
    <rect class="m-d" x="13" y="11" width="7.5" height="9.5" rx="2"/>`,
  teaching: `
    <path class="t" d="M2.5 9.5 12 5l9.5 4.5L12 14z"/>
    <path d="M2.5 9.5 12 5l9.5 4.5L12 14z"/>
    <path d="M6.5 12v4.2c0 1.5 2.5 2.8 5.5 2.8s5.5-1.3 5.5-2.8V12"/>
    <g class="m-swing"><path d="M21.5 9.5v5"/><circle class="f" cx="21.5" cy="15.6" r="1.1"/></g>`,
  book: `
    <path class="t m-page" d="M12 6.8c1.8-1.4 4.3-2 7.5-2v12.8c-3.2 0-5.7.6-7.5 2z"/>
    <path d="M12 6.8C10.2 5.4 7.7 4.8 4.5 4.8v12.8c3.2 0 5.7.6 7.5 2 1.8-1.4 4.3-2 7.5-2V4.8c-3.2 0-5.7.6-7.5 2z"/>
    <path d="M12 6.8v12.8"/>
    <path class="m-line" d="M7 9.2c1 0 2 .2 2.8.6M7 12.4c1 0 2 .2 2.8.6"/>`,
  research: `
    <path class="t" d="M7.3 14h9.4l2.6 4.3a1.6 1.6 0 0 1-1.4 2.4H6.1a1.6 1.6 0 0 1-1.4-2.4z"/>
    <path d="M9 3.3h6M10 3.3v6L4.7 18.3a1.6 1.6 0 0 0 1.4 2.4h11.8a1.6 1.6 0 0 0 1.4-2.4L14 9.3v-6"/>
    <circle class="f m-bub1" cx="10.3" cy="17.4" r=".95"/>
    <circle class="f m-bub2" cx="13.6" cy="16.2" r=".7"/>`,
  community: `
    <circle class="t" cx="12" cy="8" r="3.2"/>
    <circle cx="12" cy="8" r="3.2"/>
    <path d="M6.6 20a5.4 5.4 0 0 1 10.8 0"/>
    <g class="m-left"><circle cx="5" cy="10.3" r="2.1"/><path d="M1.8 18a3.6 3.6 0 0 1 4-3.5"/></g>
    <g class="m-right"><circle cx="19" cy="10.3" r="2.1"/><path d="M22.2 18a3.6 3.6 0 0 0-4-3.5"/></g>`,
  idcard: `
    <rect class="t" x="2.8" y="5" width="18.4" height="14" rx="2.6"/>
    <rect x="2.8" y="5" width="18.4" height="14" rx="2.6"/>
    <circle cx="8.8" cy="10.8" r="2.1"/>
    <path d="M5.6 16a3.4 3.4 0 0 1 6.4 0"/>
    <path class="m-line" d="M14.5 10h3.8"/><path class="m-line2" d="M14.5 13.6h2.4"/>`,
  expert: `
    <g class="m-lens">
      <circle class="t" cx="10.5" cy="10.5" r="6.5"/>
      <circle cx="10.5" cy="10.5" r="6.5"/>
      <path d="m15.3 15.3 5.2 5.2"/>
    </g>
    <path class="f m-spark" stroke="none" d="m10.5 7 .95 2.55L14 10.5l-2.55.95L10.5 14l-.95-2.55L7 10.5l2.55-.95z"/>`,
  funding: `
    <ellipse class="t" cx="9" cy="6.5" rx="6" ry="2.6"/>
    <ellipse cx="9" cy="6.5" rx="6" ry="2.6"/>
    <path d="M3 6.5v4.8c0 1.4 2.7 2.6 6 2.6s6-1.2 6-2.6V6.5"/>
    <path d="M3 11.3v4.8c0 1.4 2.7 2.6 6 2.6.9 0 1.8-.1 2.6-.3"/>
    <g class="m-up"><path d="M18.5 20.5v-7"/><path d="m15.7 16.3 2.8-2.8 2.8 2.8"/></g>`,

  // ——— Tab & konten ———
  chart: `
    <path d="M3.5 20.5h17"/>
    <rect class="t m-bar1" x="5" y="12" width="3" height="5.5" rx="1"/>
    <rect class="m-bar1" x="5" y="12" width="3" height="5.5" rx="1"/>
    <rect class="t m-bar2" x="10.5" y="6" width="3" height="11.5" rx="1"/>
    <rect class="m-bar2" x="10.5" y="6" width="3" height="11.5" rx="1"/>
    <rect class="t m-bar3" x="16" y="9" width="3" height="8.5" rx="1"/>
    <rect class="m-bar3" x="16" y="9" width="3" height="8.5" rx="1"/>`,
  gallery: `
    <path class="m-back" d="M7 3.5h10.5a3 3 0 0 1 3 3V15"/>
    <rect class="t" x="3.5" y="7" width="14" height="13.5" rx="2.4"/>
    <rect x="3.5" y="7" width="14" height="13.5" rx="2.4"/>
    <path d="m3.8 17.5 4-3.8 3 2.7 2.2-2 4.2 3.8"/>
    <circle class="f m-sun" cx="12.6" cy="11" r="1.3"/>`,
  roadmap: `
    <circle class="t" cx="6" cy="18" r="2.3"/>
    <circle cx="6" cy="18" r="2.3"/>
    <path class="m-route" d="M8.3 18h5.2a3 3 0 0 0 0-6h-3a3 3 0 0 1 0-6h1.8" stroke-dasharray="2.2 2.4"/>
    <g class="m-pin">
      <path class="t" d="M18 11.2s-3.6-3-3.6-5.6a3.6 3.6 0 0 1 7.2 0c0 2.6-3.6 5.6-3.6 5.6z"/>
      <path d="M18 11.2s-3.6-3-3.6-5.6a3.6 3.6 0 0 1 7.2 0c0 2.6-3.6 5.6-3.6 5.6z"/>
      <circle class="f" cx="18" cy="5.6" r="1"/>
    </g>`,
  target: `
    <circle cx="11" cy="13" r="8"/>
    <circle class="t" cx="11" cy="13" r="4.4"/>
    <circle cx="11" cy="13" r="4.4"/>
    <circle class="f" cx="11" cy="13" r="1.4"/>
    <g class="m-dart"><path d="M11 13 20.5 3.5"/><path d="M17 3.5h3.5V7"/></g>`,
  document: `
    <path class="t" d="M14 3.5v4a1 1 0 0 0 1 1h4z"/>
    <path d="M14 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8.5z"/>
    <path d="M14 3.5v4a1 1 0 0 0 1 1h4"/>
    <path class="m-write" d="M8.5 12.5h7"/><path class="m-write2" d="M8.5 16h4.5"/>`,
  graduation: `
    <path class="t" d="M2.5 9.5 12 5l9.5 4.5L12 14z"/>
    <path d="M2.5 9.5 12 5l9.5 4.5L12 14z"/>
    <path d="M6.5 12v4.2c0 1.5 2.5 2.8 5.5 2.8s5.5-1.3 5.5-2.8V12"/>
    <path d="M21.5 9.5v5"/>`,
  sparkle: `
    <path class="t m-star" d="M10 3.5 11.6 8a3 3 0 0 0 1.9 1.9L18 11.5l-4.5 1.6a3 3 0 0 0-1.9 1.9L10 19.5 8.4 15a3 3 0 0 0-1.9-1.9L2 11.5l4.5-1.6A3 3 0 0 0 8.4 8z"/>
    <path class="m-star" d="M10 3.5 11.6 8a3 3 0 0 0 1.9 1.9L18 11.5l-4.5 1.6a3 3 0 0 0-1.9 1.9L10 19.5 8.4 15a3 3 0 0 0-1.9-1.9L2 11.5l4.5-1.6A3 3 0 0 0 8.4 8z"/>
    <path class="m-mini" d="M18.5 2.5v4M16.5 4.5h4"/>`,
  user: `
    <circle class="t" cx="12" cy="8.5" r="3.8"/>
    <circle cx="12" cy="8.5" r="3.8"/>
    <path d="M4.8 20.2a7.2 7.2 0 0 1 14.4 0"/>`,
  empty: `
    <path class="t" d="M3.5 13.5h4.2l1.6 2.5h5.4l1.6-2.5h4.2v4.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>
    <path d="M3.5 13.5 6 6a2 2 0 0 1 1.9-1.4h8.2A2 2 0 0 1 18 6l2.5 7.5V18a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>
    <path d="M3.5 13.5h4.2l1.6 2.5h5.4l1.6-2.5h4.2"/>`,

  // ——— Utilitas ———
  search: `
    <g class="m-lens">
      <circle class="t" cx="10.8" cy="10.8" r="6.3"/>
      <circle cx="10.8" cy="10.8" r="6.3"/>
      <path d="m15.5 15.5 4.8 4.8"/>
      <path class="m-glint" d="M8 9.2a3 3 0 0 1 2.6-1.8"/>
    </g>`,
  download: `
    <g class="m-drop"><path d="M12 3.8v10.7"/><path d="m7.8 10.5 4.2 4.2 4.2-4.2"/></g>
    <path class="t" d="M4 16.5v1.8A2.2 2.2 0 0 0 6.2 20.5h11.6a2.2 2.2 0 0 0 2.2-2.2v-1.8z"/>
    <path d="M4 16.5v1.8A2.2 2.2 0 0 0 6.2 20.5h11.6a2.2 2.2 0 0 0 2.2-2.2v-1.8"/>`,
  spinner: `
    <circle cx="12" cy="12" r="8.5" opacity=".2"/>
    <path class="m-spin" d="M20.5 12A8.5 8.5 0 0 0 12 3.5"/>`,
  link: `
    <g class="m-link">
      <path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1.2 1.2"/>
      <path d="M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1.2-1.2"/>
    </g>`,
  check: `<path class="m-check" d="m5 12.5 4.5 4.5L19 7.5" pathLength="1"/>`,
  close: `<g class="m-close"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></g>`,
  menu: `<path d="M4 7h16"/><path class="m-mid" d="M4 12h11"/><path d="M4 17h16"/>`,
  'chevron-down': `<path class="m-down" d="m6.5 9.5 5.5 5.5 5.5-5.5"/>`,
  'chevron-right': `<path class="m-right-nudge" d="m9.5 6.5 5.5 5.5-5.5 5.5"/>`,
  'chevron-left': `<path class="m-left-nudge" d="m14.5 6.5-5.5 5.5 5.5 5.5"/>`,
  'arrow-right': `<g class="m-right-nudge"><path d="M4.5 12h14"/><path d="m13 6.5 5.5 5.5-5.5 5.5"/></g>`,
  external: `
    <path d="M18 13.5v4a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 4 17.5v-9A2.5 2.5 0 0 1 6.5 6H10.5"/>
    <g class="m-out"><path d="M14 4h6v6"/><path d="M20 4 11 13"/></g>`,
  mail: `
    <rect class="t" x="3" y="5" width="18" height="14" rx="2.5"/>
    <rect x="3" y="5" width="18" height="14" rx="2.5"/>
    <path class="m-flap" d="m3.6 7 8.4 6 8.4-6"/>`,
  lock: `
    <rect class="t" x="4.5" y="10.5" width="15" height="10" rx="2.5"/>
    <rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/>
    <path class="m-shackle" d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>
    <path d="M12 14.5v2.2"/>`,
  eye: `
    <path class="t" d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/>
    <circle class="m-pupil" cx="12" cy="12" r="3"/>`,
  'eye-off': `
    <path d="M10.6 5.6c.5-.1.9-.1 1.4-.1 6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-2.6 3.4M6.6 6.6C4 8.3 2.5 12 2.5 12S6 18.5 12 18.5c1.9 0 3.6-.6 5-1.5"/>
    <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>
    <path d="m3.5 3.5 17 17"/>`,
  alert: `
    <path class="t" d="M10.3 4.2 2.8 17.3A2 2 0 0 0 4.5 20.3h15a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z"/>
    <path d="M10.3 4.2 2.8 17.3A2 2 0 0 0 4.5 20.3h15a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z"/>
    <path class="m-bang" d="M12 9.5v4"/><circle class="f m-bang" cx="12" cy="16.6" r=".9" stroke="none"/>`,
  info: `
    <circle class="t" cx="12" cy="12" r="9"/>
    <circle cx="12" cy="12" r="9"/>
    <path d="M12 11v5.5"/><circle class="f m-dot" cx="12" cy="7.7" r="1" stroke="none"/>`,

  // ——— Filter global ———
  building: `
    <path class="t" d="M4 9.5 12 4.5l8 5z"/>
    <path d="M3.5 9.5 12 4.5l8.5 5"/>
    <path d="M3.5 20.5h17"/>
    <path class="m-col1" d="M6.5 11.5v6.5"/><path class="m-col2" d="M10.5 11.5v6.5"/>
    <path class="m-col2" d="M13.5 11.5v6.5"/><path class="m-col1" d="M17.5 11.5v6.5"/>`,
  layers: `
    <path class="t m-top" d="M12 3.8 20.5 8 12 12.2 3.5 8z"/>
    <path class="m-top" d="M12 3.8 20.5 8 12 12.2 3.5 8z"/>
    <path d="m3.5 12 8.5 4.2 8.5-4.2"/>
    <path class="m-bottom" d="m3.5 16 8.5 4.2 8.5-4.2"/>`,
  calendar: `
    <rect class="t" x="3.5" y="5" width="17" height="15.5" rx="2.6"/>
    <rect x="3.5" y="5" width="17" height="15.5" rx="2.6"/>
    <path d="M3.5 9.8h17"/>
    <path class="m-ring" d="M8 3.2v3.6M16 3.2v3.6"/>
    <rect class="f m-day" x="7" y="13" width="3.2" height="3.2" rx=".8" stroke="none"/>`,
  reset: `
    <g class="m-reset">
      <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/>
      <path d="M4.2 3.8v3.6h3.6"/>
    </g>`,

  // ——— TRIA (asisten AI) ———
  tria: `
    <path class="t" d="M12 4.8 Q 6.4 7.4 6.2 16.6 Q 12 20 17.8 16.6 Q 17.6 7.4 12 4.8z"/>
    <path class="m-flowline" d="M12 4.8 Q 6.4 7.4 6.2 16.6 M6.2 16.6 Q 12 20 17.8 16.6 M17.8 16.6 Q 17.6 7.4 12 4.8" stroke-opacity=".55"/>
    <path class="f m-core" stroke="none" d="m12 10.4.8 1.5 1.5.8-1.5.8-.8 1.5-.8-1.5-1.5-.8 1.5-.8z"/>
    <circle class="m-n1" cx="12" cy="4.8" r="2.3" fill="var(--si-bg, #fff)"/>
    <circle class="m-n2" cx="6.2" cy="16.6" r="2.3" fill="var(--si-bg, #fff)"/>
    <circle class="m-n3" cx="17.8" cy="16.6" r="2.3" fill="var(--si-bg, #fff)"/>`,
  'arrow-up': `<g class="m-lift"><path d="M12 19.5V5"/><path d="m6 11 6-6 6 6"/></g>`,
  stop: `<rect class="f" x="7" y="7" width="10" height="10" rx="2" stroke="none"/>`,
  copy: `
    <rect class="t" x="8.5" y="8.5" width="12" height="12" rx="2.4"/>
    <rect x="8.5" y="8.5" width="12" height="12" rx="2.4"/>
    <path class="m-back" d="M15.5 8.5V6A2.5 2.5 0 0 0 13 3.5H6A2.5 2.5 0 0 0 3.5 6v7A2.5 2.5 0 0 0 6 15.5h2.5"/>`,
  plus: `<g class="m-close"><path d="M12 5v14"/><path d="M5 12h14"/></g>`,
  brain: `
    <path class="t" d="M12 5.5a3 3 0 0 0-5.6-1.4A3 3 0 0 0 3.8 8a3.2 3.2 0 0 0 .4 5.6A3.2 3.2 0 0 0 7 18.5a3 3 0 0 0 5 1.5z"/>
    <path d="M12 5.5a3 3 0 0 0-5.6-1.4A3 3 0 0 0 3.8 8a3.2 3.2 0 0 0 .4 5.6A3.2 3.2 0 0 0 7 18.5a3 3 0 0 0 5 1.5z"/>
    <path d="M12 5.5a3 3 0 0 1 5.6-1.4A3 3 0 0 1 20.2 8a3.2 3.2 0 0 1-.4 5.6 3.2 3.2 0 0 1-2.8 4.9 3 3 0 0 1-5 1.5z"/>
    <path d="M12 5.5V20"/>
    <path class="m-spark" d="M8 10.5c1 0 1.8.6 2 1.5M16 10.5c-1 0-1.8.6-2 1.5"/>`,
}

export default {
  name: 'SiIcon',
  props: {
    name: { type: String, required: true },
    stroke: { type: [Number, String], default: 1.75 },
  },
  computed: {
    body() {
      return ICONS[this.name] ?? ''
    },
  },
}
</script>

<style>
/* ——— Dasar ——— */
.si { display: inline-block; flex-shrink: 0; overflow: visible; vertical-align: middle; }
.si .t { fill: currentColor; fill-opacity: .2; stroke: none; transition: fill-opacity .25s ease; }
.si .f { fill: currentColor; }
.si [class*='m-'] { transform-box: fill-box; transform-origin: center; transition: transform .35s cubic-bezier(.34, 1.56, .64, 1), opacity .25s ease; }

/* Aksen sedikit lebih kuat saat aktif / di-hover */
:is(a, button, summary, [role='tab'], .group):is(:hover, :focus-visible) .si .t,
[aria-current='page'] .si .t { fill-opacity: .32; }

/* ——— Pemicu hover: elemen interaktif atau .group ——— */
@media (prefers-reduced-motion: no-preference) {
  /* dashboard: ubin bergeser halus */
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-a { transform: translate(-.6px, -.6px); }
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-b { transform: translate(.6px, -.6px); }
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-c { transform: translate(-.6px, .6px); }
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-d { transform: translate(.6px, .6px); }
  /* toga: rumbai berayun */
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-swing { transform-origin: 21.5px 9.5px; transform-box: view-box; animation: si-swing .9s ease-in-out; }
  /* buku: halaman terangkat */
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-page { transform-origin: left center; transform: scaleX(.86); }
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-line { transform: translateX(.6px); }
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-line2 { transform: translateX(1.4px); }
  /* labu: gelembung naik */
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-bub1 { animation: si-bubble 1.1s ease-out infinite; }
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-bub2 { animation: si-bubble 1.1s .35s ease-out infinite; }
  /* komunitas: merapat */
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-left { transform: translateX(.9px); }
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-right { transform: translateX(-.9px); }
  /* lensa */
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-lens { transform-origin: 10.5px 10.5px; transform-box: view-box; transform: rotate(-12deg) scale(1.04); }
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-spark { transform: rotate(45deg) scale(1.1); }
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-glint { opacity: .3; }
  /* dana: panah naik */
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-up { transform: translateY(-1.5px); }
  /* grafik: batang tumbuh bergantian */
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-bar1 { transform-origin: bottom; animation: si-grow .6s ease-out; }
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-bar2 { transform-origin: bottom; animation: si-grow .6s .08s ease-out both; }
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-bar3 { transform-origin: bottom; animation: si-grow .6s .16s ease-out both; }
  /* galeri */
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-back { transform: translate(.8px, -.8px); }
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-sun { transform: translateY(-1px); }
  /* roadmap: rute mengalir, pin memantul */
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-route { animation: si-flow .8s linear infinite; }
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-pin { animation: si-hop .6s ease-out; }
  /* target: panah menancap */
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-dart { transform: translate(-1.2px, 1.2px); }
  /* dokumen: baris tertulis */
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-write { transform-origin: left; animation: si-write .45s ease-out; }
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-write2 { transform-origin: left; animation: si-write .45s .1s ease-out both; }
  /* AI */
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-star { transform: rotate(15deg) scale(1.06); }
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-mini { transform: rotate(90deg); }
  /* utilitas */
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-drop { animation: si-drop .7s ease-in-out; }
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-link { transform: rotate(-15deg); }
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-close { transform: rotate(90deg); }
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-mid { transform: scaleX(1.45); transform-origin: left; }
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-right-nudge { transform: translateX(2px); }
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-left-nudge { transform: translateX(-2px); }
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-out { transform: translate(1px, -1px); }
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-flap { transform: translateY(1px); }
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-shackle { transform: translateY(-1px); }
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-pupil { transform: scale(.8); }
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-bang { animation: si-shake .4s ease-in-out; }
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-dot { transform: translateY(-.8px); }
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-col1 { transform: scaleY(1.12); transform-origin: bottom; }
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-col2 { transform: scaleY(.9); transform-origin: bottom; }
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-top { transform: translateY(-1.2px); }
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-bottom { transform: translateY(.8px); }
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-ring { transform: translateY(-.8px); }
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-day { transform: translate(4px, 0); }
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-reset { transform: rotate(-200deg); }
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-lift { transform: translateY(-1.5px); }
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-core { transform: rotate(45deg) scale(1.15); }
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-n1 { transform: translateY(-.6px); }
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-n2 { transform: translate(-.5px, .4px); }
  :is(a, button, summary, label, [role='tab'], .group, .gooey-nav__link):is(:hover, :focus-visible) .si .m-n3 { transform: translate(.5px, .4px); }


  /* Muncul ulang tanda centang saat diganti (mis. "Tersalin") */
  .si .m-check { stroke-dasharray: 1; animation: si-draw .4s ease-out both; }
  /* Detail terbuka: chevron berputar */
  details[open] > summary .si .m-down { transform: rotate(180deg); }
}

/* Spinner tetap berputar (indikator status), tapi lambat bila reduced motion */
.si .m-spin { transform-box: view-box; transform-origin: 12px 12px; animation: si-rot .8s linear infinite; }
@media (prefers-reduced-motion: reduce) {
  .si .m-spin { animation-duration: 2.4s; }
  details[open] > summary .si .m-down { transform: rotate(180deg); }
}

@keyframes si-swing { 0%, 100% { transform: rotate(0) } 30% { transform: rotate(18deg) } 65% { transform: rotate(-10deg) } }
@keyframes si-bubble { 0% { transform: translateY(0); opacity: 1 } 100% { transform: translateY(-5px); opacity: 0 } }
@keyframes si-grow { 0% { transform: scaleY(.35) } 100% { transform: scaleY(1) } }
@keyframes si-flow { to { stroke-dashoffset: -4.6 } }
@keyframes si-hop { 0%, 100% { transform: translateY(0) } 40% { transform: translateY(-2px) } }
@keyframes si-write { 0% { transform: scaleX(0) } 100% { transform: scaleX(1) } }
@keyframes si-drop { 0%, 100% { transform: translateY(0) } 45% { transform: translateY(2px) } }
@keyframes si-shake { 0%, 100% { transform: rotate(0) } 25% { transform: rotate(-10deg) } 75% { transform: rotate(10deg) } }
@keyframes si-draw { from { stroke-dashoffset: 1 } to { stroke-dashoffset: 0 } }
@keyframes si-rot { to { transform: rotate(360deg) } }
</style>
