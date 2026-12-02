-- ================================================================
-- MEDITERRA · STEP 2 · Only admins can change site images
-- Run this AFTER you have logged in to the new admin panel successfully.
-- Until now anyone with the public key could upload, replace or delete
-- your site images. Visitors can still see them.
-- ================================================================

-- Table of image slots
drop policy if exists "Anyone can insert images" on public.site_images;
drop policy if exists "Anyone can update images" on public.site_images;
drop policy if exists "Anyone can delete images" on public.site_images;
drop policy if exists "Admins insert images" on public.site_images;
drop policy if exists "Admins update images" on public.site_images;
drop policy if exists "Admins delete images" on public.site_images;
create policy "Admins insert images" on public.site_images for insert to authenticated with check (public.is_admin());
create policy "Admins update images" on public.site_images for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins delete images" on public.site_images for delete to authenticated using (public.is_admin());

-- Image files
drop policy if exists "Anyone can upload images" on storage.objects;
drop policy if exists "Anyone can update images" on storage.objects;
drop policy if exists "Anyone can delete images" on storage.objects;
drop policy if exists "Admins upload images" on storage.objects;
drop policy if exists "Admins update image files" on storage.objects;
drop policy if exists "Admins delete image files" on storage.objects;
create policy "Admins upload images" on storage.objects for insert to authenticated with check (bucket_id = 'mediterra-images' and public.is_admin());
create policy "Admins update image files" on storage.objects for update to authenticated using (bucket_id = 'mediterra-images' and public.is_admin());
create policy "Admins delete image files" on storage.objects for delete to authenticated using (bucket_id = 'mediterra-images' and public.is_admin());

select 'Step 2 done' as status;
