-- Contrôle des produits partenaires par l'admin
alter table affiliate_links add column if not exists show_in_catalog boolean not null default false;
alter table affiliate_links add column if not exists category_id bigint references product_categories (id) on delete set null;
alter table affiliate_links add column if not exists promo_label text;
alter table affiliate_links add column if not exists promo_ends_at timestamptz;
alter table affiliate_links add column if not exists catalog_position int not null default 0;

-- Une actualité peut pointer vers un produit partenaire
alter table news add column if not exists affiliate_link_id bigint references affiliate_links (id) on delete set null;

notify pgrst, 'reload schema';
