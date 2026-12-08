# TRIA — Asisten AI SITRIA & Analisis Ulang dari Web

**TRIA** (dari si**TRIA** + **tri**dharma) adalah nama asisten AI SITRIA: "teman analisis tridarma FSTI".

Dua fitur AI yang berjalan dari browser, tanpa terminal:

| Fitur | Tempat | Siapa |
|---|---|---|
| **Tanya TRIA** (chat seperti ChatGPT/Claude) | menu **Analitik → Tanya TRIA** (`/tria`; `/asisten` dialihkan) | semua pengguna login, kuota harian |
| **Analisis ulang** Peta & Arah Riset | Penelitian → Peta & Arah Riset → tombol "Analisis ulang dengan TRIA" | hanya admin (`ADMIN_EMAILS`) |

## Arsitektur

```mermaid
flowchart LR
  B[Browser SITRIA<br/>GitHub Pages] -- token login Supabase --> F[Edge Function "ai"<br/>supabase/functions/ai]
  F -- OPENROUTER_API_KEY (secret) --> O[OpenRouter<br/>DeepSeek V4.1 Flash]
  F -- service role --> D[(Supabase:<br/>ai_usage, datasets)]
```

- **API key tidak pernah ada di browser.** Browser hanya mengirim token login; Edge Function memeriksa login,
  kuota, dan hak admin, lalu meneruskan ke OpenRouter.
- **Konteks data primer + query presisi lokal dibangun di browser** (`src/lib/aiContext.js` + `src/lib/aiTools.js`) langsung dari data primer SITRIA (`sintaData`, `publications`, `pddiktiHomebase`, `pddiktiData`, `supervisionData`, `roadmap_fsti`, `research_insight`), mengikuti filter cakupan & periode: total cakupan terdeduplikasi, tren tahunan, rincian sumber hibah (BIMA Eksternal vs Internal ITK) + skema + dana + peran Ketua/Anggota, indeksasi publikasi (Scopus Q1–Q4, SINTA S1–S6, OpenAlex belum di SINTA), audit kualitas data, kualifikasi SDM/DTPS, serta pengambilan dossier lengkap multi-tahun otomatis saat pertanyaan menyebut dosen, HKI, buku, pengajaran, atau bimbingan TA.
- **Animasi proses = event nyata**: menyiapkan konteks → menghubungi model → reasoning model di-stream (proses
  berpikir asli DeepSeek, biasanya berbahasa Inggris) → jawaban di-stream. Analisis ulang menampilkan progres
  klasifikasi per batch dan narasi per cakupan yang benar-benar sedang dikerjakan.
- Analisis ulang dari web memakai logika yang sama dengan `scripts/build_research_insight.py`
  (`src/lib/insightPipeline.js`), memakai ulang tema & klasifikasi tersimpan, lalu server menyimpan hasilnya
  ke `datasets` (`_shared/research_insight`). Run penuh 13 cakupan ±1,5 menit, ±$0,006.

## File

| File | Isi |
|---|---|
| `supabase/functions/ai/handler.ts` | logika fungsi (auth, kuota, admin, stream, simpan) — dipakai Deno & dev server |
| `supabase/functions/ai/index.ts` | entry Deno untuk Supabase |
| `supabase/schema_ai.sql` | tabel `ai_usage` (kuota & rekap biaya) |
| `vite.config.js` | `npm run dev` melayani `/functions/v1/ai` dengan handler yang sama (pakai `.env`) |
| `src/lib/ai.js` | klien browser (stream SSE, JSON) |
| `src/lib/aiContext.js` | penyusun konteks data primer terdeduplikasi |
| `src/lib/aiTools.js` | mesin query & *smart retrieval* lokal (dossier dosen semua tahun, BIMA, HKI/buku, pengajaran/TA, DTPS) |
| `src/lib/insightPipeline.js` | analisis ulang dari web |
| `src/lib/markdown.js` | render markdown aman (semua HTML di-escape) |
| `src/views/AsistenView.vue` | halaman chat |
| `src/components/InsightRunner.vue` | modal progres analisis ulang |

## Mencoba di lokal (tanpa deploy)

Isi `.env` (tanpa prefix `VITE_`):

```
OPENROUTER_API_KEY=sk-or-...
ADMIN_EMAILS=email-admin@itk.ac.id      # email login SITRIA yang boleh analisis ulang
```

Jalankan `npm run dev`, login, buka **Tanya TRIA**. Tabel `ai_usage` perlu sudah dibuat (langkah 1 di bawah);
bila belum, chat tetap jalan tetapi kuota tidak tercatat.

## Deploy ke Supabase (sekali)

1. **Tabel**: Supabase Dashboard → SQL Editor → jalankan isi `supabase/schema_ai.sql`.
2. **Fungsi** (pilih salah satu):
   - CLI tanpa instal global:
     ```bash
     npx supabase login
     npx supabase functions deploy ai --project-ref <project-ref>
     ```
     `<project-ref>` = bagian subdomain di `VITE_SUPABASE_URL` (`https://<project-ref>.supabase.co`).
   - Dashboard → Edge Functions → *Deploy a new function* → *Via Editor*, nama `ai`, buat dua file
     `index.ts` dan `handler.ts` dengan isi dari folder `supabase/functions/ai/`.
   Biarkan opsi **Verify JWT** aktif (browser mengirim token login).
3. **Secret**: Dashboard → Edge Functions → Secrets (atau `npx supabase secrets set ... --project-ref <ref>`):
   - `OPENROUTER_API_KEY` (wajib)
   - `ADMIN_EMAILS` (email admin, pisahkan koma)
   - opsional: `AI_DAILY_LIMIT` (default 40 pertanyaan/user/hari; admin tanpa batas), `OPENROUTER_MODEL`
4. Push ke `main` seperti biasa (GitHub Pages). Tidak ada key yang ikut ter-build.

Cek pemakaian & biaya: Dashboard → Table Editor → `ai_usage`.

## Catatan

- Percakapan disimpan di browser (localStorage) per perangkat, bukan di server.
- Jawaban AI bisa keliru; UI selalu mengingatkan untuk mengecek angka penting di menu terkait.
- Analisis ulang dari terminal tetap bisa (`python scripts/build_research_insight.py`), hasilnya setara.
