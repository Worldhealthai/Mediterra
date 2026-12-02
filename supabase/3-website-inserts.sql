-- ================================================================
-- MEDITERRA · STEP 3 · Let the website add (never read) submissions
-- The form is handled by the Vercel function /api/submit, which saves
-- with the site's public key. These rules allow adding new rows and
-- uploading CVs only. Reading, editing and deleting stay admin-only.
-- ================================================================

drop policy if exists "Website adds enquiries" on public.partnership_enquiries;
drop policy if exists "Website adds applications" on public.job_applications;
drop policy if exists "Website uploads CVs" on storage.objects;
create policy "Website adds enquiries" on public.partnership_enquiries for insert to anon with check (true);
create policy "Website adds applications" on public.job_applications for insert to anon with check (true);
create policy "Website uploads CVs" on storage.objects for insert to anon with check (bucket_id = 'cvs');

select 'Step 3 done' as status;
