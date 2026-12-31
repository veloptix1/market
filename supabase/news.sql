-- Actualités affichées en carrousel sur le catalogue (gérées par l'admin)
create table if not exists news (
  id bigint generated always as identity primary key,
  title text not null,
  body text not null default '',
  image_url text,
  link_url text,
  active boolean not null default true,
  position int not null default 0,
  created_at timestamptz not null default now()
);

alter table news enable row level security;
drop policy if exists read_news on news;
drop policy if exists admin_news on news;
create policy read_news on news for select using (active or is_admin());
create policy admin_news on news for all using (is_admin()) with check (is_admin());

insert into news (title, body)
select * from (values
  ('Bienvenue sur MARKET', 'Achetez à la source et faites-vous livrer dans votre pays.'),
  ('Nouveaux pays ouverts', 'Des produits d''Afrique et de Chine sont disponibles à la commande.')
) as v(title, body)
where not exists (select 1 from news);

notify pgrst, 'reload schema';
