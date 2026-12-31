create table if not exists countries (
  code char(2) primary key check (code ~ '^[A-Z]{2}$'),
  buy_open boolean not null default false,
  ship_open boolean not null default false
);

create table if not exists products (
  id bigint generated always as identity primary key,
  name text not null,
  origin char(2) not null references countries,
  price_usd numeric(12,2) not null check (price_usd > 0),
  lead_days int not null check (lead_days > 0),
  active boolean not null default true
);

alter table countries enable row level security;
alter table products enable row level security;

drop policy if exists read_countries on countries;
create policy read_countries on countries for select using (true);

drop policy if exists read_products on products;
drop policy if exists admin_products on products;
create policy read_products on products for select using (active or is_admin());
create policy admin_products on products for all using (is_admin()) with check (is_admin());

insert into countries (code, buy_open, ship_open) values ('CN', true, true), ('EG', true, true)
on conflict (code) do nothing;

insert into products (name, origin, price_usd, lead_days)
select * from (values
  ('Exemple : écouteurs sans fil', 'CN', 12.00, 25),
  ('Exemple : draps en coton', 'EG', 28.00, 18)
) as v(name, origin, price_usd, lead_days)
where not exists (select 1 from products);
