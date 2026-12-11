-- Le suivi du radar dans Supabase : pistes produits, palmarès Amazon.fr contre Jumia, appels, ventes.
--
-- Tout vit dans le schéma « suivi », que l'API publique de Supabase n'expose pas : seuls le
-- connecteur Supabase de Claude (au nom du propriétaire) et, plus tard, le serveur y accèdent.
-- La sécurité par ligne est activée sur chaque table, sans aucune règle d'accès public.
-- Aucune donnée personnelle de client : les ventes sont des totaux par produit.
--
-- On écrit par les fonctions suivi.enregistrer, suivi.noter_palmares et suivi.supprimer,
-- on lit par suivi.tout(). Elles reçoivent du JSON : aucune valeur saisie n'est collée dans du SQL.
-- Ce fichier peut être rejoué : il ne supprime aucune donnée.

create schema if not exists suivi;
revoke all on schema suivi from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then execute 'revoke all on schema suivi from anon'; end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then execute 'revoke all on schema suivi from authenticated'; end if;
end $$;

comment on schema suivi is
  'Suivi du radar de tendances, tenu par son propriétaire. Lire : select suivi.tout(). '
  'Écrire : select suivi.enregistrer(''pistes''|''appels''|''ventes'', ''{...}''::jsonb) (avec "id" pour modifier), '
  'select suivi.noter_palmares(''amazon''|''jumia'', ''maison'', ''["produit n°1", "produit n°2"]''::jsonb), '
  'select suivi.supprimer(table, id). Montants en dirhams (MAD) sauf prix d''achat en euros si devise_achat = EUR. '
  'Jamais de nom, téléphone ou adresse de client.';

-- Pistes produits : de l'idée à la vente.
create table if not exists suivi.pistes (
  id bigint generated always as identity primary key,
  produit text not null check (length(produit) between 1 and 200),
  rayon text check (length(rayon) <= 60),
  origine text not null default 'autre' check (origine in ('radar', 'palmares', 'reperage', 'autre')),
  statut text not null default 'a_etudier'
    check (statut in ('a_etudier', 'prix_demande', 'commande', 'en_vente', 'vendu', 'abandonne')),
  canal text check (canal in ('magasin', 'jumia', 'les_deux')),
  fournisseur text check (length(fournisseur) <= 200),
  ville text check (length(ville) <= 80),
  prix_achat numeric(12, 2) check (prix_achat >= 0),
  devise_achat text not null default 'MAD' check (devise_achat in ('MAD', 'EUR')),
  prix_vente numeric(12, 2) check (prix_vente >= 0),
  quantite integer check (quantite >= 0),
  notes text check (length(notes) <= 2000),
  cree_le timestamptz not null default now(),
  maj_le timestamptz not null default now()
);
comment on table suivi.pistes is
  'Une ligne par produit suivi. statut : a_etudier, prix_demande, commande, en_vente, vendu, abandonne. '
  'canal : magasin, jumia, les_deux. prix_achat dans devise_achat (MAD ou EUR), prix_vente en MAD.';

-- Chaque changement de statut d'une piste, pour les relances (« prix demandé il y a 8 jours »).
create table if not exists suivi.pistes_journal (
  id bigint generated always as identity primary key,
  piste_id bigint not null references suivi.pistes (id) on delete cascade,
  statut text not null,
  le timestamptz not null default now()
);
create index if not exists pistes_journal_piste on suivi.pistes_journal (piste_id, le desc);
comment on table suivi.pistes_journal is 'Rempli tout seul à chaque création de piste ou changement de statut.';

-- Palmarès : les meilleures ventes relevées à la main ; une liste = mêmes site, rayon et saisi_le.
create table if not exists suivi.palmares (
  id bigint generated always as identity primary key,
  site text not null check (site in ('amazon', 'jumia')),
  rayon text not null check (rayon ~ '^[a-z0-9_]{1,30}$'),
  rang integer not null check (rang between 1 and 30),
  produit text not null check (length(produit) between 1 and 200),
  releve_le date not null default current_date,
  saisi_le timestamptz not null default now()
);
create index if not exists palmares_liste on suivi.palmares (site, rayon, saisi_le desc);
comment on table suivi.palmares is
  'Meilleures ventes Amazon.fr (site amazon) et Jumia Maroc (site jumia), rayon maison, beaute, cadeaux… '
  'Écrire une liste entière avec suivi.noter_palmares ; la plus récente de chaque site et rayon compte.';

-- Appels et rendez-vous avec les professionnels et les fournisseurs.
create table if not exists suivi.appels (
  id bigint generated always as identity primary key,
  qui text not null check (length(qui) between 1 and 200),
  objet text check (length(objet) <= 200),
  resultat text not null default 'a_faire'
    check (resultat in ('a_faire', 'a_rappeler', 'interesse', 'commande', 'pas_interesse', 'sans_reponse')),
  rappeler_le date,
  notes text check (length(notes) <= 2000),
  le timestamptz not null default now(),
  maj_le timestamptz not null default now()
);
comment on table suivi.appels is
  'qui : le commerce ou le fournisseur (pas de particulier). resultat : a_faire, a_rappeler, interesse, '
  'commande, pas_interesse, sans_reponse. rappeler_le : la date de relance.';

-- Ventes : des totaux par jour, canal et produit, jamais de client.
create table if not exists suivi.ventes (
  id bigint generated always as identity primary key,
  jour date not null default current_date,
  canal text not null check (canal in ('magasin', 'jumia', 'autre')),
  produit text not null check (length(produit) between 1 and 200),
  quantite integer not null default 1 check (quantite > 0),
  montant numeric(12, 2) not null check (montant >= 0),
  piste_id bigint references suivi.pistes (id) on delete set null,
  notes text check (length(notes) <= 500),
  cree_le timestamptz not null default now()
);
create index if not exists ventes_jour on suivi.ventes (jour desc);
comment on table suivi.ventes is 'montant : le total encaissé en MAD pour la quantité. Aucun nom ni numéro de client.';

alter table suivi.pistes enable row level security;
alter table suivi.pistes_journal enable row level security;
alter table suivi.palmares enable row level security;
alter table suivi.appels enable row level security;
alter table suivi.ventes enable row level security;

create or replace function suivi._maj_le() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.maj_le := now();
  return new;
end $$;

create or replace function suivi._journal_piste() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.statut is distinct from old.statut then
    insert into suivi.pistes_journal (piste_id, statut) values (new.id, new.statut);
  end if;
  return null;
end $$;

drop trigger if exists maj_le on suivi.pistes;
create trigger maj_le before update on suivi.pistes for each row execute function suivi._maj_le();
drop trigger if exists maj_le on suivi.appels;
create trigger maj_le before update on suivi.appels for each row execute function suivi._maj_le();
drop trigger if exists journal on suivi.pistes;
create trigger journal after insert or update of statut on suivi.pistes
  for each row execute function suivi._journal_piste();

-- Les champs qu'on peut écrire, table par table.
create or replace function suivi._champs(tbl text) returns text[]
language sql immutable set search_path = '' as $$
  select case tbl
    when 'pistes' then array['produit', 'rayon', 'origine', 'statut', 'canal', 'fournisseur', 'ville',
                             'prix_achat', 'devise_achat', 'prix_vente', 'quantite', 'notes']
    when 'appels' then array['qui', 'objet', 'resultat', 'rappeler_le', 'notes', 'le']
    when 'ventes' then array['jour', 'canal', 'produit', 'quantite', 'montant', 'piste_id', 'notes']
  end
$$;

-- Crée une ligne (sans "id") ou modifie les seuls champs donnés (avec "id"). Rend la ligne écrite.
create or replace function suivi.enregistrer(tbl text, ligne jsonb) returns jsonb
language plpgsql set search_path = '' as $$
declare
  champs text[] := suivi._champs(tbl);
  k text;
  liste text;
  valeurs text;
  res jsonb;
begin
  if champs is null then
    raise exception 'Table inconnue : % (pistes, appels ou ventes).', tbl;
  end if;
  if ligne is null or jsonb_typeof(ligne) <> 'object' then
    raise exception 'La ligne doit être un objet JSON.';
  end if;
  for k in select jsonb_object_keys(ligne) loop
    if k <> 'id' and not (k = any (champs)) then
      raise exception 'Champ inconnu pour % : %.', tbl, k;
    end if;
  end loop;
  if ligne ? 'id' then
    select string_agg(format('%I = r.%I', c, c), ', ') into liste from unnest(champs) c where ligne ? c;
    if liste is null then
      raise exception 'Rien à modifier.';
    end if;
    execute format('update suivi.%I t set %s from jsonb_populate_record(null::suivi.%I, $1) r '
                   'where t.id = ($1 ->> ''id'')::bigint returning to_jsonb(t)', tbl, liste, tbl)
      using ligne into res;
    if res is null then
      raise exception 'Ligne % introuvable dans %.', ligne ->> 'id', tbl;
    end if;
  else
    select string_agg(format('%I', c), ', '), string_agg(format('r.%I', c), ', ')
      into liste, valeurs from unnest(champs) c where ligne ? c;
    if liste is null then
      raise exception 'Ligne vide.';
    end if;
    execute format('insert into suivi.%I as t (%s) select %s from jsonb_populate_record(null::suivi.%I, $1) r '
                   'returning to_jsonb(t)', tbl, liste, valeurs, tbl)
      using ligne into res;
  end if;
  return res;
end $$;

-- Remplace la liste d'un site pour un rayon : les produits dans l'ordre, du n° 1 au n° 30 au plus.
create or replace function suivi.noter_palmares(site text, rayon text, produits jsonb, releve_le date default null)
returns jsonb
language plpgsql set search_path = '' as $$
declare
  quand timestamptz := clock_timestamp();
  res jsonb;
begin
  if produits is null or jsonb_typeof(produits) <> 'array' or jsonb_array_length(produits) = 0 then
    raise exception 'Liste vide : écrivez les produits, du n° 1 au n° 10.';
  end if;
  if jsonb_array_length(produits) > 30 then
    raise exception 'Trente produits au plus par liste.';
  end if;
  with nouveaux as (
    insert into suivi.palmares as p (site, rayon, rang, produit, releve_le, saisi_le)
    select noter_palmares.site, noter_palmares.rayon, e.n::integer, btrim(e.v), coalesce(noter_palmares.releve_le, current_date), quand
    from jsonb_array_elements_text(produits) with ordinality as e (v, n)
    returning p.*
  )
  select jsonb_agg(to_jsonb(n) order by n.rang) into res from nouveaux n;
  return res;
end $$;

-- Supprime une ligne. Pour le palmarès, supprime toute la liste à laquelle la ligne appartient.
create or replace function suivi.supprimer(tbl text, ligne_id bigint) returns integer
language plpgsql set search_path = '' as $$
declare
  n integer;
begin
  if tbl = 'palmares' then
    delete from suivi.palmares p using suivi.palmares x
      where x.id = ligne_id and p.site = x.site and p.rayon = x.rayon and p.saisi_le = x.saisi_le;
  elsif suivi._champs(tbl) is not null then
    execute format('delete from suivi.%I where id = $1', tbl) using ligne_id;
  else
    raise exception 'Table inconnue : %.', tbl;
  end if;
  get diagnostics n = row_count;
  return n;
end $$;

-- Tout le suivi en un objet JSON. complet = false : la dernière liste de chaque palmarès,
-- les 300 derniers changements de statut et les ventes des 400 derniers jours ; true : tout, pour la copie.
create or replace function suivi.tout(complet boolean default false) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'pistes', coalesce((select jsonb_agg(to_jsonb(p) order by p.maj_le desc, p.id) from suivi.pistes p), '[]'::jsonb),
    'journal', coalesce((select jsonb_agg(to_jsonb(j) order by j.le desc)
                         from (select * from suivi.pistes_journal order by le desc
                               limit case when complet then null else 300 end) j), '[]'::jsonb),
    'palmares', coalesce((select jsonb_agg(to_jsonb(p) order by p.site, p.rayon, p.saisi_le desc, p.rang)
                          from suivi.palmares p
                          where complet or p.saisi_le = (select max(x.saisi_le) from suivi.palmares x
                                                         where x.site = p.site and x.rayon = p.rayon)), '[]'::jsonb),
    'appels', coalesce((select jsonb_agg(to_jsonb(a) order by a.rappeler_le nulls last, a.le desc, a.id)
                        from suivi.appels a), '[]'::jsonb),
    'ventes', coalesce((select jsonb_agg(to_jsonb(v) order by v.jour desc, v.id desc) from suivi.ventes v
                        where complet or v.jour >= current_date - 400), '[]'::jsonb),
    'lu_le', now()
  )
$$;

revoke all on all functions in schema suivi from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on all functions in schema suivi from anon';
    execute 'revoke all on all tables in schema suivi from anon';
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    execute 'revoke all on all functions in schema suivi from authenticated';
    execute 'revoke all on all tables in schema suivi from authenticated';
  end if;
end $$;
