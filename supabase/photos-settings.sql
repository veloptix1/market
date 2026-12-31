-- Nombre maximum de photos par produit (réglé par l'admin)
insert into app_settings (key, value) values ('max_photos', '6')
on conflict (key) do nothing;

notify pgrst, 'reload schema';
