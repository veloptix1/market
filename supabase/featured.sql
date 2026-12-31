-- Produits en vedette (choisis par l'admin)
alter table products add column if not exists featured boolean not null default false;

-- Seul un admin peut mettre un produit en vedette
create or replace function protect_featured() returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if new.featured is distinct from old.featured and not is_admin() then
    raise exception 'Seul un administrateur peut mettre un produit en vedette';
  end if;
  return new;
end $$;

drop trigger if exists products_protect_featured on products;
create trigger products_protect_featured
  before update on products
  for each row execute function protect_featured();

notify pgrst, 'reload schema';
