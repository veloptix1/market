-- Champs du profil : photo et préférences
alter table profiles add column if not exists avatar_url text;
alter table profiles add column if not exists settings jsonb not null default '{}'::jsonb;

drop policy if exists update_own_profile on profiles;
create policy update_own_profile on profiles for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Adresses de livraison multiples
create table if not exists addresses (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  label text not null,
  country char(2) not null references countries (code),
  city text not null,
  neighborhood text not null,
  details text,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

alter table addresses enable row level security;
drop policy if exists own_addresses on addresses;
create policy own_addresses on addresses for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Photos de profil : chacun ne peut envoyer que dans son dossier
insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true)
on conflict (id) do nothing;

drop policy if exists avatars_read on storage.objects;
drop policy if exists avatars_insert on storage.objects;
drop policy if exists avatars_update on storage.objects;
create policy avatars_read on storage.objects for select using (bucket_id = 'avatars');
create policy avatars_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy avatars_update on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

notify pgrst, 'reload schema';
