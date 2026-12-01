-- Jalankan sekali di Supabase Dashboard → SQL Editor.
--
-- Satu baris = satu file JSON lama.
--   prodi = slug prodi (mis. 'sistem-informasi'), atau '_shared' untuk data lintas prodi
--   key   = nama file tanpa .json (mis. 'sinta_data', 'roadmap_data')

create table if not exists public.datasets (
  prodi      text        not null,
  key        text        not null,
  data       jsonb       not null,
  updated_at timestamptz not null default now(),
  primary key (prodi, key)
);

-- Tabel kecil untuk ping keep-alive (boleh dibaca anon, isinya tidak rahasia).
create table if not exists public.heartbeat (
  id int primary key default 1,
  note text default 'ok'
);
insert into public.heartbeat (id) values (1) on conflict do nothing;

alter table public.datasets  enable row level security;
alter table public.heartbeat enable row level security;

-- Data hanya bisa dibaca user yang sudah login.
-- Tidak ada policy insert/update/delete → hanya service_role (script upload) yang bisa menulis.
drop policy if exists "datasets read for authenticated" on public.datasets;
create policy "datasets read for authenticated"
  on public.datasets for select
  to authenticated
  using (true);

drop policy if exists "heartbeat read for anyone" on public.heartbeat;
create policy "heartbeat read for anyone"
  on public.heartbeat for select
  to anon, authenticated
  using (true);
