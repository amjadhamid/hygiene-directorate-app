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
