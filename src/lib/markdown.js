// Markdown → HTML minimal untuk jawaban AI. Aman: SEMUA teks di-escape dulu,
// lalu hanya pola markdown yang dikenal diubah menjadi tag. Tidak ada HTML mentah dari model.
// Mendukung: judul, paragraf, tebal/miring, kode inline & blok, daftar (bertitik/bernomor), tabel, garis.

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function inline(s) {
  return esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>')
}

export function renderMarkdown(src = '') {
  const lines = src.replace(/\r/g, '').split('\n')
  const out = []
  let i = 0
  const isTableRow = l => /^\s*\|.*\|\s*$/.test(l)

  while (i < lines.length) {
    const line = lines[i]

    if (/^```/.test(line)) {                                  // blok kode
      const buf = []
      i++
      while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++])
      i++
      out.push(`<pre><code>${esc(buf.join('\n'))}</code></pre>`)
      continue
    }
    const h = /^(#{1,4})\s+(.*)$/.exec(line)                  // judul
    if (h) {
      const lvl = Math.min(h[1].length + 2, 6)
      out.push(`<h${lvl}>${inline(h[2])}</h${lvl}>`)
      i++
      continue
    }
    if (/^\s*(---|\*\*\*)\s*$/.test(line)) { out.push('<hr>'); i++; continue }
    if (/^\s*>\s?/.test(line)) {                               // kutipan / catatan
      const buf = []
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^\s*>\s?/, ''))
      out.push(`<blockquote>${buf.map(inline).join('<br>')}</blockquote>`)
      continue
    }

    if (isTableRow(line) && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1])) { // tabel
      const cells = l => l.trim().replace(/^\||\|$/g, '').split('|').map(c => inline(c.trim()))
      const head = cells(line)
      i += 2
      const rows = []
      while (i < lines.length && isTableRow(lines[i])) rows.push(cells(lines[i++]))
      out.push(`<div class="md-table"><table><thead><tr>${head.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${
        rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`)
      continue
    }
    if (/^\s*([-*•])\s+/.test(line) || /^\s*\d+[.)]\s+/.test(line)) { // daftar
      const ordered = /^\s*\d+[.)]\s+/.test(line)
      const items = []
      while (i < lines.length && (ordered ? /^\s*\d+[.)]\s+/ : /^\s*([-*•])\s+/).test(lines[i])) {
        let item = lines[i].replace(ordered ? /^\s*\d+[.)]\s+/ : /^\s*[-*•]\s+/, '')
        i++
        // baris lanjutan / sub-butir yang menjorok ikut item ini
        while (i < lines.length && /^\s{2,}\S/.test(lines[i]) && !/^\s*\d+[.)]\s+/.test(lines[i])) {
          item += '<br>' + inline(lines[i].trim().replace(/^[-*•]\s+/, '• '))
          i++
        }
        items.push(`<li>${item.includes('<br>') ? inline(item.split('<br>')[0]) + item.slice(item.indexOf('<br>')) : inline(item)}</li>`)
      }
      out.push(ordered ? `<ol>${items.join('')}</ol>` : `<ul>${items.join('')}</ul>`)
      continue
    }
    if (!line.trim()) { i++; continue }

    const para = [line]                                         // paragraf
    i++
    while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|```|\s*[-*•]\s|\s*\d+[.)]\s|\s*>)/.test(lines[i]) && !isTableRow(lines[i])) {
      para.push(lines[i++])
    }
    out.push(`<p>${para.map(inline).join('<br>')}</p>`)
  }
  return out.join('')
}
