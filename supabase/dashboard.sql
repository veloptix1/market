-- Catégories de produits (gérées par l'admin)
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

-- Champs produit
alter table products add column if not exists category_id bigint references product_categories (id);
alter table products add column if not exists description text;
alter table products add column if not exists image_url text;

-- Commissions (remplies plus tard, quand une commande est validée)
create table if not exists commissions (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  order_id bigint references orders (id) on delete set null,
  amount_usd numeric(12,2) not null check (amount_usd >= 0),
  status text not null default 'pending' check (status in ('pending', 'paid')),
  created_at timestamptz not null default now()
);

alter table commissions enable row level security;
drop policy if exists read_own_commissions on commissions;
drop policy if exists admin_commissions on commissions;
create policy read_own_commissions on commissions for select using (user_id = auth.uid() or is_admin());
create policy admin_commissions on commissions for all using (is_admin()) with check (is_admin());

-- Statistiques de parrainage de l'utilisateur connecté
create or replace function my_referral_stats()
returns table (referrals int, pending_usd numeric, paid_usd numeric)
language sql stable security definer set search_path = public
as $$
  select
    (select count(*)::int from profiles f join profiles me on f.referred_by = me.referral_code where me.user_id = auth.uid()),
    coalesce((select sum(amount_usd) from commissions where user_id = auth.uid() and status = 'pending'), 0),
    coalesce((select sum(amount_usd) from commissions where user_id = auth.uid() and status = 'paid'), 0)
$$;
