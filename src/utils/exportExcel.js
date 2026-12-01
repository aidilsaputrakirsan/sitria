// Ekspor Excel bersama untuk semua tabel SITRIA.
// exceljs dimuat dinamis saat tombol diklik, jadi tidak membebani halaman.
//
// sheet = {
//   name: 'Nama Sheet',           // maks 31 karakter
//   title: 'Judul di baris 1',
//   info: ['baris keterangan', ...],   // sumber, cakupan, periode, tanggal data
//   columns: [{ header, key, width, type: 'text'|'number'|'currency' }],
//   rows: [{ key: value }],
//   totalRow: { key: value } | null,
//   notes: ['catatan di bawah tabel', ...],
// }

import { latestGeneratedAt, formatDateID } from './format.js'

const HEADER_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } }
const TOTAL_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } }
const BORDER = { style: 'thin', color: { argb: 'FFCBD5E1' } }
const BORDERS = { top: BORDER, left: BORDER, bottom: BORDER, right: BORDER }

/** Baris keterangan standar: cakupan, periode, tanggal data, tanggal unduh. */
export function standardInfo({ scope, periode, source = 'SINTA', key = 'sintaData' }) {
  return [
    scope ? `Cakupan: ${scope}` : null,
    periode ? `Periode: ${periode}` : null,
    `Sumber: ${source}, data per ${formatDateID(latestGeneratedAt(key))}`,
    `Diunduh dari SITRIA FSTI ITK pada ${formatDateID(new Date().toISOString())}`,
  ].filter(Boolean)
}

export function safeFilename(s) {
  return s.replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, '_')
}

export async function downloadWorkbook(filename, sheets) {
  const { default: ExcelJS } = await import('exceljs')
  const wb = new ExcelJS.Workbook()
  wb.creator = 'SITRIA FSTI ITK'
  wb.created = new Date()

  for (const sh of sheets) {
    const ws = wb.addWorksheet(sh.name.slice(0, 31))
    const ncol = sh.columns.length
    let r = 1

    ws.getCell(r, 1).value = sh.title
    ws.getCell(r, 1).font = { bold: true, size: 13 }
    ws.mergeCells(r, 1, r, Math.max(ncol, 1))
    r++
    for (const line of sh.info || []) {
      ws.getCell(r, 1).value = line
      ws.getCell(r, 1).font = { size: 10, color: { argb: 'FF475569' } }
      ws.mergeCells(r, 1, r, Math.max(ncol, 1))
      r++
    }
    r++

    // Header
    sh.columns.forEach((c, i) => {
      const cell = ws.getCell(r, i + 1)
      cell.value = c.header
      cell.font = { bold: true }
      cell.fill = HEADER_FILL
      cell.border = BORDERS
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }
      ws.getColumn(i + 1).width = c.width || 14
    })
    ws.getRow(r).height = 30
    const headerRow = r
    r++

    const writeRow = (row, fill) => {
      sh.columns.forEach((c, i) => {
        const cell = ws.getCell(r, i + 1)
        const v = row[c.key]
        cell.value = v === undefined || v === null ? '' : v
        cell.border = BORDERS
        if (fill) { cell.fill = fill; cell.font = { bold: true } }
        if (c.type === 'currency') cell.numFmt = '"Rp" #,##0'
        else if (c.type === 'number') cell.numFmt = '#,##0.##'
        cell.alignment = { vertical: 'top', wrapText: c.type === 'text' || !c.type, horizontal: c.type && c.type !== 'text' ? 'right' : 'left' }
      })
      r++
    }
    sh.rows.forEach(row => writeRow(row))
    if (sh.totalRow) writeRow(sh.totalRow, TOTAL_FILL)

    ws.views = [{ state: 'frozen', ySplit: headerRow }]

    if (sh.notes?.length) {
      r++
      ws.getCell(r, 1).value = 'Catatan:'
      ws.getCell(r, 1).font = { bold: true, size: 10 }
      r++
      for (const n of sh.notes) {
        ws.getCell(r, 1).value = n
        ws.getCell(r, 1).font = { size: 10, color: { argb: 'FF475569' } }
        ws.getCell(r, 1).alignment = { wrapText: true, vertical: 'top' }
        ws.mergeCells(r, 1, r, Math.max(ncol, 1))
        ws.getRow(r).height = Math.min(90, 15 * Math.ceil(n.length / 110))
        r++
      }
    }
  }

  const buf = await wb.xlsx.writeBuffer()
  const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
