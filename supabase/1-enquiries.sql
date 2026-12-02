-- ================================================================
-- MEDITERRA · STEP 1 · Enquiries, job applications and private CVs
-- Paste into Supabase → SQL Editor → New query, then Run. Safe to run twice.
-- ================================================================

-- ── Who counts as an admin ──────────────────────────────────────
create table if not exists public.admins (
  email text primary key
);
insert into public.admins (email) values ('mediterramf@gmail.com')
on conflict (email) do nothing;

alter table public.admins enable row level security;
drop policy if exists "Admins can see the admin list" on public.admins;
create policy "Admins can see the admin list" on public.admins
  for select to authenticated using (email = (auth.jwt() ->> 'email'));

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where email = (auth.jwt() ->> 'email'));
$$;

-- ── Partnership enquiries ───────────────────────────────────────
create table if not exists public.partnership_enquiries (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  company text not null,
  country text,
  business_type text,
  email text not null,
  weekly_volume_kg integer,
  requirements text,
  language text,
  status text not null default 'new' check (status in ('new', 'replied', 'archived')),
  notes text
);

-- ── Job applications ────────────────────────────────────────────
create table if not exists public.job_applications (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  full_name text not null,
  email text not null,
  phone text,
  interest text,
  about text,
  cv_path text,
  language text,
  status text not null default 'new' check (status in ('new', 'replied', 'archived')),
  notes text
);

create index if not exists partnership_enquiries_created on public.partnership_enquiries (created_at desc);
create index if not exists job_applications_created on public.job_applications (created_at desc);

-- New rows arrive only through the website's "submit" function (it uses the
-- service key, which bypasses these rules). Visitors cannot read anything.
-- Only a logged-in admin can view, update or delete.
alter table public.partnership_enquiries enable row level security;
alter table public.job_applications enable row level security;

drop policy if exists "Admins read enquiries" on public.partnership_enquiries;
drop policy if exists "Admins update enquiries" on public.partnership_enquiries;
drop policy if exists "Admins delete enquiries" on public.partnership_enquiries;
create policy "Admins read enquiries" on public.partnership_enquiries for select to authenticated using (public.is_admin());
create policy "Admins update enquiries" on public.partnership_enquiries for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins delete enquiries" on public.partnership_enquiries for delete to authenticated using (public.is_admin());

drop policy if exists "Admins read applications" on public.job_applications;
drop policy if exists "Admins update applications" on public.job_applications;
drop policy if exists "Admins delete applications" on public.job_applications;
create policy "Admins read applications" on public.job_applications for select to authenticated using (public.is_admin());
create policy "Admins update applications" on public.job_applications for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins delete applications" on public.job_applications for delete to authenticated using (public.is_admin());

-- ── Private bucket for CVs (5 MB, PDF or Word) ──────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cvs', 'cvs', false, 5242880, array[
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Admins read CVs" on storage.objects;
drop policy if exists "Admins delete CVs" on storage.objects;
create policy "Admins read CVs" on storage.objects for select to authenticated using (bucket_id = 'cvs' and public.is_admin());
create policy "Admins delete CVs" on storage.objects for delete to authenticated using (bucket_id = 'cvs' and public.is_admin());

select 'Step 1 done' as status;
