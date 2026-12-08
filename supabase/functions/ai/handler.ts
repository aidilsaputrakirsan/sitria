// Inti Edge Function "ai" SITRIA — satu-satunya jalan browser ke OpenRouter.
//
// Dipakai bersama oleh:
//   - Supabase Edge Function (Deno)      → supabase/functions/ai/index.ts
//   - dev server lokal (`npm run dev`)    → plugin di vite.config.js
// Hanya memakai API web standar (Request/Response/fetch/streams) agar jalan di keduanya.
//
// Aksi (POST JSON { action, ... }), semuanya wajib login (Authorization: Bearer <access_token>):
//   whoami        → { email, isAdmin, model, quota: { used, limit } }
//   chat          → stream SSE dari OpenRouter (konten + reasoning), dihitung ke kuota harian
//   complete      → (admin) satu completion non-stream { content, usage } — dipakai analisis ulang
//   save_insight  → (admin) simpan research_insight ke tabel datasets
//
// Secret/env yang dibutuhkan:
//   OPENROUTER_API_KEY            (wajib)
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY  (otomatis tersedia di Edge Function)
//   SUPABASE_ANON_KEY             (otomatis tersedia di Edge Function)
//   ADMIN_EMAILS                  email admin dipisah koma (boleh analisis ulang & simpan)
//   OPENROUTER_MODEL              opsional, default deepseek/deepseek-v4.1-flash-1017
//   AI_DAILY_LIMIT                opsional, jumlah pertanyaan chat per user per hari (default 40)

type Env = Record<string, string | undefined>
// deno-lint-ignore no-explicit-any
type CreateClient = (url: string, key: string, opts?: any) => any

const DEFAULT_MODEL = 'deepseek/deepseek-v4.1-flash-1017'
const MAX_CHARS = 900_000 // batas ukuran prompt (± 225 ribu token)

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })
}

function fail(message: string, status = 400) {
  return json({ error: message }, status)
}

function providerExtras(env: Env, reasoning: boolean) {
  return {
    provider: {
      ignore: (env.OPENROUTER_IGNORE_PROVIDERS ?? 'deepseek').split(',').filter(Boolean),
      allow_fallbacks: true,
      sort: env.OPENROUTER_PROVIDER_SORT || 'price',
      data_collection: 'deny',
    },
    reasoning: { enabled: reasoning },
    usage: { include: true },
  }
}

// ── Chat streaming yang tahan provider macet ──
// Respons ke browser dimulai SEGERA. Bila provider belum mengirim token pertama dalam
// FIRST_TOKEN_MS (komentar keep-alive tidak dihitung), permintaan dibatalkan dan diulang
// dengan urutan provider lain. Peristiwa ini dikirim ke UI sebagai event status nyata:
//   data: {"sitria":{"status":"retry","attempt":2,"reason":"..."}}
const FIRST_TOKEN_MS = 40_000
const IDLE_MS = 60_000
const ATTEMPT_SORTS = ['price', 'throughput', 'latency']

function chatStream(
  env: Env,
  messages: { role: string; content: string }[],
  reasoning: boolean,
  temperature: number,
  clientSignal: AbortSignal | undefined,
  onUsage: (u: Record<string, number> | null) => Promise<void>,
) {
  const enc = new TextEncoder()
  let closed = false

  const stream = new ReadableStream<Uint8Array>({
    async start(ctrl) {
      const send = (s: string) => { if (!closed) ctrl.enqueue(enc.encode(s)) }
      const meta = (o: unknown) => send(`data: ${JSON.stringify({ sitria: o })}\n\n`)
      const finish = () => { if (!closed) { closed = true; ctrl.close() } }
      let usage: Record<string, number> | null = null

      for (let attempt = 1; attempt <= ATTEMPT_SORTS.length; attempt++) {
        if (clientSignal?.aborted) return finish()
        const upCtrl = new AbortController()
        const onClientAbort = () => upCtrl.abort()
        clientSignal?.addEventListener('abort', onClientAbort)
        let gotToken = false
        let timedOut = false
        let timer = setTimeout(() => { timedOut = true; upCtrl.abort() }, FIRST_TOKEN_MS)
        const bump = () => { clearTimeout(timer); timer = setTimeout(() => { timedOut = true; upCtrl.abort() }, IDLE_MS) }

        meta({ status: 'connecting', attempt })
        try {
          const extras = providerExtras(env, reasoning)
          extras.provider.sort = ATTEMPT_SORTS[attempt - 1]
          const up = await fetchOpenRouter(env, {
            ...extras, model: env.OPENROUTER_MODEL || DEFAULT_MODEL, messages, stream: true,
            temperature,
            // token reasoning ikut dihitung → beri ruang lebih saat Mode berpikir aktif
            max_tokens: reasoning ? 16000 : 6000,
          }, upCtrl.signal)
          if (!up.ok || !up.body) {
            if (attempt < ATTEMPT_SORTS.length && [429, 500, 502, 503, 504].includes(up.status)) {
              meta({ status: 'retry', attempt: attempt + 1, reason: 'layanan sedang sibuk' })
              continue
            }
            console.warn('OpenRouter gagal', up.status)
            meta({ status: 'error', message: 'TRIA sedang sibuk. Coba lagi sebentar.' })
            return finish()
          }
          meta({ status: 'queued', attempt })
          const reader = up.body.getReader()
          const dec = new TextDecoder()
          let buf = ''
          for (;;) {
            const { value, done } = await reader.read()
            if (done) break
            const text = dec.decode(value, { stream: true })
            buf += text
            let i
            while ((i = buf.indexOf('\n')) >= 0) {
              const line = buf.slice(0, i).trim()
              buf = buf.slice(i + 1)
              if (!line) continue
              if (line.startsWith(':')) { send(`: ${gotToken ? 'stream' : 'processing'}\n\n`); continue } // keep-alive
              if (!line.startsWith('data: ')) continue
              const payload = line.slice(6)
              if (payload === '[DONE]') continue
              if (!gotToken && /"(content|reasoning)":"[^"]/.test(payload)) gotToken = true
              if (gotToken) bump()
              if (payload.includes('"usage"')) {
                try { usage = JSON.parse(payload).usage ?? usage } catch { /* abaikan */ }
              }
              send(`data: ${payload}\n\n`)
            }
          }
          clearTimeout(timer)
          clientSignal?.removeEventListener('abort', onClientAbort)
          send('data: [DONE]\n\n')
          await onUsage(usage)
          return finish()
        } catch (e) {
          clearTimeout(timer)
          clientSignal?.removeEventListener('abort', onClientAbort)
          if (clientSignal?.aborted) return finish()
          if (timedOut && !gotToken && attempt < ATTEMPT_SORTS.length) {
            meta({ status: 'retry', attempt: attempt + 1, reason: `belum ada respons dalam ${FIRST_TOKEN_MS / 1000} detik` })
            continue
          }
          meta({
            status: 'error',
            message: timedOut
              ? (gotToken ? 'Jawaban TRIA terhenti di tengah jalan. Coba lagi.' : 'TRIA tidak merespons. Coba lagi beberapa saat lagi.')
              : 'Sambungan ke TRIA terputus. Coba lagi.',
          })
          return finish()
        }
      }
      meta({ status: 'error', message: 'TRIA sedang sibuk. Coba lagi beberapa saat lagi.' })
      finish()
    },
    cancel() { closed = true },
  })

  return new Response(stream, {
    headers: { ...CORS, 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', 'X-Accel-Buffering': 'no' },
  })
}

function startOfDayJakarta() {
  // reset kuota setiap 00:00 WIB
  const now = new Date()
  const wib = new Date(now.getTime() + 7 * 3600_000)
  wib.setUTCHours(0, 0, 0, 0)
  return new Date(wib.getTime() - 7 * 3600_000).toISOString()
}

async function fetchOpenRouter(env: Env, body: unknown, signal?: AbortSignal) {
  let last: Response | null = null
  for (let attempt = 0; attempt < 3; attempt++) {
    const r = await fetch(`${env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1'}/chat/completions`, {
      method: 'POST',
      signal,
      headers: {
        Authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://github.com/sitria',
        'X-Title': 'SITRIA FSTI ITK',
      },
      body: JSON.stringify(body),
    })
    if (r.ok || ![429, 500, 502, 503, 504].includes(r.status)) return r
    last = r
    await new Promise(res => setTimeout(res, 800 * 2 ** attempt))
  }
  return last!
}

function sanitizeMessages(raw: unknown) {
  if (!Array.isArray(raw)) return null
  const msgs = raw
    .filter(m => m && ['system', 'user', 'assistant'].includes(m.role) && typeof m.content === 'string')
    .map(m => ({ role: m.role, content: m.content }))
  const size = msgs.reduce((n, m) => n + m.content.length, 0)
  return msgs.length && size <= MAX_CHARS ? msgs : null
}

export async function handle(req: Request, env: Env, createClient: CreateClient): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return fail('Metode tidak didukung', 405)
  if (!env.OPENROUTER_API_KEY) { console.error('OPENROUTER_API_KEY belum diset'); return fail('TRIA belum aktif. Hubungi pengelola SITRIA.', 500) }

  // ── Autentikasi: token login Supabase milik user ──
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '')
  if (!token) return fail('Harus login.', 401)
  const admin = createClient(env.SUPABASE_URL!, env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } })
  const { data: userData, error: userErr } = await admin.auth.getUser(token)
  const user = userData?.user
  if (userErr || !user) return fail('Sesi login tidak valid, silakan login ulang.', 401)

  const email = (user.email || '').toLowerCase()
  const admins = (env.ADMIN_EMAILS || '').toLowerCase().split(',').map(s => s.trim()).filter(Boolean)
  const isAdmin = admins.includes(email)
  const model = env.OPENROUTER_MODEL || DEFAULT_MODEL
  const limit = Number(env.AI_DAILY_LIMIT || 40)

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return fail('Permintaan tidak valid.')
  }

  const usedToday = async () => {
    const { count } = await admin.from('ai_usage').select('id', { count: 'exact', head: true })
      .eq('user_id', user.id).eq('feature', 'chat').gte('created_at', startOfDayJakarta())
    return count ?? 0
  }
  const recordUsage = async (feature: string, usage: Record<string, number> | null) => {
    try {
      await admin.from('ai_usage').insert({
        user_id: user.id, email, feature, model,
        prompt_tokens: usage?.prompt_tokens ?? 0,
        completion_tokens: usage?.completion_tokens ?? 0,
        cost: usage?.cost ?? null,
      })
    } catch { /* pencatatan tidak boleh menggagalkan jawaban */ }
  }

  switch (body.action) {
    case 'whoami': {
      return json({ email, isAdmin, model, quota: { used: await usedToday(), limit } })
    }

    case 'chat': {
      const messages = sanitizeMessages(body.messages)
      if (!messages) return fail('Pesan kosong atau terlalu panjang.')
      if (!isAdmin && (await usedToday()) >= limit) {
        return fail(`Kuota harian ${limit} pertanyaan sudah habis. Coba lagi besok.`, 429)
      }
      const rawTemp = Number(body.temperature)
      const temp = Number.isFinite(rawTemp) ? Math.min(Math.max(rawTemp, 0), 0.6) : 0.15
      return chatStream(env, messages, body.reasoning === true, temp, req.signal, usage => recordUsage('chat', usage))
    }

    case 'complete': {
      if (!isAdmin) return fail('Analisis ulang hanya untuk pengelola SITRIA. Hubungi ADL untuk meminta analisis terbaru.', 403)
      const messages = sanitizeMessages(body.messages)
      if (!messages) return fail('Pesan kosong atau terlalu panjang.')
      const r = await fetchOpenRouter(env, {
        ...providerExtras(env, false),
        model, messages, temperature: Number(body.temperature ?? 0.2),
        max_tokens: Math.min(Number(body.max_tokens ?? 4000), 8000),
      }, req.signal)
      if (!r.ok) { console.warn('OpenRouter gagal', r.status, (await r.text()).slice(0, 300)); return fail('TRIA sedang sibuk. Coba lagi sebentar.', 502) }
      const data = await r.json()
      const content = data?.choices?.[0]?.message?.content
      if (!content) return fail('TRIA tidak memberi jawaban. Coba lagi.', 502)
      await recordUsage(String(body.feature || 'insight'), data.usage ?? null)
      return json({ content, usage: data.usage ?? null })
    }

    case 'save_insight': {
      if (!isAdmin) return fail('Penyimpanan analisis hanya untuk pengelola SITRIA.', 403)
      const data = body.data as Record<string, unknown> | undefined
      if (!data || !Array.isArray((data as { themes?: unknown }).themes)) return fail('Data analisis tidak valid.')
      const { error } = await admin.from('datasets').upsert({
        prodi: '_shared', key: 'research_insight', data, updated_at: new Date().toISOString(),
      })
      if (error) { console.error('Gagal menyimpan research_insight', error.message); return fail('Hasil analisis gagal disimpan. Coba lagi.', 500) }
      return json({ ok: true })
    }

    default:
      return fail('Aksi tidak dikenal.')
  }
}
