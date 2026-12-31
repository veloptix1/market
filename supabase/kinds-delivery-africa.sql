-- 1. Type de produit et zones de livraison
alter table products add column if not exists kind text not null default 'physique';
do $$ begin
  alter table products add constraint products_kind_check check (kind in ('physique', 'formation', 'en_ligne', 'service'));
exception when duplicate_object then null;
end $$;
alter table products add column if not exists delivery jsonb not null default '[]'::jsonb;

-- 2. Commande : ville et détails de la zone choisie
alter table orders add column if not exists city text;
alter table orders add column if not exists zone_note text;

-- 3. Les 54 pays d'Afrique (ajout uniquement, sans écraser les réglages admin)
insert into countries (code, name, dial_code, active, buy_open, ship_open) values
  ('DZ','Algérie','+213',true,false,true), ('AO','Angola','+244',true,false,true),
  ('BJ','Bénin','+229',true,false,true), ('BW','Botswana','+267',true,false,true),
  ('BF','Burkina Faso','+226',true,false,true), ('BI','Burundi','+257',true,false,true),
  ('CV','Cap-Vert','+238',true,false,true), ('CF','République centrafricaine','+236',true,false,true),
  ('TD','Tchad','+235',true,false,true), ('KM','Comores','+269',true,false,true),
  ('CG','Congo','+242',true,false,true), ('CD','RD Congo','+243',true,false,true),
  ('DJ','Djibouti','+253',true,false,true), ('GQ','Guinée équatoriale','+240',true,false,true),
  ('ER','Érythrée','+291',true,false,true), ('SZ','Eswatini','+268',true,false,true),
  ('ET','Éthiopie','+251',true,false,true), ('GA','Gabon','+241',true,false,true),
  ('GM','Gambie','+220',true,false,true), ('GH','Ghana','+233',true,false,true),
  ('GN','Guinée','+224',true,false,true), ('GW','Guinée-Bissau','+245',true,false,true),
  ('KE','Kenya','+254',true,false,true), ('LS','Lesotho','+266',true,false,true),
  ('LR','Libéria','+231',true,false,true), ('LY','Libye','+218',true,false,true),
  ('MG','Madagascar','+261',true,false,true), ('MW','Malawi','+265',true,false,true),
  ('ML','Mali','+223',true,false,true), ('MR','Mauritanie','+222',true,false,true),
  ('MU','Maurice','+230',true,false,true), ('MA','Maroc','+212',true,false,true),
  ('MZ','Mozambique','+258',true,false,true), ('NA','Namibie','+264',true,false,true),
  ('NE','Niger','+227',true,false,true), ('NG','Nigeria','+234',true,false,true),
  ('RW','Rwanda','+250',true,false,true), ('ST','São Tomé-et-Principe','+239',true,false,true),
  ('SC','Seychelles','+248',true,false,true), ('SL','Sierra Leone','+232',true,false,true),
  ('SO','Somalie','+252',true,false,true), ('ZA','Afrique du Sud','+27',true,false,true),
  ('SS','Soudan du Sud','+211',true,false,true), ('SD','Soudan','+249',true,false,true),
  ('TZ','Tanzanie','+255',true,false,true), ('TG','Togo','+228',true,false,true),
  ('TN','Tunisie','+216',true,false,true), ('UG','Ouganda','+256',true,false,true),
  ('ZM','Zambie','+260',true,false,true), ('ZW','Zimbabwe','+263',true,false,true)
on conflict (code) do update set
  name = coalesce(countries.name, excluded.name),
  dial_code = coalesce(countries.dial_code, excluded.dial_code);

-- 4. Villes : capitales et grandes villes (l'admin pourra en ajouter)
insert into cities (country, name) values
  ('DZ','Alger'),('DZ','Oran'),('AO','Luanda'),('BJ','Cotonou'),('BJ','Porto-Novo'),
  ('BW','Gaborone'),('BF','Ouagadougou'),('BI','Gitega'),('CV','Praia'),('CF','Bangui'),
  ('TD','N''Djamena'),('KM','Moroni'),('CG','Brazzaville'),('CD','Kinshasa'),('CD','Lubumbashi'),
  ('DJ','Djibouti'),('GQ','Malabo'),('ER','Asmara'),('SZ','Mbabane'),('ET','Addis-Abeba'),
  ('GA','Libreville'),('GM','Banjul'),('GH','Accra'),('GH','Kumasi'),('GN','Conakry'),
  ('GW','Bissau'),('KE','Nairobi'),('KE','Mombasa'),('LS','Maseru'),('LR','Monrovia'),
  ('LY','Tripoli'),('MG','Antananarivo'),('MW','Lilongwe'),('ML','Bamako'),('MR','Nouakchott'),
  ('MU','Port-Louis'),('MA','Rabat'),('MA','Casablanca'),('MZ','Maputo'),('NA','Windhoek'),
  ('NE','Niamey'),('NG','Abuja'),('NG','Lagos'),('NG','Kano'),('NG','Port Harcourt'),
  ('RW','Kigali'),('ST','São Tomé'),('SC','Victoria'),('SL','Freetown'),('SO','Mogadiscio'),
  ('ZA','Pretoria'),('ZA','Johannesburg'),('ZA','Le Cap'),('ZA','Durban'),('SS','Juba'),
  ('SD','Khartoum'),('TZ','Dodoma'),('TZ','Dar es Salaam'),('TG','Lomé'),('TN','Tunis'),
  ('TN','Sfax'),('UG','Kampala'),('ZM','Lusaka'),('ZW','Harare'),('ZW','Bulawayo'),
  ('SN','Thiès'),('EG','Alexandrie'),('CI','Bouaké'),('CM','Bafoussam')
on conflict (country, name) do nothing;

notify pgrst, 'reload schema';
