create table if not exists onboarding_screens (
  id int primary key check (id between 1 and 4),
  position int not null unique check (position between 1 and 4),
  title text not null,
  body text not null default '',
  image_url text,
  cta_label text not null default 'Continuer',
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table onboarding_screens enable row level security;
create policy read_onboarding on onboarding_screens for select using (true);
create policy admin_onboarding on onboarding_screens for all using (is_admin()) with check (is_admin());
create policy read_self_admin on admins for select using (user_id = auth.uid());

insert into onboarding_screens (id, position, title, body, cta_label) values
(1, 1, 'Bienvenue sur Import', 'Achetez les produits des pays que nous ouvrons, directement à la source.', 'Continuer'),
(2, 2, 'Choisissez votre pays', 'Chaque produit indique son pays d''origine, son prix et son délai de livraison.', 'Continuer'),
(3, 3, 'Précommandez en sécurité', 'Vous payez un acompte de 30 %. Le reste est réglé à l''arrivée.', 'Continuer'),
(4, 4, 'Suivez votre commande', 'De l''achat jusqu''à la livraison, chaque étape est visible dans votre compte.', 'Commencer')
on conflict (id) do nothing;
