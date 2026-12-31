-- Réglages généraux de l'application (nom, logo, lien de téléchargement), gérés par l'admin
create table if not exists app_settings (
  key text primary key,
  value text not null default ''
);

alter table app_settings enable row level security;
drop policy if exists read_settings on app_settings;
drop policy if exists admin_settings on app_settings;
create policy read_settings on app_settings for select using (true);
create policy admin_settings on app_settings for all using (is_admin()) with check (is_admin());

insert into app_settings (key, value) values
  ('app_name', 'MARKET'),
  ('app_logo_url', ''),
  ('download_url', '')
on conflict (key) do nothing;

notify pgrst, 'reload schema';
