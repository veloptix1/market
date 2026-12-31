-- Stockage des images d'administration : lecture publique, envoi réservé aux admins
insert into storage.buckets (id, name, public) values ('medias', 'medias', true)
on conflict (id) do nothing;

drop policy if exists medias_read on storage.objects;
drop policy if exists medias_admin_insert on storage.objects;
drop policy if exists medias_admin_delete on storage.objects;
create policy medias_read on storage.objects for select using (bucket_id = 'medias');
create policy medias_admin_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'medias' and is_admin());
create policy medias_admin_delete on storage.objects for delete to authenticated
  using (bucket_id = 'medias' and is_admin());

notify pgrst, 'reload schema';
