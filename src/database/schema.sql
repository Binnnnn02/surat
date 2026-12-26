-- ============================================================================
-- Schema Database: catatan untuk bintang.
-- Target: PostgreSQL / Supabase
-- ============================================================================

-- Ekstensi UUID (biasanya sudah aktif di Supabase)
create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- Tabel utama: messages (ucapan & lagu yang disematkan)
-- ----------------------------------------------------------------------------
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  letter_no text not null unique,
  sender_name text not null default '',
  is_anonymous boolean not null default false,
  message text not null check (char_length(message) >= 8 and char_length(message) <= 600),

  -- Metadata lagu (opsional)
  song_title text,
  song_artist text,
  song_album text,
  song_duration text,
  song_artwork_url text,
  song_preview_url text,
  song_track_view_url text,

  -- Status moderasi: 'approved' | 'pending' | 'hidden'
  status text not null default 'pending' check (status in ('approved', 'pending', 'hidden')),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indeks untuk query umum (dinding ucapan & moderasi admin)
create index if not exists idx_messages_status_created_at
  on public.messages (status, created_at desc);

create index if not exists idx_messages_is_anonymous
  on public.messages (is_anonymous);

create index if not exists idx_messages_has_song
  on public.messages ((song_title is not null));

-- Trigger otomatis untuk memperbarui kolom updated_at
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_messages_updated_at on public.messages;
create trigger trg_messages_updated_at
  before update on public.messages
  for each row
  execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Tabel pengaturan aplikasi: app_settings
-- ----------------------------------------------------------------------------
create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

insert into public.app_settings (key, value)
values ('moderation', '{"require_approval": false}'::jsonb)
on conflict (key) do nothing;

-- ----------------------------------------------------------------------------
-- Row Level Security (RLS) - opsional untuk Supabase
-- Sesuaikan dengan sistem autentikasi admin milikmu.
-- ----------------------------------------------------------------------------
alter table public.messages enable row level security;
alter table public.app_settings enable row level security;

-- Pengunjung publik hanya boleh membaca pesan berstatus 'approved'
drop policy if exists "Public read approved messages" on public.messages;
create policy "Public read approved messages"
  on public.messages
  for select
  using (status = 'approved');

-- Pengunjung publik boleh mengirim pesan baru
drop policy if exists "Public insert messages" on public.messages;
create policy "Public insert messages"
  on public.messages
  for insert
  with check (
    status in ('approved', 'pending')
    and char_length(message) >= 8
    and char_length(message) <= 600
  );

-- Pengunjung publik boleh membaca pengaturan moderasi non-sensitif
drop policy if exists "Public read moderation settings" on public.app_settings;
create policy "Public read moderation settings"
  on public.app_settings
  for select
  using (key = 'moderation');

-- ----------------------------------------------------------------------------
-- Catatan untuk aksi Admin (approve / hide / delete / ubah settings):
-- Lakukan melalui backend API / Edge Function menggunakan service_role key
-- atau policy berbasis auth.role() / klaim admin setelah login admin.
-- Jangan menaruh service_role key di kode frontend!
-- ----------------------------------------------------------------------------

-- ----------------------------------------------------------------------------
-- Contoh data awal (opsional, hapus komentar jika ingin mengisi otomatis)
-- ----------------------------------------------------------------------------
/*
insert into public.messages (
  letter_no, sender_name, is_anonymous, message,
  song_title, song_artist, song_duration, status
) values
  (
    'No. 008', 'Raka Pratama', false,
    'Semoga tahun ini berjalan lebih pelan dan lebih lembut buatmu. Terima kasih sudah selalu jadi tempat cerita yang tidak pernah menghakimi.',
    'Every Summertime', 'NIKI', '3:35', 'approved'
  ),
  (
    'No. 007', '', true,
    'Aku nggak tahu apakah kamu masih ingat obrolan singkat kita di kedai kopi waktu hujan deras itu. Semoga langkahmu dimudahkan di mana pun kamu berada.',
    'Begin Again', 'Taylor Swift', '3:57', 'approved'
  ),
  (
    'No. 006', 'Nadia Laras', false,
    'Bangga banget lihat progresmu selama setahun belakangan ini. Istirahat sejenak nggak akan bikin kamu tertinggal, kok.',
    'Evaluasi', 'Hindia', '3:14', 'approved'
  ),
  (
    'No. 005', '', true,
    'Ada banyak hal yang sebenarnya ingin kusampaikan langsung, tapi biarlah sementara ini tersimpan rapi dalam bentuk lagu dan beberapa baris kata.',
    'BIRDS OF A FEATHER', 'Billie Eilish', '3:30', 'approved'
  );
*/
