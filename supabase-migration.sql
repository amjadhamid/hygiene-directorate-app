create table if not exists public.records (
  id text primary key,
  is_sample boolean not null default false,
  created_at timestamptz,
  updated_at timestamptz,
  department text not null,
  subtype text,
  entered_by text,
  data jsonb not null default '{}'::jsonb
);

create index if not exists records_department_idx on public.records(department);
create index if not exists records_updated_at_idx on public.records(updated_at desc);

insert into storage.buckets (id, name, public)
values ('record-images', 'record-images', true)
on conflict (id) do update set public = true;

alter table public.records enable row level security;

drop policy if exists "Public read records" on public.records;
create policy "Public read records"
on public.records for select
to anon, authenticated
using (true);

drop policy if exists "Public insert records" on public.records;
create policy "Public insert records"
on public.records for insert
to anon, authenticated
with check (true);

drop policy if exists "Public update records" on public.records;
create policy "Public update records"
on public.records for update
to anon, authenticated
using (true)
with check (true);

drop policy if exists "Public delete records" on public.records;
create policy "Public delete records"
on public.records for delete
to anon, authenticated
using (true);

drop policy if exists "Public read record images" on storage.objects;
create policy "Public read record images"
on storage.objects for select
to public
using (bucket_id = 'record-images');

drop policy if exists "Public upload record images" on storage.objects;
create policy "Public upload record images"
on storage.objects for insert
to anon, authenticated
with check (bucket_id = 'record-images');

drop policy if exists "Public update record images" on storage.objects;
create policy "Public update record images"
on storage.objects for update
to anon, authenticated
using (bucket_id = 'record-images')
with check (bucket_id = 'record-images');

drop policy if exists "Public delete record images" on storage.objects;
create policy "Public delete record images"
on storage.objects for delete
to anon, authenticated
using (bucket_id = 'record-images');

create table if not exists public.kobo_submissions (
  id bigint primary key,
  submission_uuid text unique,
  asset_uid text not null,
  submitted_at timestamptz,
  synced_at timestamptz not null default now(),
  data jsonb not null default '{}'::jsonb,
  attachments jsonb not null default '[]'::jsonb
);

create index if not exists kobo_submissions_asset_idx
on public.kobo_submissions(asset_uid);
create index if not exists kobo_submissions_submitted_idx
on public.kobo_submissions(submitted_at desc);

create table if not exists public.kobo_sync_runs (
  id bigint generated always as identity primary key,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  asset_uid text not null,
  imported_count integer not null default 0,
  status text not null default 'running',
  error text
);

alter table public.kobo_submissions enable row level security;
alter table public.kobo_sync_runs enable row level security;

drop policy if exists "Read Kobo submissions" on public.kobo_submissions;
create policy "Read Kobo submissions"
on public.kobo_submissions for select
to anon, authenticated
using (true);

drop policy if exists "Read Kobo sync runs" on public.kobo_sync_runs;
create policy "Read Kobo sync runs"
on public.kobo_sync_runs for select
to anon, authenticated
using (true);

grant select on table public.kobo_submissions to anon, authenticated;
grant select on table public.kobo_sync_runs to anon, authenticated;

insert into storage.buckets (id, name, public)
values ('kobo-attachments', 'kobo-attachments', true)
on conflict (id) do update set public = true;

create table if not exists public.kobo_push_queue (
  id bigint generated always as identity primary key,
  record_id text not null unique,
  kobo_submission_uuid text not null default ('uuid:' || gen_random_uuid()),
  status text not null default 'pending',
  attempts integer not null default 0,
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  last_error text
);

create index if not exists kobo_push_queue_status_idx
on public.kobo_push_queue(status, created_at);

alter table public.kobo_push_queue enable row level security;

drop policy if exists "Read Kobo push queue" on public.kobo_push_queue;
create policy "Read Kobo push queue"
on public.kobo_push_queue for select
to anon, authenticated
using (true);

grant select on table public.kobo_push_queue to anon, authenticated;
grant all privileges on table public.kobo_push_queue to service_role;
grant usage, select on sequence public.kobo_push_queue_id_seq to service_role;

create or replace function public.enqueue_kobo_push()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.kobo_push_queue (record_id, status, attempts)
  values (new.id, 'pending', 0)
  on conflict (record_id) do update
    set status = 'pending',
        last_error = null;
  return new;
end;
$$;

drop trigger if exists records_enqueue_kobo_push on public.records;
create trigger records_enqueue_kobo_push
after insert or update on public.records
for each row
execute function public.enqueue_kobo_push();

insert into public.kobo_push_queue (record_id)
select id
from public.records
where is_sample = false
on conflict (record_id) do nothing;
