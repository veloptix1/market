-- Pays : gérés par l'admin (ajouter, activer, désactiver)
alter table countries add column if not exists name text;
alter table countries add column if not exists dial_code text;
alter table countries add column if not exists active boolean not null default true;

drop policy if exists read_countries on countries;
drop policy if exists read_active_countries on countries;
drop policy if exists admin_countries on countries;
create policy read_active_countries on countries for select using (active or is_admin());
create policy admin_countries on countries for all using (is_admin()) with check (is_admin());

insert into countries (code, name, dial_code, active, buy_open, ship_open) values
  ('CN', 'Chine', '+86', true, true, true),
  ('EG', 'Égypte', '+20', true, true, true),
  ('SN', 'Sénégal', '+221', true, true, true),
  ('CM', 'Cameroun', '+237', true, true, true),
  ('CI', 'Côte d''Ivoire', '+225', true, true, true)
on conflict (code) do update set
  name = coalesce(countries.name, excluded.name),
  dial_code = coalesce(countries.dial_code, excluded.dial_code);

-- Profils clients
create table if not exists profiles (
  user_id uuid primary key references auth.users on delete cascade,
  username text unique not null check (username ~ '^[a-z0-9_]{3,20}$'),
  country char(2) references countries (code),
  phone text not null,
  whatsapp text not null,
  activity text not null,
  address text not null,
  referral_code text unique not null default upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8)),
  referred_by text,
  created_at timestamptz not null default now()
);

alter table profiles enable row level security;
drop policy if exists read_own_profile on profiles;
create policy read_own_profile on profiles for select using (user_id = auth.uid() or is_admin());

-- Vérifications publiques (sans révéler les données)
create or replace function username_available(u text) returns boolean
language sql stable security definer set search_path = public
as $$ select not exists (select 1 from profiles where username = lower(u)) $$;

create or replace function referral_valid(c text) returns boolean
language sql stable security definer set search_path = public
as $$ select exists (select 1 from profiles where referral_code = upper(c)) $$;

-- Création automatique du profil à l'inscription
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  ref text := nullif(upper(new.raw_user_meta_data->>'referred_by'), '');
begin
  if ref is not null and not exists (select 1 from profiles where referral_code = ref) then
    ref := null;
  end if;

  insert into profiles (user_id, username, country, phone, whatsapp, activity, address, referred_by)
  values (
    new.id,
    lower(new.raw_user_meta_data->>'username'),
    new.raw_user_meta_data->>'country',
    new.raw_user_meta_data->>'phone',
    new.raw_user_meta_data->>'whatsapp',
    new.raw_user_meta_data->>'activity',
    new.raw_user_meta_data->>'address',
    ref
  );
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();
