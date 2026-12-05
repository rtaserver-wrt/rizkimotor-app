-- Rizki Motor — Supabase sync schema
-- Jalankan seluruh file ini sekali di Supabase Dashboard > SQL Editor.
-- Jangan pernah menaruh service_role key di aplikasi desktop.
-- File ini aman dijalankan ulang: semua objek dibuat dengan create ... if not exists
-- atau di-drop lalu dibuat ulang.

create table if not exists public.rizkimotor_events (
    id text primary key,
    store_id text not null,
    device_id text not null,
    entity text not null,
    row_id bigint not null,
    op text not null check (op in ('upsert', 'delete')),
    payload jsonb not null default '{}'::jsonb,
    created_at timestamptz not null,
    server_at timestamptz not null default now()
);

-- store_id harus UUID kanonik (huruf kecil), sama seperti ID toko di aplikasi;
-- selain itu RLS menolak akses.
alter table public.rizkimotor_events
    drop constraint if exists rizkimotor_events_store_uuid;
alter table public.rizkimotor_events
    add constraint rizkimotor_events_store_uuid
    check (store_id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$');

create index if not exists idx_rizkimotor_events_store_time
    on public.rizkimotor_events (store_id, server_at, id);

alter table public.rizkimotor_events enable row level security;

-- Aplikasi desktop hanya membaca dan menambah event lewat publishable/anon key.
-- Pastikan peran API tidak bisa mengakses tabel selain melalui policy di bawah.
alter table public.rizkimotor_events force row level security;

-- Tabel ini tidak dipakai lewat Postgres Changes. Notifikasi realtime dikirim
-- oleh trigger Broadcast di bagian bawah file, sehingga tabel tetap tidak
-- perlu masuk ke publication supabase_realtime.
do $$
begin
    if exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename = 'rizkimotor_events'
    ) then
        alter publication supabase_realtime drop table public.rizkimotor_events;
    end if;
end
$$;

drop policy if exists "rizkimotor store access" on public.rizkimotor_events;
create policy "rizkimotor store access"
on public.rizkimotor_events
for all
to anon, authenticated
using (
    store_id = coalesce(current_setting('request.headers', true)::json ->> 'x-store-id', '')
    and store_id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
)
with check (
    store_id = coalesce(current_setting('request.headers', true)::json ->> 'x-store-id', '')
    and store_id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
);

-- Event log bersifat append-only: cabut hak bawaan Supabase yang mungkin
-- memberi update/delete, lalu izinkan baca dan tambah saja.
revoke all on public.rizkimotor_events from anon, authenticated;
grant select, insert on public.rizkimotor_events to anon, authenticated;

-- Kirim satu notifikasi Broadcast per statement INSERT, bukan per baris.
-- Payload hanya berisi ID toko; data perubahan tetap diambil lewat REST/RLS.
-- Kegagalan Realtime tidak boleh menggagalkan penyimpanan event, sehingga
-- pemanggilan dibungkus exception. Polling 4 detik tetap menjadi fallback.
create or replace function public.rizkimotor_broadcast_events()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
    target_store text;
begin
    select store_id into target_store from new_rows limit 1;
    if target_store is not null then
        perform realtime.send(
            payload => jsonb_build_object('store_id', target_store),
            event => 'db-change',
            topic => 'store:' || target_store,
            private => false
        );
    end if;
    return null;
exception
    when others then
        -- Jangan pernah menggagalkan INSERT event hanya karena Realtime mati.
        return null;
end;
$$;

drop trigger if exists rizkimotor_broadcast_events on public.rizkimotor_events;
create trigger rizkimotor_broadcast_events
after insert on public.rizkimotor_events
referencing new table as new_rows
for each statement
execute function public.rizkimotor_broadcast_events();

-- Fungsi hanya dipanggil oleh trigger, bukan lewat RPC.
revoke all on function public.rizkimotor_broadcast_events() from public, anon, authenticated;

-- Tabel ini hanya berisi event perubahan. Data utama tetap di SQLite lokal.
