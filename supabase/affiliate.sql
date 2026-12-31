-- Produits partenaires (liens d'affiliation), gérés par l'admin
create table if not exists affiliate_links (
  id bigint generated always as identity primary key,
  platform text not null,
  title text not null,
  description text,
  image_url text,
  price_label text,
  url text not null check (url like 'https://%'),
  active boolean not null default true,
  position int not null default 0,
  created_at timestamptz not null default now()
);

alter table affiliate_links enable row level security;
drop policy if exists read_active_links on affiliate_links;
drop policy if exists admin_links on affiliate_links;
create policy read_active_links on affiliate_links for select using (active or is_admin());
create policy admin_links on affiliate_links for all using (is_admin()) with check (is_admin());

-- Clics sur les liens (pour mesurer, côté admin)
create table if not exists affiliate_clicks (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users on delete set null default auth.uid(),
  link_id bigint not null references affiliate_links (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table affiliate_clicks enable row level security;
drop policy if exists insert_own_clicks on affiliate_clicks;
drop policy if exists admin_read_clicks on affiliate_clicks;
create policy insert_own_clicks on affiliate_clicks for insert to authenticated with check (user_id = auth.uid());
create policy admin_read_clicks on affiliate_clicks for select using (is_admin());

notify pgrst, 'reload schema';
