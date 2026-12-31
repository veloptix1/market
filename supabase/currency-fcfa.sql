-- 1. Renommer les colonnes : la monnaie de référence devient le FCFA
alter table products rename column price_usd to price_fcfa;
alter table products rename column promo_price_usd to promo_price_fcfa;
alter table orders rename column total_usd to total_fcfa;
alter table orders rename column deposit_usd to deposit_fcfa;
alter table commissions rename column amount_usd to amount_fcfa;

-- 2. Convertir les anciens montants saisis en dollars (taux indicatif : 1 $ = 600 FCFA)
update products set price_fcfa = round(price_fcfa * 600), promo_price_fcfa = round(promo_price_fcfa * 600);
update orders set total_fcfa = round(total_fcfa * 600), deposit_fcfa = round(deposit_fcfa * 600);
update commissions set amount_fcfa = round(amount_fcfa * 600);

-- 3. La commande utilise le nouveau nom des colonnes
create or replace function price_order() returns trigger
language plpgsql security definer set search_path = public
as $$
declare unit numeric;
begin
  select coalesce(p.promo_price_fcfa, p.price_fcfa) into unit
  from products p join countries c on c.code = p.origin
  where p.id = new.product_id and p.active and c.buy_open;
  if unit is null or not exists (select 1 from countries where code = new.destination and ship_open) then
    raise exception 'product or destination unavailable';
  end if;
  new.user_id := auth.uid();
  new.total_fcfa := unit * new.quantity;
  new.deposit_fcfa := round(new.total_fcfa * 0.3);
  new.status := 'awaiting_deposit';
  return new;
end $$;

-- 4. Statistiques de parrainage avec les nouveaux noms
drop function if exists my_referral_stats();
create or replace function my_referral_stats()
returns table (referrals int, pending_fcfa numeric, paid_fcfa numeric)
language sql stable security definer set search_path = public
as $$
  select
    (select count(*)::int from profiles f join profiles me on f.referred_by = me.referral_code where me.user_id = auth.uid()),
    coalesce((select sum(amount_fcfa) from commissions where user_id = auth.uid() and status = 'pending'), 0),
    coalesce((select sum(amount_fcfa) from commissions where user_id = auth.uid() and status = 'paid'), 0)
$$;

notify pgrst, 'reload schema';
