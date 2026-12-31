-- 1. Catégories et lien produit -> catégorie
create table if not exists product_categories (
  id bigint generated always as identity primary key,
  name text unique not null,
  active boolean not null default true
);

alter table product_categories enable row level security;
drop policy if exists read_categories on product_categories;
drop policy if exists admin_categories on product_categories;
create policy read_categories on product_categories for select using (active or is_admin());
create policy admin_categories on product_categories for all using (is_admin()) with check (is_admin());

insert into product_categories (name) values ('Électronique'), ('Maison'), ('Mode'), ('Beauté')
on conflict (name) do nothing;

alter table products add column if not exists category_id bigint;
alter table products add column if not exists description text;
alter table products add column if not exists image_url text;

do $$ begin
  alter table products
    add constraint products_category_fk foreign key (category_id) references product_categories (id) on delete set null;
exception when duplicate_object then null;
end $$;

-- 2. Pages activables / désactivables par l'admin
create table if not exists app_pages (
  key text primary key,
  label text not null,
  path text not null,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table app_pages enable row level security;
drop policy if exists read_pages on app_pages;
drop policy if exists admin_pages on app_pages;
create policy read_pages on app_pages for select using (true);
create policy admin_pages on app_pages for all using (is_admin()) with check (is_admin());

insert into app_pages (key, label, path) values
  ('accueil', 'Accueil', '/'),
  ('inscription', 'Inscription', '/inscription'),
  ('connexion', 'Connexion', '/connexion'),
  ('catalogue', 'Catalogue', '/dashboard'),
  ('publier', 'Publier', '/dashboard/publier'),
  ('precommandes', 'Précom', '/dashboard/precommandes'),
  ('profil', 'Profil', '/dashboard/profil'),
  ('gains', 'Gains', '/dashboard/gains')
on conflict (key) do nothing;

notify pgrst, 'reload schema';
