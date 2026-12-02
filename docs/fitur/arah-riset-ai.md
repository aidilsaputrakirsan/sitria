# Peta & Arah Riset (AI)

Menu: **Penelitian → Peta & Arah Riset** (key tab `roadmap`, agar tautan lama tetap jalan).
Script: `scripts/build_research_insight.py` → `src/data/shared/research_insight.json`.
Klien AI: `scripts/ai_client.py` (OpenRouter, pola sama dengan guru-pintar).

Menggantikan "Roadmap & Topik" lama, yang topik dan narasinya ditulis tetap di dalam script,
condong ke lab Sistem Informasi, tidak mengikuti filter, dan tidak terhubung ke roadmap FSTI.

## Pertanyaan pimpinan yang dijawab

- Riset FSTI sebenarnya mengelompok ke tema apa saja, dan tema mana yang naik/turun?
- Seberapa besar karya kita menutup 4 pilar Roadmap FSTI 2025–2029? Pilar mana yang kosong?
- Arah riset apa yang cocok ke depan, dengan bukti apa, dan siapa timnya?
- Sejauh mana riset sudah diturunkan menjadi PkM?

## Alur

```mermaid
flowchart LR
  A[sinta_data.json<br/>penelitian & PkM] --> C[Karya unik FSTI]
  B[publications.json<br/>SINTA + OpenAlex] --> C
  C --> D[AI: taksonomi tema<br/>dipetakan ke pilar FSTI & fokus ITK]
  D --> E[AI: klasifikasi tiap judul<br/>batch, di-cache]
  E --> F[Kode: statistik per tema/tahun,<br/>dosen kunci, cakupan pilar]
  F --> G[AI: narasi per cakupan<br/>ringkasan, kekuatan, celah, rekomendasi]
  G --> H[Validasi: buang ID judul/dosen<br/>yang tidak ada di data]
  H --> I[research_insight.json]
```

## Prinsip

- **Angka dari kode, AI hanya mengelompokkan & menarasikan.** Prompt narasi hanya diberi angka hasil
  hitungan sistem dan dilarang mengarang angka/kebijakan eksternal.
- **Kerangka tetap:** pilar Roadmap FSTI dan fokus riset ITK dari `roadmap_refs.py`.
- **Anti-halusinasi:** setiap rekomendasi wajib menyebut ID judul pendukung & sintaId tim;
  ID yang tidak ada di data dibuang, rekomendasi tanpa bukti dibuang.
- **Stabil:** taksonomi disimpan (`cache/ai_insight/taxonomy.json`); klasifikasi di-cache per judul.
  Run berikutnya hanya mengklasifikasi judul baru. `--retaxonomy` untuk menyusun ulang tema.
- **Filter:** sebaran pilar, kartu tema, tren, dan daftar judul mengikuti cakupan & periode global.
  Narasi mengikuti cakupan (prodi → jurusan → FSTI), tidak berubah oleh periode.
- Ditandai `AiNote` ("disusun dengan bantuan AI") dan nama model di catatan metode.

## Model & biaya

Default `deepseek/deepseek-v4.1-flash-1017` (OpenRouter, Okt 2026): input $0,02 / output $0,20 per 1 juta token,
konteks 1 juta token. Satu run penuh (±3.000 judul, 13 cakupan) ≈ $0,01–0,05.
Provider resmi `deepseek` dilewati (sering overload), fallback otomatis urut harga, mode non-thinking.

## Pengembangan berikutnya

1. **Pemetaan Roadmap berbasis AI:** item sudah punya tema → pilar; bisa dipakai sebagai pembanding/pengganti
   aturan kata kunci di `roadmap_refs.py` (dengan alasan per judul untuk bukti AMI).
2. **Tanya-jawab interaktif** atas data SITRIA lewat Supabase Edge Function (key tetap di server, ada kuota).
3. **Ringkasan eksekutif per prodi** yang bisa diunduh (Word/PDF) untuk rapat pimpinan / LKPS.
