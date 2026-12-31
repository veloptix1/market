-- Champs produit pour la publication
alter table products add column if not exists owner_id uuid references auth.users on delete set null default auth.uid();
alter table products add column if not exists promo_price_usd numeric(12,2);
alter table products add column if not exists photos text[] not null default '{}';
alter table products add column if not exists specs jsonb not null default '[]'::jsonb;
alter table products add column if not exists stock int;
alter table products add column if not exists created_at timestamptz not null default now();

do $$ begin
  alter table products add constraint products_promo_lower
    check (promo_price_usd is null or (promo_price_usd > 0 and promo_price_usd < price_usd));
exception when duplicate_object then null;
end $$;

-- Règles : tout le monde voit les produits actifs, le propriétaire voit les siens
drop policy if exists read_products on products;
drop policy if exists create_own_products on products;
drop policy if exists update_own_products on products;
drop policy if exists admin_products on products;
create policy read_products on products for select using (active or owner_id = auth.uid() or is_admin());
create policy create_own_products on products for insert to authenticated with check (owner_id = auth.uid());
create policy update_own_products on products for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy admin_products on products for all using (is_admin()) with check (is_admin());

-- La commande utilise le prix de réduction s'il existe
create or replace function price_order() returns trigger
language plpgsql security definer set search_path = public
as $$
declare unit numeric;
begin
  select coalesce(p.promo_price_usd, p.price_usd) into unit
  from products p join countries c on c.code = p.origin
  where p.id = new.product_id and p.active and c.buy_open;
  if unit is null or not exists (select 1 from countries where code = new.destination and ship_open) then
    raise exception 'product or destination unavailable';
  end if;
  new.user_id := auth.uid();
  new.total_usd := unit * new.quantity;
  new.deposit_usd := round(new.total_usd * 0.3, 2);
  new.status := 'awaiting_deposit';
  return new;
end $$;

-- Stockage des photos
insert into storage.buckets (id, name, public) values ('products', 'products', true)
on conflict (id) do nothing;

drop policy if exists product_photos_read on storage.objects;
drop policy if exists product_photos_insert on storage.objects;
create policy product_photos_read on storage.objects for select using (bucket_id = 'products');
create policy product_photos_insert on storage.objects for insert to authenticated with check (bucket_id = 'products');

notify pgrst, 'reload schema';
