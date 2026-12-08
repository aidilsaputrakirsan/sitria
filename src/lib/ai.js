// Klien browser untuk Edge Function "ai" (supabase/functions/ai).
// API key OpenRouter TIDAK pernah ada di sini — browser hanya mengirim token login.

import { supabase } from './supabase.js'

// Saat `npm run dev` endpoint dilayani vite (lihat vite.config.js); produksi → Supabase Edge Function.
const ENDPOINT = import.meta.env.DEV
  ? '/functions/v1/ai'
  : `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai`

async function headers() {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) throw new Error('Sesi login berakhir, silakan login ulang.')
  return {
    Authorization: `Bearer ${session.access_token}`,
    apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
    'Content-Type': 'application/json',
  }
}

async function errorFrom(res) {
  try {
    const j = await res.json()
    return new Error(j.error || 'TRIA sedang tidak dapat dihubungi. Coba lagi sebentar.')
  } catch {
    if (res.status === 404) return new Error('TRIA belum aktif. Hubungi pengelola SITRIA.')
    return new Error('TRIA sedang tidak dapat dihubungi. Coba lagi sebentar.')
  }
}

/** Panggilan biasa (non-stream): whoami, complete, save_insight. */
export async function aiRequest(action, payload = {}, { signal } = {}) {
  const res = await fetch(ENDPOINT, {
    method: 'POST', signal, headers: await headers(),
    body: JSON.stringify({ action, ...payload }),
  })
  if (!res.ok) throw await errorFrom(res)
  return res.json()
}

/**
 * Chat streaming. Callback dipanggil dengan event NYATA dari server/model:
 *   onOpen()           server menerima permintaan
 *   onStatus(meta)     status dari server: connecting | queued | retry {attempt, reason}
 *   onKeepAlive()      model masih memproses (sinyal hidup dari provider)
 *   onReasoning(text)  potongan proses berpikir (reasoning) model
 *   onContent(text)    potongan jawaban
 *   onUsage(usage)     ringkasan token/biaya di akhir
 */
export async function streamChat({ messages, reasoning = false, temperature = 0.15, signal, onOpen, onStatus, onKeepAlive, onReasoning, onContent, onUsage }) {
  // Penjaga koneksi: bila 90 detik tidak ada data sama sekali, anggap putus
  const watchdog = new AbortController()
  let idleTimer = null
  let idle = false
  const kick = () => {
    clearTimeout(idleTimer)
    idleTimer = setTimeout(() => { idle = true; watchdog.abort() }, 90_000)
  }
  const onOuterAbort = () => watchdog.abort()
  signal?.addEventListener('abort', onOuterAbort)
  kick()

  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST', signal: watchdog.signal, headers: await headers(),
      body: JSON.stringify({ action: 'chat', messages, reasoning, temperature }),
    })
    if (!res.ok || !res.body) throw await errorFrom(res)
    onOpen?.()

    const reader = res.body.getReader()
    const dec = new TextDecoder()
    let buf = ''
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      kick()
      buf += dec.decode(value, { stream: true })
      let i
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i).trim()
        buf = buf.slice(i + 1)
        if (line.startsWith(':')) { onKeepAlive?.(); continue }
        if (!line.startsWith('data: ')) continue
        const payload = line.slice(6)
        if (payload === '[DONE]') return
        let chunk
        try { chunk = JSON.parse(payload) } catch { continue }
        if (chunk.sitria) {
          if (chunk.sitria.status === 'error') throw new Error(chunk.sitria.message)
          onStatus?.(chunk.sitria)
          continue
        }
        if (chunk.error) { console.warn('TRIA stream error', chunk.error); throw new Error('Jawaban TRIA terhenti di tengah jalan. Coba lagi.') }
        const delta = chunk.choices?.[0]?.delta || {}
        if (delta.reasoning) onReasoning?.(delta.reasoning)
        if (delta.content) onContent?.(delta.content)
        if (chunk.usage) onUsage?.(chunk.usage)
      }
    }
  } catch (e) {
    if (idle && !signal?.aborted) throw new Error('TRIA tidak merespons. Coba lagi sebentar.')
    if (e.name === 'AbortError' && signal?.aborted) throw e
    if (e instanceof TypeError) throw new Error('Koneksi terputus. Periksa internet lalu coba lagi.')
    throw e
  } finally {
    clearTimeout(idleTimer)
    signal?.removeEventListener('abort', onOuterAbort)
  }
}

/** completion non-stream + parse JSON (dipakai pipeline analisis ulang). */
export async function aiJson(messages, { feature, temperature = 0.2, max_tokens = 4000, signal } = {}) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const { content, usage } = await aiRequest('complete', { messages, feature, temperature, max_tokens }, { signal })
    const parsed = parseJson(content)
    if (parsed) return { data: parsed, usage }
    messages = [...messages, { role: 'assistant', content: content.slice(0, 2000) },
      { role: 'user', content: 'Jawaban tadi bukan JSON valid. Kirim ulang HANYA objek JSON sesuai format.' }]
  }
  throw new Error('TRIA gagal menyusun hasil analisis. Coba lagi.')
}

export function parseJson(raw) {
  try { return JSON.parse(raw) } catch { /* lanjut */ }
  const fenced = /```(?:json)?\s*(\{[\s\S]*\})\s*```/.exec(raw || '')
  if (fenced) { try { return JSON.parse(fenced[1]) } catch { /* lanjut */ } }
  const s = (raw || '').indexOf('{'), e = (raw || '').lastIndexOf('}')
  if (s !== -1 && e > s) { try { return JSON.parse(raw.slice(s, e + 1)) } catch { /* gagal */ } }
  return null
}
