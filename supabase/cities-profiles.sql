-- Villes par pays (gérées par l'admin)
create table if not exists cities (
  id bigint generated always as identity primary key,
  country char(2) not null references countries (code) on delete cascade,
  name text not null,
  active boolean not null default true,
  unique (country, name)
);

alter table cities enable row level security;
drop policy if exists read_active_cities on cities;
drop policy if exists admin_cities on cities;
create policy read_active_cities on cities for select using (active or is_admin());
create policy admin_cities on cities for all using (is_admin()) with check (is_admin());

insert into cities (country, name) values
  ('CN', 'Shanghai'), ('CN', 'Guangzhou'), ('CN', 'Shenzhen'), ('CN', 'Yiwu'), ('CN', 'Pékin'),
  ('EG', 'Le Caire'), ('EG', 'Alexandrie'), ('EG', 'Gizeh'),
  ('SN', 'Dakar'), ('SN', 'Thiès'), ('SN', 'Saint-Louis'),
  ('CM', 'Douala'), ('CM', 'Yaoundé'), ('CM', 'Bafoussam'),
  ('CI', 'Abidjan'), ('CI', 'Bouaké'), ('CI', 'Yamoussoukro')
on conflict (country, name) do nothing;

-- Quartier et ville du client
alter table profiles add column if not exists city text;
alter table profiles add column if not exists neighborhood text;

create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  ref text := nullif(upper(new.raw_user_meta_data->>'referred_by'), '');
begin
  if ref is not null and not exists (select 1 from profiles where referral_code = ref) then
    ref := null;
  end if;

  insert into profiles (user_id, username, country, phone, whatsapp, activity, address, city, neighborhood, referred_by)
  values (
    new.id,
    lower(new.raw_user_meta_data->>'username'),
    new.raw_user_meta_data->>'country',
    new.raw_user_meta_data->>'phone',
    new.raw_user_meta_data->>'whatsapp',
    new.raw_user_meta_data->>'activity',
    new.raw_user_meta_data->>'address',
    new.raw_user_meta_data->>'city',
    new.raw_user_meta_data->>'neighborhood',
    ref
  );
  return new;
end $$;
