-- Jalankan sekali di Supabase Dashboard → SQL Editor (aman dijalankan ulang).
--
-- Daftar penelitian & pengabdian yang BOLEH DILIHAT PUBLIK, dibaca oleh website FSTI (fsti.itk.ac.id).
-- Sengaja dipisah dari `datasets`, yang memuat nominal dana dan tetap hanya untuk user login.
-- Jangan menambah kolom dana / anggota di sini tanpa persetujuan.
--
-- Diisi otomatis oleh `npm run upload-data` (lihat scripts/public_tridarma.mjs).

create table if not exists public.public_tridarma (
  id         text        primary key,  -- hash jenis|judul|tahun, tetap sama antar-upload
  jenis      text        not null check (jenis in ('penelitian', 'pengabdian')),
  judul      text        not null,
  ketua      text        not null,
  ketua_fsti boolean     not null,     -- false = ketua dari luar FSTI, dosen FSTI sebagai anggota
  prodi      text        not null,     -- prodi ketua; bila ketua dari luar, prodi anggota FSTI
  tahun      int         not null,
  synced_at  timestamptz not null default now()
);

alter table public.public_tridarma enable row level security;

-- Publik hanya bisa membaca. Yang bisa menulis hanya service_role (script upload).
revoke all on public.public_tridarma from anon, authenticated;
grant select on public.public_tridarma to anon, authenticated;
grant all on public.public_tridarma to service_role;

drop policy if exists "public_tridarma read for anyone" on public.public_tridarma;
create policy "public_tridarma read for anyone"
  on public.public_tridarma for select
  to anon, authenticated
  using (true);
