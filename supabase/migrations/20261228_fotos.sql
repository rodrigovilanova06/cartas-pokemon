-- Fotos das cartas na conta. Espaço privado: o caminho é <identificador da pessoa>/<id da foto>, e cada pessoa só chega à pasta dela.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('fotos', 'fotos', false, 409600, array['image/jpeg', 'image/webp', 'image/png'])
  on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
-- o plano grátis tem 1 GB para todos: até 600 fotos por pessoa
create or replace function public.fotos_ha_espaco() returns boolean language sql stable security definer set search_path = '' as $$
  select count(*) < 600 from storage.objects where bucket_id = 'fotos' and name like auth.uid()::text || '/%' $$;
revoke all on function public.fotos_ha_espaco() from public, anon;
grant execute on function public.fotos_ha_espaco() to authenticated;
create policy "fotos: ver as minhas" on storage.objects for select to authenticated using (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "fotos: guardar as minhas" on storage.objects for insert to authenticated with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select auth.uid())::text and name ~ '^[0-9a-f-]{36}/[A-Za-z0-9_]{4,40}$' and public.fotos_ha_espaco());
create policy "fotos: apagar as minhas" on storage.objects for delete to authenticated using (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select auth.uid())::text);
