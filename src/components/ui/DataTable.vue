<template>
  <!--
    Tabel responsif. Desktop (md+): <table> biasa. Mobile: daftar kartu per baris.

    Kolom: { key, label, get?: row => nilai (bawaan row[key]), align?: 'left'|'center'|'right',
             class? (sel), headerClass?, mobileLabel?,
             mobile?: 'title' | 'aside' | 'meta' (bawaan) | 'hidden' }
      title = isi utama kartu, aside = di kanan judul (badge/aksi), meta = grid label–nilai.

    Slot:
      #cell-<key>="{ row, value, index }"   isi sel (dipakai di desktop & mobile)
      #head-<key>="{ column }"              isi judul kolom
      #thead                                ganti seluruh <thead> desktop (mis. header bertingkat)
      #foot-<key>="{ column }"              isi baris total (aktif bila prop `footer` diisi)
      #footer-note                          keterangan di bawah label total

    Baris total: prop `footer` = objek nilai per key (atau `true` bila semua lewat slot foot-*).
    Di mobile tampil sebagai kartu ringkasan di atas daftar.
  -->
  <div :class="bare ? '' : 'card !p-0 overflow-hidden'">
    <!-- Desktop -->
    <div v-if="!isMobile" class="overflow-x-auto" :class="maxHeight && [maxHeight, 'overflow-y-auto']">
      <table class="w-full text-sm" :class="minWidth">
        <thead :class="maxHeight && 'sticky top-0 z-10'">
          <slot name="thead">
            <tr class="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <th
                v-for="(c, ci) in columns"
                :key="c.key"
                scope="col"
                class="py-3"
                :class="[edgePad(ci), alignClass(c.align), c.headerClass]"
              >
                <slot :name="`head-${c.key}`" :column="c">{{ c.label }}</slot>
              </th>
            </tr>
          </slot>
        </thead>
        <tbody class="divide-y divide-slate-100">
          <tr
            v-for="(row, i) in rows"
            :key="keyOf(row, i)"
            class="transition-colors hover:bg-slate-50"
            :class="[rowClass?.(row, i), clickable && 'cursor-pointer']"
            @click="clickable && emit('row-click', row, i)"
          >
            <td
              v-for="(c, ci) in columns"
              :key="c.key"
              class="py-3"
              :class="[edgePad(ci), alignClass(c.align), c.class, alignTop && 'align-top']"
            >
              <slot :name="`cell-${c.key}`" :row="row" :value="val(row, c)" :index="i">{{ val(row, c) }}</slot>
            </td>
          </tr>
        </tbody>
        <tfoot v-if="footer" class="bg-slate-100 font-bold" :class="maxHeight && 'sticky bottom-0'">
          <tr>
            <td
              v-for="(c, ci) in columns"
              :key="c.key"
              class="py-3 text-slate-800"
              :class="[edgePad(ci), alignClass(c.align), 'tabular-nums']"
            >
              <slot :name="`foot-${c.key}`" :column="c">{{ footVal(c) }}</slot>
              <slot v-if="ci === firstTitleIndex" name="footer-note" />
            </td>
          </tr>
        </tfoot>
      </table>
    </div>

    <!-- Mobile -->
    <template v-else>
      <!-- Ringkasan total -->
      <div v-if="footer" class="border-b border-slate-200 bg-slate-50 p-4">
        <div v-for="c in titleCols" :key="c.key" class="text-sm font-bold text-slate-800">
          <slot :name="`foot-${c.key}`" :column="c">{{ footVal(c) }}</slot>
        </div>
        <div class="text-xs"><slot name="footer-note" /></div>
        <dl v-if="footMetaCols.length" class="mt-2 grid gap-x-3 gap-y-2" :class="metaGrid">
          <div v-for="c in footMetaCols" :key="c.key" class="min-w-0">
            <dt class="truncate text-[11px] font-medium text-slate-500">{{ c.mobileLabel || c.label }}</dt>
            <dd class="text-sm font-bold tabular-nums text-slate-800">
              <slot :name="`foot-${c.key}`" :column="c">{{ footVal(c) }}</slot>
            </dd>
          </div>
        </dl>
      </div>

      <ul class="divide-y divide-slate-100">
        <li
          v-for="(row, i) in visibleRows"
          :key="keyOf(row, i)"
          class="p-4"
          :class="[rowClass?.(row, i), clickable && 'cursor-pointer active:bg-slate-50']"
          @click="clickable && emit('row-click', row, i)"
        >
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0 flex-1">
              <template v-for="c in titleCols" :key="c.key">
                <slot :name="`cell-${c.key}`" :row="row" :value="val(row, c)" :index="i">
                  <p class="font-semibold text-slate-800">{{ val(row, c) }}</p>
                </slot>
              </template>
            </div>
            <div v-if="asideCols.length" class="flex shrink-0 flex-col items-end gap-1.5">
              <template v-for="c in asideCols" :key="c.key">
                <slot :name="`cell-${c.key}`" :row="row" :value="val(row, c)" :index="i">{{ val(row, c) }}</slot>
              </template>
            </div>
          </div>
          <dl v-if="metaCols.length" class="mt-3 grid gap-x-3 gap-y-2" :class="metaGrid">
            <div v-for="c in metaCols" :key="c.key" class="min-w-0">
              <dt class="truncate text-[11px] font-medium text-slate-500">{{ c.mobileLabel || c.label }}</dt>
              <dd class="text-sm" :class="c.class">
                <slot :name="`cell-${c.key}`" :row="row" :value="val(row, c)" :index="i">{{ val(row, c) }}</slot>
              </dd>
            </div>
          </dl>
        </li>
      </ul>

      <div v-if="hiddenCount > 0" class="border-t border-slate-100 p-3">
        <button
          type="button"
          class="w-full rounded-xl bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-200"
          @click="limit += mobilePageSize"
        >
          Tampilkan {{ Math.min(mobilePageSize, hiddenCount) }} lagi
          <span class="font-normal text-slate-500">({{ hiddenCount }} tersisa)</span>
        </button>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, ref, useSlots, watch } from 'vue'
import { useBreakpoint } from '../../composables/useBreakpoint.js'

const props = defineProps({
  columns: { type: Array, required: true },
  rows: { type: Array, required: true },
  // nama properti unik per baris, atau fungsi (row, i) => key
  rowKey: { type: [String, Function], default: 'id' },
  // fungsi (row, i) => kelas tambahan baris (desktop & mobile)
  rowClass: { type: Function, default: null },
  // baris bisa diklik → emit('row-click', row, i)
  clickable: { type: Boolean, default: false },
  // isi sel rata atas (untuk sel bertingkat/teks panjang)
  alignTop: { type: Boolean, default: false },
  // kelas Tailwind lebar minimum tabel desktop, mis. 'min-w-[760px]'
  minWidth: { type: String, default: '' },
  // kelas tinggi maksimum KHUSUS desktop, mis. 'max-h-[500px]' (header & total jadi sticky).
  // Mobile tidak pernah memakai scroll bersarang.
  maxHeight: { type: String, default: '' },
  // objek nilai baris total (per key kolom), atau true bila semua via slot foot-*
  footer: { type: [Object, Boolean], default: null },
  // jumlah kolom grid meta di mobile (1–4)
  metaCols: { type: Number, default: 3 },
  // mobile menampilkan sebagian dulu lalu "Tampilkan lagi"; 0 = tampilkan semua
  // (pakai 0 bila induk sudah punya paginasi sendiri)
  mobilePageSize: { type: Number, default: 20 },
  // tanpa bingkai .card (bila induk sudah berupa kartu)
  bare: { type: Boolean, default: false },
})
const emit = defineEmits(['row-click'])

const { isMobile } = useBreakpoint()
const slots = useSlots()

const role = c => c.mobile || 'meta'
const titleCols = computed(() => props.columns.filter(c => role(c) === 'title'))
const asideCols = computed(() => props.columns.filter(c => role(c) === 'aside'))
const metaCols = computed(() => props.columns.filter(c => role(c) === 'meta'))
const footMetaCols = computed(() => metaCols.value.filter(c => footVal(c) !== '' || slots[`foot-${c.key}`]))
const firstTitleIndex = computed(() => Math.max(0, props.columns.findIndex(c => role(c) === 'title')))
const metaGrid = computed(() => ({ 1: 'grid-cols-1', 2: 'grid-cols-2', 3: 'grid-cols-3', 4: 'grid-cols-4' })[props.metaCols] || 'grid-cols-3')

const limit = ref(props.mobilePageSize || Infinity)
// Data/filter berubah → mulai lagi dari halaman pertama
watch(() => props.rows, () => { limit.value = props.mobilePageSize || Infinity })
const visibleRows = computed(() => props.rows.slice(0, limit.value))
const hiddenCount = computed(() => Math.max(0, props.rows.length - limit.value))

const val = (row, c) => (c.get ? c.get(row) : row[c.key])
const footVal = c => (props.footer && typeof props.footer === 'object' ? props.footer[c.key] ?? '' : '')
const keyOf = (row, i) => (typeof props.rowKey === 'function' ? props.rowKey(row, i) : row[props.rowKey] ?? i)
const alignClass = a => (a === 'center' ? 'text-center' : a === 'right' ? 'text-right' : 'text-left')
const edgePad = ci => (ci === 0 || ci === props.columns.length - 1 ? 'px-4' : 'px-3')
</script>
