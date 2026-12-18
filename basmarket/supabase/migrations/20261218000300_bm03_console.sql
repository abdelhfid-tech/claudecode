-- BM-03 · La console de l'équipe
-- Tables journal, reglages, categories, signalements ; fonctions de la console.
-- Règles :
--  - la console est réservée à l'équipe (administrateur, modérateur) : chaque
--    fonction console_* (et chaque fonction de décision) le vérifie au début
--    (acces_refuse) ; l'interface aussi. Le coursier n'en fait pas partie ;
--  - catégories, commissions et réglages : administrateur seul ;
--  - le journal est inaltérable : aucun droit ni politique d'écriture directe,
--    et un déclencheur refuse toute modification, suppression ou vidage, même
--    au propriétaire de la base ;
--  - chaque action d'une personne de l'équipe est journalisée, quel que soit le
--    chemin : par déclencheur quand la table peut être écrite (categories,
--    signalements, reglages, interrupteurs), par la fonction sinon
--    (definir_statut_vendeur). Les changements faits par la base elle-même
--    (migrations, données fictives : personne de connecté) ne sont pas des
--    actions de l'équipe et n'y figurent pas ;
--  - la console n'a pas d'interrupteur (fiche BM-03 : « — ») : c'est elle qui
--    allume et éteint les autres. Le bouton « Signaler », visible du public,
--    est derrière l'interrupteur signaler (R10), contrôlé aussi côté serveur.
-- R12 : on ajoute, on ne supprime ni ne renomme rien.

-- ---------------------------------------------------------------------------
-- Contrôles de rôle
-- ---------------------------------------------------------------------------
create or replace function public.exiger_equipe()
returns void
language plpgsql
stable
as $$
begin
  if not public.est_equipe() then raise exception 'acces_refuse' using errcode = '42501'; end if;
end $$;

create or replace function public.exiger_administrateur()
returns void
language plpgsql
stable
as $$
begin
  if not public.a_le_role('administrateur') then raise exception 'acces_refuse' using errcode = '42501'; end if;
end $$;

-- ---------------------------------------------------------------------------
-- journal : chaque action de l'équipe (qui, quoi, quand, sur quoi)
-- ---------------------------------------------------------------------------
create table public.journal (
  id bigint generated always as identity primary key,
  cree_le timestamptz not null default now(),
  -- Pas de clé étrangère : le journal ne dépend d'aucune autre ligne (une
  -- suppression en cascade l'effacerait). Le nom et les rôles de l'auteur
  -- sont copiés au moment de l'action.
  auteur_id uuid,
  auteur_nom text not null default '' check (char_length(auteur_nom) <= 60),
  auteur_roles text[] not null default '{}',
  -- « objet.verbe » : vendeur.verifie, categorie.modifiee, signalement.rejete…
  action text not null check (action ~ '^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$' and char_length(action) <= 60),
  cible_type text not null check (cible_type ~ '^[a-z][a-z0-9_]*$' and char_length(cible_type) <= 40),
  cible_id text check (char_length(cible_id) <= 100),
  cible_libelle text not null default '' check (char_length(cible_libelle) <= 200),
  details jsonb not null default '{}'::jsonb check (jsonb_typeof(details) = 'object')
);

create index journal_chrono on public.journal (cree_le desc, id desc);
create index journal_cible on public.journal (cible_type, cible_id, cree_le desc);

alter table public.journal enable row level security;

-- Lecture : l'équipe seulement. Aucune écriture directe (ni politique ni droit
-- insert, update, delete) : les lignes s'ajoutent par journal_ecrire.
revoke all on public.journal from anon, authenticated;
grant select on public.journal to authenticated;

create policy journal_equipe_lecture on public.journal
  for select to authenticated using (public.est_equipe());

-- Personne ne modifie ni n'efface le journal, même le propriétaire de la base.
create or replace function public.journal_inalterable()
returns trigger
language plpgsql
as $$
begin
  raise exception 'journal_inalterable' using errcode = '42501';
end $$;

create trigger journal_ni_modification_ni_suppression
  before update or delete on public.journal
  for each row execute function public.journal_inalterable();

create trigger journal_pas_de_vidage
  before truncate on public.journal
  for each statement execute function public.journal_inalterable();

-- Écrit une ligne au nom de la personne connectée (jamais d'une autre).
-- Interne : appelée par les fonctions et les déclencheurs de la base.
create or replace function public.journal_ecrire(
  p_action text,
  p_cible_type text,
  p_cible_id text,
  p_cible_libelle text default '',
  p_details jsonb default '{}'::jsonb
)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id bigint;
  p public.profils;
begin
  if auth.uid() is not null then
    select * into p from public.profils where id = auth.uid();
  end if;
  insert into public.journal (auteur_id, auteur_nom, auteur_roles, action, cible_type, cible_id, cible_libelle, details)
  values (
    auth.uid(),
    left(coalesce(p.nom_affiche, ''), 60),
    coalesce(p.roles, '{}'::text[]),
    p_action,
    p_cible_type,
    p_cible_id,
    left(coalesce(p_cible_libelle, ''), 200),
    coalesce(p_details, '{}'::jsonb)
  )
  returning id into v_id;
  return v_id;
end $$;

-- Actions que seule la base écrit elle-même (fonctions et déclencheurs de la
-- console) : journaliser les refuse, pour qu'aucune ligne « a vérifié
-- l'atelier… » ne puisse être écrite sans que l'action ait eu lieu.
create or replace function public.action_journal_reservee(p_action text)
returns boolean
language sql
immutable
as $$
  select p_action = any (array[
    'vendeur.verifie', 'vendeur.suspendu', 'vendeur.en_attente',
    'categorie.creee', 'categorie.modifiee',
    'signalement.retenu', 'signalement.rejete',
    'interrupteur.allume', 'interrupteur.eteint', 'interrupteur.cree', 'interrupteur.commentaire_modifie',
    'interrupteur.profil_ajoute', 'interrupteur.profil_retire',
    'reglage.modifie'
  ])
$$;

-- Pour les briques suivantes : journaliser une action de l'équipe depuis une
-- fonction SQL. Réservé à l'équipe ; l'auteur est toujours la personne connectée.
create or replace function public.journaliser(
  p_action text,
  p_cible_type text,
  p_cible_id text default null,
  p_cible_libelle text default '',
  p_details jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.exiger_equipe();
  if p_action is null or p_action !~ '^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$' or char_length(p_action) > 60
     or p_cible_type is null or p_cible_type !~ '^[a-z][a-z0-9_]*$' or char_length(p_cible_type) > 40
     or char_length(coalesce(p_cible_id, '')) > 100
     or (p_details is not null and jsonb_typeof(p_details) <> 'object') then
    raise exception 'action_journal_invalide';
  end if;
  if public.action_journal_reservee(p_action) then raise exception 'action_journal_reservee'; end if;
  return jsonb_build_object('id', public.journal_ecrire(p_action, p_cible_type, p_cible_id, p_cible_libelle, p_details));
end $$;

-- ---------------------------------------------------------------------------
-- reglages : paramètres métier réglables depuis la console (administrateur)
-- Aucun secret ici (R9) : les réglages sont lisibles par tous (frais de
-- livraison montrés aux acheteurs, par exemple).
-- Une brique ajoute ses clés par sa migration (insert … on conflict do nothing)
-- et passe en_service à vrai quand son code les lit.
-- ---------------------------------------------------------------------------
create table public.reglages (
  cle text primary key check (cle ~ '^[a-z][a-z0-9_]*$' and char_length(cle) <= 60),
  valeur jsonb not null,
  -- Types connus : entier, booleen (vérifiés par reglages_avant_ecriture, que
  -- l'on peut enrichir par create or replace sans toucher à la table).
  type text not null check (type ~ '^[a-z][a-z_]*$' and char_length(type) <= 20),
  minimum bigint,
  maximum bigint,
  -- points_base (1000 = 10 %), centimes, jours, par_jour…
  unite text not null default '' check (unite ~ '^[a-z_]*$' and char_length(unite) <= 20),
  brique text not null check (brique ~ '^BM-[0-9]{2}$'),
  -- Faux tant que la brique qui s'en sert n'est pas construite : la console l'indique.
  en_service boolean not null default false,
  description text not null default '' check (char_length(description) <= 300),
  modifie_le timestamptz not null default now(),
  modifie_par uuid,
  constraint reglages_bornes check (minimum is null or maximum is null or minimum <= maximum)
);

alter table public.reglages enable row level security;

revoke all on public.reglages from anon, authenticated;
grant select on public.reglages to anon, authenticated;
grant update (valeur) on public.reglages to authenticated;

create policy reglages_tous_lecture on public.reglages
  for select to anon, authenticated using (true);

create policy reglages_admin_modification on public.reglages
  for update to authenticated
  using (public.a_le_role('administrateur'))
  with check (public.a_le_role('administrateur'));

-- Vérifie la valeur selon le type et les bornes, à chaque écriture.
create or replace function public.reglages_avant_ecriture()
returns trigger
language plpgsql
as $$
declare
  v_nombre numeric;
begin
  if tg_op = 'UPDATE' and current_user in ('anon', 'authenticated') and (
       new.cle is distinct from old.cle or new.type is distinct from old.type
    or new.minimum is distinct from old.minimum or new.maximum is distinct from old.maximum
    or new.unite is distinct from old.unite or new.brique is distinct from old.brique
    or new.en_service is distinct from old.en_service or new.description is distinct from old.description
  ) then
    raise exception 'acces_refuse' using errcode = '42501';
  end if;
  if new.type = 'entier' then
    if jsonb_typeof(new.valeur) <> 'number' then raise exception 'valeur_reglage_invalide'; end if;
    v_nombre := (new.valeur #>> '{}')::numeric;
    if v_nombre <> trunc(v_nombre) or abs(v_nombre) > 1000000000000000
       or (new.minimum is not null and v_nombre < new.minimum)
       or (new.maximum is not null and v_nombre > new.maximum) then
      raise exception 'valeur_reglage_invalide';
    end if;
    new.valeur := to_jsonb(v_nombre::bigint);
  elsif new.type = 'booleen' then
    if jsonb_typeof(new.valeur) <> 'boolean' then raise exception 'valeur_reglage_invalide'; end if;
  else
    raise exception 'valeur_reglage_invalide';
  end if;
  if tg_op = 'UPDATE' then
    new.modifie_le := now();
    new.modifie_par := auth.uid();
  end if;
  return new;
end $$;

create trigger reglages_avant_ecriture
  before insert or update on public.reglages
  for each row execute function public.reglages_avant_ecriture();

create or replace function public.reglages_journaliser()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and new.valeur is distinct from old.valeur then
    perform public.journal_ecrire('reglage.modifie', 'reglage', new.cle, new.cle,
      jsonb_build_object('avant', old.valeur, 'apres', new.valeur, 'unite', new.unite, 'type', new.type));
  end if;
  return new;
end $$;

create trigger reglages_journaliser
  after update on public.reglages
  for each row execute function public.reglages_journaliser();

-- Valeur d'un réglage (null si la clé n'existe pas). Pour toutes les briques.
create or replace function public.lire_reglage(p_cle text)
returns jsonb
language sql
stable
as $$
  select valeur from public.reglages where cle = p_cle
$$;

-- Valeur entière d'un réglage (centimes, jours, points de base…).
-- Lève reglage_inconnu si la clé n'existe pas ou n'est pas un entier.
create or replace function public.reglage_entier(p_cle text)
returns bigint
language plpgsql
stable
as $$
declare
  v jsonb;
begin
  select valeur into v from public.reglages where cle = p_cle and type = 'entier';
  if v is null then raise exception 'reglage_inconnu' using detail = coalesce(p_cle, ''); end if;
  return (v #>> '{}')::bigint;
end $$;

-- Réglages de départ. Les valeurs des briques suivantes sont des propositions
-- (docs/decisions.md), modifiables depuis la console avant même que la brique
-- qui s'en sert existe (en_service = faux jusque-là).
insert into public.reglages (cle, valeur, type, minimum, maximum, unite, brique, en_service, description) values
  ('commission_par_defaut_pb', '1000', 'entier', 0, 10000, 'points_base', 'BM-03', true,
   'Taux de commission donné à une nouvelle catégorie (1000 = 10 %).'),
  ('signalements_par_jour_max', '10', 'entier', 1, 1000, 'par_jour', 'BM-03', true,
   'Nombre de signalements qu''une même personne peut envoyer en 24 heures.'),
  ('frais_livraison_fes_medina_centimes', '2000', 'entier', 0, 100000, 'centimes', 'BM-05', false,
   'Frais de livraison dans la médina de Fès.'),
  ('frais_livraison_fes_ville_centimes', '3000', 'entier', 0, 100000, 'centimes', 'BM-05', false,
   'Frais de livraison dans Fès, hors médina.'),
  ('frais_livraison_maroc_centimes', '4500', 'entier', 0, 100000, 'centimes', 'BM-05', false,
   'Frais de livraison dans le reste du Maroc.'),
  ('delai_confirmation_auto_jours', '3', 'entier', 1, 30, 'jours', 'BM-05', false,
   'Jours après la livraison au bout desquels la réception est confirmée automatiquement.'),
  ('duree_validite_code_achat_jours', '30', 'entier', 1, 365, 'jours', 'BM-13', false,
   'Jours pendant lesquels un code d''achat sur place reste valable.'),
  ('alerte_commande_bloquee_jours', '7', 'entier', 1, 90, 'jours', 'BM-15', false,
   'Alerte si l''argent d''une commande reste bloqué plus de ce nombre de jours.'),
  ('alerte_reversement_retard_jours', '10', 'entier', 1, 90, 'jours', 'BM-15', false,
   'Alerte si un reversement attend plus de ce nombre de jours après la réception confirmée.')
on conflict (cle) do nothing;

-- ---------------------------------------------------------------------------
-- categories : nom par langue, taux de commission, ouverture aux particuliers
-- ---------------------------------------------------------------------------

-- Noms d'une catégorie : objet { fr, ar, en, es, zgh }, le français obligatoire.
create or replace function public.noms_categorie_valides(p_noms jsonb)
returns boolean
language sql
immutable
as $$
  select coalesce(p_noms is not null
     and jsonb_typeof(p_noms) = 'object'
     and jsonb_typeof(p_noms -> 'fr') = 'string'
     and char_length(btrim(p_noms ->> 'fr')) between 2 and 60
     and not exists (
       select 1 from jsonb_each(p_noms) e
        where e.key not in ('fr', 'ar', 'en', 'es', 'zgh')
           or jsonb_typeof(e.value) <> 'string'
           or char_length(e.value #>> '{}') > 60
     ), false)
$$;

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z][a-z0-9_]{1,39}$'),
  noms jsonb not null check (public.noms_categorie_valides(noms)),
  -- Points de base : 1000 = 10 %. Entier, jamais de flottant (convention Argent).
  taux_commission_pb integer not null default 1000 check (taux_commission_pb between 0 and 10000),
  ouverte_particuliers boolean not null default false,
  interdite boolean not null default false,
  -- Interdite par la règle R6 : reste interdite, quoi qu'on fasse dans la console.
  interdite_r6 boolean not null default false,
  ordre integer not null default 100 check (ordre between 0 and 10000),
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  constraint categories_r6_interdite check (not interdite_r6 or interdite)
);

alter table public.categories enable row level security;

-- Lisibles par tous (rien de personnel) ; les fonctions filtrent les interdites.
revoke all on public.categories from anon, authenticated;
grant select on public.categories to anon, authenticated;
grant insert (code, noms, taux_commission_pb, ouverte_particuliers, interdite, ordre) on public.categories to authenticated;
grant update (noms, taux_commission_pb, ouverte_particuliers, interdite, ordre) on public.categories to authenticated;

create policy categories_tous_lecture on public.categories
  for select to anon, authenticated using (true);

create policy categories_admin_creation on public.categories
  for insert to authenticated with check (public.a_le_role('administrateur'));

create policy categories_admin_modification on public.categories
  for update to authenticated
  using (public.a_le_role('administrateur'))
  with check (public.a_le_role('administrateur'));

-- Garde-fous, quel que soit le chemin d'écriture :
--  - le code et l'identifiant ne changent jamais ; R6 ne se lève pas ;
--  - une catégorie interdite est fermée à tous, particuliers compris.
create or replace function public.categories_avant_ecriture()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'UPDATE' then
    if new.code is distinct from old.code or new.id is distinct from old.id
       or (new.interdite_r6 is distinct from old.interdite_r6 and current_user in ('anon', 'authenticated')) then
      raise exception 'acces_refuse' using errcode = '42501';
    end if;
    if old.interdite_r6 and not new.interdite then raise exception 'categorie_interdite_r6'; end if;
    new.modifie_le := now();
  elsif current_user in ('anon', 'authenticated') then
    new.interdite_r6 := false;
  end if;
  if new.interdite then new.ouverte_particuliers := false; end if;
  return new;
end $$;

create trigger categories_avant_ecriture
  before insert or update on public.categories
  for each row execute function public.categories_avant_ecriture();

-- Journal : création et chaque champ modifié (avant → après).
create or replace function public.categories_journaliser()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_changements jsonb := '{}'::jsonb;
begin
  if auth.uid() is null then return new; end if;
  if tg_op = 'INSERT' then
    perform public.journal_ecrire('categorie.creee', 'categorie', new.id::text, new.noms ->> 'fr',
      jsonb_build_object('code', new.code, 'noms', new.noms, 'taux_commission_pb', new.taux_commission_pb,
                         'ouverte_particuliers', new.ouverte_particuliers, 'interdite', new.interdite));
    return new;
  end if;
  if new.noms is distinct from old.noms then
    v_changements := v_changements || jsonb_build_object('noms', jsonb_build_object('avant', old.noms, 'apres', new.noms));
  end if;
  if new.taux_commission_pb is distinct from old.taux_commission_pb then
    v_changements := v_changements || jsonb_build_object('taux_commission_pb',
      jsonb_build_object('avant', old.taux_commission_pb, 'apres', new.taux_commission_pb));
  end if;
  if new.ouverte_particuliers is distinct from old.ouverte_particuliers then
    v_changements := v_changements || jsonb_build_object('ouverte_particuliers',
      jsonb_build_object('avant', old.ouverte_particuliers, 'apres', new.ouverte_particuliers));
  end if;
  if new.interdite is distinct from old.interdite then
    v_changements := v_changements || jsonb_build_object('interdite',
      jsonb_build_object('avant', old.interdite, 'apres', new.interdite));
  end if;
  if new.ordre is distinct from old.ordre then
    v_changements := v_changements || jsonb_build_object('ordre', jsonb_build_object('avant', old.ordre, 'apres', new.ordre));
  end if;
  if v_changements <> '{}'::jsonb then
    perform public.journal_ecrire('categorie.modifiee', 'categorie', new.id::text, new.noms ->> 'fr',
      jsonb_build_object('changements', v_changements));
  end if;
  return new;
end $$;

create trigger categories_journaliser
  after insert or update on public.categories
  for each row execute function public.categories_journaliser();

-- Code stable d'une catégorie à partir de son nom français (sans accents, « _ »).
create or replace function public.code_depuis_nom(p_nom text)
returns text
language sql
immutable
as $$
  select left(btrim(regexp_replace(
    translate(lower(coalesce(p_nom, '')),
      'àâäáãåçéèêëíìîïñóòôöõúùûüýÿœæ',
      'aaaaaaceeeeiiiinooooouuuuyyoa'),
    '[^a-z0-9]+', '_', 'g'), '_'), 36)
$$;

-- Catégories de départ (étape 3) et catégories interdites à tous (R6). Les
-- noms en amazigh restent à fournir par un locuteur (la langue de l'écran
-- se rabat sur le français). « occasion » est la seule ouverte aux
-- particuliers (proposition à confirmer, réglable dans la console).
insert into public.categories (code, noms, ouverte_particuliers, interdite, interdite_r6, ordre) values
  ('ceramique', '{"fr": "Céramique", "ar": "الخزف", "en": "Ceramics", "es": "Cerámica"}', false, false, false, 10),
  ('cuir', '{"fr": "Cuir", "ar": "الجلد", "en": "Leather", "es": "Cuero"}', false, false, false, 20),
  ('cuivre_laiton', '{"fr": "Cuivre et laiton", "ar": "النحاس والنحاس الأصفر", "en": "Copper and brass", "es": "Cobre y latón"}', false, false, false, 30),
  ('cedre', '{"fr": "Cèdre", "ar": "خشب الأرز", "en": "Cedar wood", "es": "Madera de cedro"}', false, false, false, 40),
  ('babouches', '{"fr": "Babouches", "ar": "البلاغي", "en": "Babouches (slippers)", "es": "Babuchas"}', false, false, false, 50),
  ('tissage', '{"fr": "Tissage", "ar": "النسيج", "en": "Weaving", "es": "Tejidos"}', false, false, false, 60),
  ('occasion', '{"fr": "Occasion", "ar": "المستعمل", "en": "Second-hand", "es": "Segunda mano"}', true, false, false, 70),
  ('alimentaire', '{"fr": "Alimentaire", "ar": "المواد الغذائية", "en": "Food", "es": "Alimentación"}', false, true, true, 900),
  ('cosmetiques_complements_occasion', '{"fr": "Cosmétiques et compléments d''occasion", "ar": "مستحضرات التجميل والمكملات المستعملة", "en": "Second-hand cosmetics and supplements", "es": "Cosméticos y complementos de segunda mano"}', false, true, true, 910),
  ('medicaments', '{"fr": "Médicaments", "ar": "الأدوية", "en": "Medicines", "es": "Medicamentos"}', false, true, true, 920),
  ('armes', '{"fr": "Armes", "ar": "الأسلحة", "en": "Weapons", "es": "Armas"}', false, true, true, 930)
on conflict (code) do nothing;

-- Catégories pour la vitrine et le dépôt : les interdites seulement si demandé
-- (rappel des produits interdits, R6).
create or replace function public.lister_categories(p_avec_interdites boolean default false)
returns jsonb
language sql
stable
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', c.id, 'code', c.code, 'noms', c.noms, 'taux_commission_pb', c.taux_commission_pb,
    'ouverte_particuliers', c.ouverte_particuliers, 'interdite', c.interdite, 'ordre', c.ordre
  ) order by c.interdite, c.ordre, c.code), '[]'::jsonb)
  from public.categories c
  where coalesce(p_avec_interdites, false) or not c.interdite
$$;

-- Taux de commission d'une catégorie en points de base (BM-05 : figé sur chaque ligne de commande).
create or replace function public.taux_commission_categorie(p_categorie_id uuid)
returns integer
language sql
stable
as $$
  select taux_commission_pb from public.categories where id = p_categorie_id
$$;

-- Un vendeur de ce type peut-il vendre dans cette catégorie ? (R6, pour BM-04)
-- Jamais dans une catégorie interdite ; un particulier seulement dans une
-- catégorie ouverte aux particuliers.
create or replace function public.categorie_permise(p_categorie_id uuid, p_type_vendeur text)
returns boolean
language sql
stable
as $$
  select coalesce((
    select not c.interdite and (p_type_vendeur in ('artisan', 'commercant') or (p_type_vendeur = 'particulier' and c.ouverte_particuliers))
      from public.categories c where c.id = p_categorie_id
  ), false)
$$;

create or replace function public.console_lister_categories()
returns jsonb
language plpgsql
stable
as $$
begin
  perform public.exiger_equipe();
  return coalesce((
    select jsonb_agg(to_jsonb(c) order by c.interdite, c.ordre, c.code) from public.categories c
  ), '[]'::jsonb);
end $$;

-- Champs modifiables d'une demande (création ou modification). Lève une erreur métier.
create or replace function public.champs_categorie(p jsonb)
returns void
language plpgsql
immutable
as $$
begin
  if p is null or jsonb_typeof(p) <> 'object' then raise exception 'modification_invalide'; end if;
  if exists (select 1 from jsonb_object_keys(p) k where k not in ('noms', 'taux_commission_pb', 'ouverte_particuliers', 'interdite', 'ordre')) then
    raise exception 'modification_invalide';
  end if;
  if p ? 'noms' and jsonb_typeof(p -> 'noms') <> 'object' then raise exception 'nom_categorie_invalide'; end if;
  if p ? 'taux_commission_pb' and (
       jsonb_typeof(p -> 'taux_commission_pb') <> 'number'
    or (p ->> 'taux_commission_pb')::numeric <> trunc((p ->> 'taux_commission_pb')::numeric)
    or (p ->> 'taux_commission_pb')::numeric not between 0 and 10000) then
    raise exception 'taux_commission_invalide';
  end if;
  if (p ? 'ouverte_particuliers' and jsonb_typeof(p -> 'ouverte_particuliers') <> 'boolean')
     or (p ? 'interdite' and jsonb_typeof(p -> 'interdite') <> 'boolean') then
    raise exception 'modification_invalide';
  end if;
  if p ? 'ordre' and (jsonb_typeof(p -> 'ordre') <> 'number' or (p ->> 'ordre')::numeric not between 0 and 10000
     or (p ->> 'ordre')::numeric <> trunc((p ->> 'ordre')::numeric)) then
    raise exception 'modification_invalide';
  end if;
end $$;

-- Noms nettoyés : espaces retirés, langues vides enlevées.
create or replace function public.noms_nettoyes(p_noms jsonb)
returns jsonb
language sql
immutable
as $$
  select coalesce(jsonb_object_agg(e.key, btrim(e.value #>> '{}')), '{}'::jsonb)
    from jsonb_each(p_noms) e
   where jsonb_typeof(e.value) = 'string' and btrim(e.value #>> '{}') <> ''
$$;

-- Créer une catégorie (administrateur). Taux par défaut : le réglage
-- commission_par_defaut_pb. Le code se déduit du nom français.
create or replace function public.creer_categorie(p_categorie jsonb)
returns jsonb
language plpgsql
as $$
declare
  v_noms jsonb;
  v_code text;
  v_base text;
  v_n integer := 1;
  c public.categories;
begin
  perform public.exiger_administrateur();
  perform public.champs_categorie(p_categorie);
  v_noms := public.noms_nettoyes(coalesce(p_categorie -> 'noms', '{}'::jsonb));
  if not public.noms_categorie_valides(v_noms) then raise exception 'nom_categorie_invalide'; end if;
  v_base := public.code_depuis_nom(v_noms ->> 'fr');
  -- Deux noms qui ne diffèrent que par les accents, la casse ou la ponctuation
  -- désignent la même catégorie (« Céramique » et « ceramique ! »). Un nom sans
  -- aucune lettre latine n'a pas de forme comparable : on ne le compare pas.
  if v_base <> '' and exists (select 1 from public.categories where public.code_depuis_nom(noms ->> 'fr') = v_base) then
    raise exception 'categorie_existe';
  end if;
  if v_base !~ '^[a-z]' then v_base := 'categorie_' || v_base; end if;
  if char_length(v_base) < 2 then v_base := 'categorie'; end if;
  v_base := rtrim(left(v_base, 36), '_');
  v_code := v_base;
  while exists (select 1 from public.categories where code = v_code) loop
    v_n := v_n + 1;
    v_code := v_base || '_' || v_n;
  end loop;
  insert into public.categories (code, noms, taux_commission_pb, ouverte_particuliers, interdite, ordre)
  values (
    v_code,
    v_noms,
    coalesce((p_categorie ->> 'taux_commission_pb')::integer, public.reglage_entier('commission_par_defaut_pb')::integer),
    coalesce((p_categorie ->> 'ouverte_particuliers')::boolean, false),
    coalesce((p_categorie ->> 'interdite')::boolean, false),
    coalesce((p_categorie ->> 'ordre')::integer,
             (select coalesce(max(ordre), 0) + 10 from public.categories where ordre < 900))
  )
  returning * into c;
  return to_jsonb(c);
end $$;

-- Modifier une catégorie (administrateur) : noms (fusionnés : une langue vide
-- est retirée, le français reste obligatoire), taux de commission, ouverture
-- aux particuliers, interdiction, ordre. Chaque changement est journalisé.
create or replace function public.modifier_categorie(p_categorie_id uuid, p_modifs jsonb)
returns jsonb
language plpgsql
as $$
declare
  c public.categories;
  v_noms jsonb;
begin
  perform public.exiger_administrateur();
  perform public.champs_categorie(p_modifs);
  select * into c from public.categories where id = p_categorie_id for update;
  if c.id is null then raise exception 'categorie_inconnue'; end if;
  if c.interdite_r6 and (
       coalesce((p_modifs ->> 'interdite')::boolean, true) = false
    or coalesce((p_modifs ->> 'ouverte_particuliers')::boolean, false)) then
    raise exception 'categorie_interdite_r6';
  end if;
  v_noms := c.noms;
  if p_modifs ? 'noms' then
    v_noms := public.noms_nettoyes(c.noms || (p_modifs -> 'noms'));
    if not public.noms_categorie_valides(v_noms) then raise exception 'nom_categorie_invalide'; end if;
    if public.code_depuis_nom(v_noms ->> 'fr') <> '' and exists (select 1 from public.categories
                where id <> c.id and public.code_depuis_nom(noms ->> 'fr') = public.code_depuis_nom(v_noms ->> 'fr')) then
      raise exception 'categorie_existe';
    end if;
  end if;
  update public.categories
     set noms = v_noms,
         taux_commission_pb = coalesce((p_modifs ->> 'taux_commission_pb')::integer, taux_commission_pb),
         ouverte_particuliers = coalesce((p_modifs ->> 'ouverte_particuliers')::boolean, ouverte_particuliers),
         interdite = coalesce((p_modifs ->> 'interdite')::boolean, interdite),
         ordre = coalesce((p_modifs ->> 'ordre')::integer, ordre)
   where id = c.id
  returning * into c;
  return to_jsonb(c);
end $$;

-- ---------------------------------------------------------------------------
-- signalements : une pièce, un avis (ou sa réponse) ou un atelier signalé
-- ---------------------------------------------------------------------------
create table public.signalements (
  id uuid primary key default gen_random_uuid(),
  -- Pas de clé étrangère sur la cible : pieces (BM-04) et avis (BM-12)
  -- n'existent pas encore. Types et motifs permis : motifs_signalement().
  cible_type text not null check (cible_type ~ '^[a-z][a-z_]*$' and char_length(cible_type) <= 30),
  cible_id uuid not null,
  motif text not null check (motif ~ '^[a-z][a-z_]*$' and char_length(motif) <= 40),
  details text not null default '' check (char_length(details) <= 500),
  auteur_id uuid default auth.uid() references public.profils (id) on delete set null,
  statut text not null default 'ouvert' check (statut in ('ouvert', 'retenu', 'rejete')),
  -- Vrai quand la décision a retiré la cible (pièce retirée, atelier suspendu…).
  cible_retiree boolean not null default false,
  -- Note de l'équipe (motif du retrait, ou note interne). Jamais montrée à la cible.
  decision text check (char_length(decision) <= 500),
  decide_par uuid references public.profils (id) on delete set null,
  decide_le timestamptz,
  cree_le timestamptz not null default now(),
  constraint signalements_retrait_retenu check (not cible_retiree or statut = 'retenu')
);

-- Un seul signalement ouvert par personne et par cible.
create unique index signalements_un_ouvert_par_auteur
  on public.signalements (auteur_id, cible_type, cible_id) where statut = 'ouvert';
create index signalements_cible on public.signalements (cible_type, cible_id);
create index signalements_statut on public.signalements (statut, cree_le);
create index signalements_auteur on public.signalements (auteur_id, cree_le);

alter table public.signalements enable row level security;

-- Une personne connectée signale et suit ses propres signalements ; la cible
-- (le vendeur signalé) ne lit jamais rien, ni l'auteur ni le motif ; l'équipe
-- voit tout et décide. Personne n'efface un signalement.
-- Lecture directe : jamais la note de l'équipe (decision) ni qui a décidé
-- (decide_par), pas même pour l'auteur. La console lit la ligne entière par
-- ses fonctions (security definer, réservées à l'équipe).
revoke all on public.signalements from anon, authenticated;
grant select (id, cible_type, cible_id, motif, details, auteur_id, statut, cible_retiree, cree_le, decide_le)
  on public.signalements to authenticated;
grant insert (cible_type, cible_id, motif, details) on public.signalements to authenticated;
grant update (statut, decision, cible_retiree) on public.signalements to authenticated;

create policy signalements_auteur_creation on public.signalements
  for insert to authenticated with check (auteur_id = auth.uid());

create policy signalements_auteur_lecture on public.signalements
  for select to authenticated using (auteur_id = auth.uid());

create policy signalements_equipe_lecture on public.signalements
  for select to authenticated using (public.est_equipe());

create policy signalements_equipe_decision on public.signalements
  for update to authenticated using (public.est_equipe()) with check (public.est_equipe());

-- Crochets par type de cible. BM-04 (piece) et BM-12 (avis, reponse) les
-- enrichissent par create or replace (même signature), en gardant les autres types.

-- Motifs permis pour un type de cible (tableau vide : type inconnu).
create or replace function public.motifs_signalement(p_cible_type text)
returns text[]
language sql
immutable
as $$
  select case p_cible_type
    when 'piece' then array['contrefacon', 'produit_interdit', 'description_trompeuse', 'contenu_offensant', 'autre']
    when 'vendeur' then array['arnaque', 'faux_atelier', 'contrefacon', 'contenu_offensant', 'autre']
    when 'avis' then array['faux_avis', 'contenu_offensant', 'donnees_personnelles', 'autre']
    when 'reponse' then array['contenu_offensant', 'donnees_personnelles', 'autre']
    else array[]::text[]
  end
$$;

-- Vrai si la personne connectée peut voir la cible, donc la signaler.
-- Atelier : seulement un atelier public (vérifié). Pièce et avis : à venir.
create or replace function public.cible_signalable(p_cible_type text, p_cible_id uuid)
returns boolean
language sql
stable
as $$
  select case p_cible_type
    when 'vendeur' then public.vendeur_public(p_cible_id) is not null
    else false
  end
$$;

-- Vrai si la cible appartient à la personne connectée (on ne se signale pas soi-même).
create or replace function public.cible_est_a_moi(p_cible_type text, p_cible_id uuid)
returns boolean
language sql
stable
as $$
  select case p_cible_type
    when 'vendeur' then exists (select 1 from public.vendeurs v where v.id = p_cible_id and v.profil_id = auth.uid())
    else false
  end
$$;

-- Libellé lisible d'une cible pour la console et le journal.
create or replace function public.libelle_cible(p_cible_type text, p_cible_id uuid)
returns text
language sql
stable
as $$
  select case p_cible_type
    when 'vendeur' then (select nom_atelier from public.vendeurs where id = p_cible_id)
    else null
  end
$$;

-- Retire une cible (équipe), avec un motif montré à son propriétaire.
-- Atelier : suspendu (definir_statut_vendeur, journalisé). Pièce et avis :
-- ajoutés par leurs briques ; d'ici là, retrait_indisponible.
create or replace function public.retirer_cible(p_cible_type text, p_cible_id uuid, p_motif text)
returns jsonb
language plpgsql
as $$
declare
  v_statut text;
begin
  perform public.exiger_equipe();
  if p_cible_type = 'vendeur' then
    select statut into v_statut from public.vendeurs where id = p_cible_id;
    if v_statut is null then raise exception 'cible_inconnue'; end if;
    if v_statut <> 'suspendu' then
      perform public.definir_statut_vendeur(p_cible_id, 'suspendu', p_motif);
    end if;
    return jsonb_build_object('cible_type', p_cible_type, 'cible_id', p_cible_id, 'retiree', true);
  end if;
  raise exception 'retrait_indisponible';
end $$;

-- Écriture d'un signalement, quel que soit le chemin (fonction signaler ou
-- requête directe) : tout est contrôlé ici.
create or replace function public.signalements_avant_ecriture()
returns trigger
language plpgsql
as $$
declare
  v_max integer;
  v_motifs text[];
begin
  if tg_op = 'INSERT' then
    -- La base elle-même (données fictives, reprise de données) écrit telle quelle.
    if auth.uid() is null and current_user not in ('anon', 'authenticated') then return new; end if;
    perform public.exiger_interrupteur('signaler');
    if auth.uid() is null then raise exception 'connexion_requise'; end if;
    new.auteur_id := auth.uid();
    new.statut := 'ouvert';
    new.cible_retiree := false;
    new.decision := null;
    new.decide_par := null;
    new.decide_le := null;
    new.cree_le := now();
    new.details := btrim(coalesce(new.details, ''));
    v_motifs := public.motifs_signalement(new.cible_type);
    if cardinality(v_motifs) = 0 then raise exception 'cible_type_invalide'; end if;
    if not (new.motif = any (v_motifs)) then raise exception 'motif_signalement_invalide'; end if;
    if new.motif = 'autre' and new.details = '' then raise exception 'details_requis'; end if;
    if not public.cible_signalable(new.cible_type, new.cible_id) then raise exception 'cible_inconnue'; end if;
    if public.cible_est_a_moi(new.cible_type, new.cible_id) then raise exception 'signalement_sur_soi_interdit'; end if;
    if exists (select 1 from public.signalements
                where auteur_id = auth.uid() and cible_type = new.cible_type and cible_id = new.cible_id and statut = 'ouvert') then
      raise exception 'signalement_deja_fait';
    end if;
    v_max := public.reglage_entier('signalements_par_jour_max');
    if (select count(*) from public.signalements
         where auteur_id = auth.uid() and cree_le > now() - interval '24 hours') >= v_max then
      raise exception 'trop_de_signalements';
    end if;
    return new;
  end if;
  -- Effacement d'un compte : la clé étrangère remet l'auteur ou le décideur à
  -- null, rien d'autre ne change.
  if (new.cible_type, new.cible_id, new.motif, new.details, new.statut, new.cible_retiree, new.decision, new.decide_le, new.cree_le)
       is not distinct from
     (old.cible_type, old.cible_id, old.motif, old.details, old.statut, old.cible_retiree, old.decision, old.decide_le, old.cree_le)
     and (new.auteur_id is null or new.auteur_id is not distinct from old.auteur_id)
     and (new.decide_par is null or new.decide_par is not distinct from old.decide_par) then
    return new;
  end if;
  -- Décision : l'équipe seulement (règle d'accès), une seule fois, et jamais
  -- sur son propre atelier ou ce qu'on a publié (séparation des tâches, comme
  -- statut_sur_soi_interdit de BM-02).
  if old.statut <> 'ouvert' then raise exception 'signalement_deja_traite'; end if;
  if new.statut not in ('retenu', 'rejete') then raise exception 'decision_invalide'; end if;
  if public.cible_est_a_moi(old.cible_type, old.cible_id) then raise exception 'decision_sur_soi_interdite'; end if;
  if new.cible_type is distinct from old.cible_type or new.cible_id is distinct from old.cible_id
     or new.auteur_id is distinct from old.auteur_id or new.motif is distinct from old.motif
     or new.details is distinct from old.details or new.cree_le is distinct from old.cree_le then
    raise exception 'acces_refuse' using errcode = '42501';
  end if;
  if new.cible_retiree and new.statut <> 'retenu' then raise exception 'decision_invalide'; end if;
  new.decision := nullif(btrim(coalesce(new.decision, '')), '');
  new.decide_par := auth.uid();
  new.decide_le := now();
  return new;
end $$;

create trigger signalements_avant_ecriture
  before insert or update on public.signalements
  for each row execute function public.signalements_avant_ecriture();

create or replace function public.signalements_journaliser()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and new.statut is distinct from old.statut then
    perform public.journal_ecrire('signalement.' || new.statut, 'signalement', new.id::text,
      coalesce(public.libelle_cible(new.cible_type, new.cible_id), ''),
      jsonb_build_object('cible_type', new.cible_type, 'cible_id', new.cible_id, 'motif', new.motif,
                         'decision', new.decision, 'cible_retiree', new.cible_retiree));
  end if;
  return new;
end $$;

create trigger signalements_journaliser
  after update on public.signalements
  for each row execute function public.signalements_journaliser();

-- Bouton « Signaler » : toute personne connectée, si l'interrupteur signaler est allumé.
create or replace function public.signaler(p_cible_type text, p_cible_id uuid, p_motif text, p_details text default '')
returns jsonb
language plpgsql
as $$
declare
  v_id uuid;
  v_statut text;
  v_cree_le timestamptz;
begin
  perform public.exiger_interrupteur('signaler');
  if auth.uid() is null then raise exception 'connexion_requise'; end if;
  if char_length(coalesce(p_details, '')) > 500 then raise exception 'texte_trop_long'; end if;
  begin
    insert into public.signalements (cible_type, cible_id, motif, details)
    values (p_cible_type, p_cible_id, p_motif, coalesce(p_details, ''))
    returning id, statut, cree_le into v_id, v_statut, v_cree_le;
  exception when unique_violation then
    raise exception 'signalement_deja_fait';
  end;
  return jsonb_build_object('id', v_id, 'statut', v_statut, 'cree_le', v_cree_le);
end $$;

-- Mes signalements : l'auteur suit leur statut (jamais la note de l'équipe).
create or replace function public.mes_signalements()
returns jsonb
language plpgsql
stable
as $$
begin
  if auth.uid() is null then raise exception 'connexion_requise'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', s.id, 'cible_type', s.cible_type, 'cible_id', s.cible_id, 'motif', s.motif,
      'statut', s.statut, 'cree_le', s.cree_le, 'decide_le', s.decide_le
    ) order by s.cree_le desc)
    from public.signalements s where s.auteur_id = auth.uid()
  ), '[]'::jsonb);
end $$;

-- Un signalement tel que la console l'affiche.
create or replace function public.signalement_console(s public.signalements)
returns jsonb
language sql
stable
as $$
  select to_jsonb(s) || jsonb_build_object(
    'cible_libelle', public.libelle_cible(s.cible_type, s.cible_id),
    'auteur_nom', (select nom_affiche from public.profils where id = s.auteur_id),
    'decide_par_nom', (select nom_affiche from public.profils where id = s.decide_par),
    'autres_ouverts', (select count(*) from public.signalements o
                        where o.cible_type = s.cible_type and o.cible_id = s.cible_id and o.statut = 'ouvert' and o.id <> s.id),
    -- Vrai si la cible est à la personne connectée : elle ne peut pas décider.
    'sur_moi', public.cible_est_a_moi(s.cible_type, s.cible_id)
  )
$$;

-- File des signalements : les ouverts du plus ancien au plus récent, les
-- traités du plus récemment décidé au plus ancien.
create or replace function public.console_lister_signalements(p_statut text default 'ouvert', p_limite integer default 100)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  perform public.exiger_equipe();
  if p_statut is not null and p_statut not in ('ouvert', 'retenu', 'rejete') then raise exception 'statut_invalide'; end if;
  return coalesce((
    select jsonb_agg(public.signalement_console(x)
                     order by x.statut = 'ouvert' desc, case when x.statut = 'ouvert' then x.cree_le end, x.decide_le desc nulls last)
      from (
        select s.*
          from public.signalements s
         where p_statut is null or s.statut = p_statut
         order by s.statut = 'ouvert' desc, case when s.statut = 'ouvert' then s.cree_le end, s.decide_le desc nulls last
         limit least(greatest(coalesce(p_limite, 100), 1), 500)
      ) x
  ), '[]'::jsonb);
end $$;

-- Décision sans retrait : « retenu » (fondé) ou « rejete » (classé sans suite),
-- avec une note interne facultative.
create or replace function public.decider_signalement(p_signalement_id uuid, p_decision text, p_note text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  s public.signalements;
begin
  perform public.exiger_equipe();
  if p_decision is null or p_decision not in ('retenu', 'rejete') then raise exception 'decision_invalide'; end if;
  if char_length(coalesce(p_note, '')) > 500 then raise exception 'texte_trop_long'; end if;
  select * into s from public.signalements where id = p_signalement_id for update;
  if s.id is null then raise exception 'signalement_inconnu'; end if;
  if s.statut <> 'ouvert' then raise exception 'signalement_deja_traite'; end if;
  if public.cible_est_a_moi(s.cible_type, s.cible_id) then raise exception 'decision_sur_soi_interdite'; end if;
  update public.signalements set statut = p_decision, decision = p_note where id = s.id returning * into s;
  return public.signalement_console(s);
end $$;

-- Retrait en un geste : la cible est retirée (motif obligatoire, montré à son
-- propriétaire) et tous les signalements ouverts sur elle sont retenus. Le
-- journal garde chaque étape.
create or replace function public.retirer_cible_signalee(p_signalement_id uuid, p_motif text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  s public.signalements;
  v_motif text := nullif(btrim(coalesce(p_motif, '')), '');
begin
  perform public.exiger_equipe();
  if v_motif is null then raise exception 'motif_requis'; end if;
  if char_length(v_motif) > 500 then raise exception 'texte_trop_long'; end if;
  select * into s from public.signalements where id = p_signalement_id for update;
  if s.id is null then raise exception 'signalement_inconnu'; end if;
  if s.statut <> 'ouvert' then raise exception 'signalement_deja_traite'; end if;
  if public.cible_est_a_moi(s.cible_type, s.cible_id) then raise exception 'decision_sur_soi_interdite'; end if;
  perform public.retirer_cible(s.cible_type, s.cible_id, v_motif);
  update public.signalements
     set statut = 'retenu', cible_retiree = true, decision = v_motif
   where cible_type = s.cible_type and cible_id = s.cible_id and statut = 'ouvert';
  select * into s from public.signalements where id = p_signalement_id;
  return public.signalement_console(s);
end $$;

-- ---------------------------------------------------------------------------
-- Vendeurs : le changement de statut est journalisé (enrichit BM-02, même signature)
-- ---------------------------------------------------------------------------
create or replace function public.definir_statut_vendeur(p_vendeur_id uuid, p_statut text, p_motif text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v public.vendeurs;
  v_avant text;
  v_motif text := nullif(btrim(coalesce(p_motif, '')), '');
begin
  if not public.est_equipe() then raise exception 'acces_refuse' using errcode = '42501'; end if;
  if p_statut is null or p_statut not in ('en_attente', 'verifie', 'suspendu') then raise exception 'statut_invalide'; end if;
  if p_statut = 'suspendu' and v_motif is null then raise exception 'motif_requis'; end if;
  if char_length(coalesce(v_motif, '')) > 500 then raise exception 'texte_trop_long'; end if;
  select * into v from public.vendeurs where id = p_vendeur_id for update;
  if v.id is null then raise exception 'vendeur_inconnu'; end if;
  if v.profil_id = auth.uid() then raise exception 'statut_sur_soi_interdit'; end if;
  v_avant := v.statut;
  -- Remis « en attente », l'atelier redevient une demande : verifie_le repart de zéro.
  update public.vendeurs
     set statut = p_statut,
         motif_statut = v_motif,
         statut_modifie_le = now(),
         verifie_le = case
           when p_statut = 'verifie' then coalesce(verifie_le, now())
           when p_statut = 'en_attente' then null
           else verifie_le
         end
   where id = p_vendeur_id
  returning * into v;
  if p_statut in ('verifie', 'suspendu') then
    update public.profils
       set roles = array(select distinct r from unnest(roles || array['vendeur']) r order by r)
     where id = v.profil_id and not ('vendeur' = any (roles));
  else
    update public.profils
       set roles = array_remove(roles, 'vendeur')
     where id = v.profil_id and 'vendeur' = any (roles);
  end if;
  perform public.journal_ecrire('vendeur.' || p_statut, 'vendeur', v.id::text, v.nom_atelier,
    jsonb_build_object('avant', v_avant, 'apres', p_statut, 'motif', v_motif));
  return to_jsonb(v);
end $$;

-- Recherche sans joker : texte contenu, sans tenir compte des majuscules ;
-- un numéro se cherche par ses chiffres (« 06 00… », « +212 6… »).
create or replace function public.texte_correspond(p_recherche text, p_textes text[], p_telephone text default null)
returns boolean
language sql
immutable
as $$
  select p_recherche is null
      or exists (select 1 from unnest(p_textes) t where strpos(lower(coalesce(t, '')), lower(p_recherche)) > 0)
      or (char_length(regexp_replace(regexp_replace(p_recherche, '[^0-9]', '', 'g'), '^0+', '')) >= 3
          and strpos(regexp_replace(coalesce(p_telephone, ''), '[^0-9]', '', 'g'),
                     regexp_replace(regexp_replace(p_recherche, '[^0-9]', '', 'g'), '^0+', '')) > 0)
$$;

-- Liste des vendeurs : les demandes en attente d'abord (la plus ancienne en tête).
create or replace function public.console_lister_vendeurs(p_statut text default null, p_recherche text default null)
returns jsonb
language plpgsql
stable
as $$
declare
  v_q text := nullif(btrim(coalesce(p_recherche, '')), '');
begin
  perform public.exiger_equipe();
  if p_statut is not null and p_statut not in ('en_attente', 'verifie', 'suspendu') then raise exception 'statut_invalide'; end if;
  if char_length(coalesce(v_q, '')) > 60 then raise exception 'texte_trop_long'; end if;
  return coalesce((
    select jsonb_agg(x.j order by x.en_attente desc, x.cle_attente, x.nom)
      from (
        select jsonb_build_object(
                 'id', v.id, 'type', v.type, 'nom_atelier', v.nom_atelier, 'metier', v.metier, 'souk', v.souk,
                 'statut', v.statut, 'motif_statut', v.motif_statut, 'cree_le', v.cree_le,
                 'statut_modifie_le', v.statut_modifie_le, 'nom_affiche', p.nom_affiche,
                 'signalements_ouverts', (select count(*) from public.signalements s
                                           where s.cible_type = 'vendeur' and s.cible_id = v.id and s.statut = 'ouvert')
               ) as j,
               v.statut = 'en_attente' as en_attente,
               case when v.statut = 'en_attente' then v.cree_le end as cle_attente,
               lower(v.nom_atelier) as nom
          from public.vendeurs v join public.profils p on p.id = v.profil_id
         where (p_statut is null or v.statut = p_statut)
           and public.texte_correspond(v_q, array[v.nom_atelier, v.metier, v.souk, p.nom_affiche, p.email], p.telephone)
         order by 2 desc, 3, 4
         limit 500
      ) x
  ), '[]'::jsonb);
end $$;

-- Fiche d'un vendeur pour l'équipe : atelier, personne, historique, signalements.
create or replace function public.console_vendeur(p_vendeur_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  r jsonb;
begin
  perform public.exiger_equipe();
  select jsonb_build_object(
    'vendeur', to_jsonb(v),
    'profil', jsonb_build_object(
      'id', p.id, 'nom_affiche', p.nom_affiche, 'telephone', p.telephone, 'email', p.email,
      'langue', p.langue, 'roles', to_jsonb(p.roles), 'cree_le', p.cree_le
    ),
    'est_moi', p.id = auth.uid(),
    'journal', coalesce((
      select jsonb_agg(to_jsonb(j) order by j.cree_le desc, j.id desc)
        from public.journal j
       where (j.cible_type = 'vendeur' and j.cible_id = v.id::text)
          or (j.cible_type = 'signalement' and j.details ->> 'cible_type' = 'vendeur' and j.details ->> 'cible_id' = v.id::text)
    ), '[]'::jsonb),
    'signalements', coalesce((
      select jsonb_agg(public.signalement_console(s) order by s.statut = 'ouvert' desc, s.cree_le desc)
        from public.signalements s where s.cible_type = 'vendeur' and s.cible_id = v.id
    ), '[]'::jsonb)
  ) into r
  from public.vendeurs v join public.profils p on p.id = v.profil_id
  where v.id = p_vendeur_id;
  if r is null then raise exception 'vendeur_inconnu'; end if;
  return r;
end $$;

-- ---------------------------------------------------------------------------
-- Interrupteurs (table de BM-01) : chaque bascule, chaque allumage progressif,
-- chaque création et chaque changement de description faits par une personne
-- sont journalisés, quel que soit le chemin (basculer_interrupteur de BM-01,
-- fonctions ci-dessous, écriture directe). Ceux des migrations ne le sont pas.
-- ---------------------------------------------------------------------------
create or replace function public.profils_pour_journal(p_ids uuid[])
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'nom', coalesce(p.nom_affiche, '')) order by x.n), '[]'::jsonb)
    from unnest(p_ids) with ordinality as x(id, n)
    left join public.profils p on p.id = x.id
$$;

create or replace function public.interrupteurs_journaliser()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ajoutes uuid[];
  v_retires uuid[];
begin
  if auth.uid() is null then return new; end if;
  -- Un interrupteur créé par une personne (et non par une migration).
  if tg_op = 'INSERT' then
    perform public.journal_ecrire('interrupteur.cree', 'interrupteur', new.nom, new.nom,
      jsonb_build_object('allume', new.allume, 'commentaire', new.commentaire,
                         'profils', public.profils_pour_journal(new.pour_profils)));
    return new;
  end if;
  if new.commentaire is distinct from old.commentaire then
    perform public.journal_ecrire('interrupteur.commentaire_modifie', 'interrupteur', new.nom, new.nom,
      jsonb_build_object('avant', old.commentaire, 'apres', new.commentaire));
  end if;
  if new.allume is distinct from old.allume then
    perform public.journal_ecrire(case when new.allume then 'interrupteur.allume' else 'interrupteur.eteint' end,
      'interrupteur', new.nom, new.nom, jsonb_build_object('avant', old.allume, 'apres', new.allume));
  end if;
  if new.pour_profils is distinct from old.pour_profils then
    v_ajoutes := array(select a from unnest(new.pour_profils) a except select b from unnest(old.pour_profils) b);
    v_retires := array(select b from unnest(old.pour_profils) b except select a from unnest(new.pour_profils) a);
    if cardinality(v_ajoutes) > 0 then
      perform public.journal_ecrire('interrupteur.profil_ajoute', 'interrupteur', new.nom, new.nom,
        jsonb_build_object('profils', public.profils_pour_journal(v_ajoutes)));
    end if;
    if cardinality(v_retires) > 0 then
      perform public.journal_ecrire('interrupteur.profil_retire', 'interrupteur', new.nom, new.nom,
        jsonb_build_object('profils', public.profils_pour_journal(v_retires)));
    end if;
  end if;
  return new;
end $$;

create trigger interrupteurs_journaliser
  after insert or update on public.interrupteurs
  for each row execute function public.interrupteurs_journaliser();

-- Un interrupteur tel que la console l'affiche (avec les profils de l'allumage progressif).
create or replace function public.interrupteur_console(i public.interrupteurs)
returns jsonb
language sql
stable
as $$
  select jsonb_build_object(
    'nom', i.nom, 'allume', i.allume, 'commentaire', i.commentaire, 'modifie_le', i.modifie_le,
    'pour_profils', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', x.id, 'nom_affiche', p.nom_affiche, 'roles', to_jsonb(p.roles),
               'nom_atelier', (select v.nom_atelier from public.vendeurs v where v.profil_id = x.id)
             ) order by x.n)
        from unnest(i.pour_profils) with ordinality as x(id, n)
        left join public.profils p on p.id = x.id
    ), '[]'::jsonb)
  )
$$;

create or replace function public.console_lister_interrupteurs()
returns jsonb
language plpgsql
stable
as $$
begin
  perform public.exiger_equipe();
  return coalesce((
    select jsonb_agg(public.interrupteur_console(i) order by i.nom) from public.interrupteurs i
  ), '[]'::jsonb);
end $$;

-- Allumage progressif : la fonction est allumée pour ce profil même si elle
-- est éteinte pour tous (lister_interrupteurs, interrupteur_allume).
create or replace function public.ajouter_profil_interrupteur(p_nom text, p_profil_id uuid)
returns jsonb
language plpgsql
as $$
declare
  i public.interrupteurs;
begin
  perform public.exiger_equipe();
  select * into i from public.interrupteurs where nom = p_nom for update;
  if i.nom is null then raise exception 'interrupteur_inconnu'; end if;
  if not exists (select 1 from public.profils where id = p_profil_id) then raise exception 'profil_inconnu'; end if;
  if not (p_profil_id = any (i.pour_profils)) then
    update public.interrupteurs
       set pour_profils = array_append(pour_profils, p_profil_id), modifie_le = now()
     where nom = p_nom
    returning * into i;
  end if;
  return public.interrupteur_console(i);
end $$;

create or replace function public.retirer_profil_interrupteur(p_nom text, p_profil_id uuid)
returns jsonb
language plpgsql
as $$
declare
  i public.interrupteurs;
begin
  perform public.exiger_equipe();
  select * into i from public.interrupteurs where nom = p_nom for update;
  if i.nom is null then raise exception 'interrupteur_inconnu'; end if;
  if p_profil_id = any (i.pour_profils) then
    update public.interrupteurs
       set pour_profils = array_remove(pour_profils, p_profil_id), modifie_le = now()
     where nom = p_nom
    returning * into i;
  end if;
  return public.interrupteur_console(i);
end $$;

-- Chercher une personne (nom, atelier, courriel, chiffres du téléphone), 10 au plus.
create or replace function public.console_chercher_profils(p_recherche text)
returns jsonb
language plpgsql
stable
as $$
declare
  v_q text := btrim(coalesce(p_recherche, ''));
begin
  perform public.exiger_equipe();
  if char_length(v_q) < 2 then return '[]'::jsonb; end if;
  if char_length(v_q) > 60 then raise exception 'texte_trop_long'; end if;
  return coalesce((
    select jsonb_agg(x.j order by x.nom)
      from (
        select jsonb_build_object('id', p.id, 'nom_affiche', p.nom_affiche, 'telephone', p.telephone,
                                  'roles', to_jsonb(p.roles), 'nom_atelier', v.nom_atelier) as j,
               lower(p.nom_affiche) as nom
          from public.profils p left join public.vendeurs v on v.profil_id = p.id
         where public.texte_correspond(v_q, array[p.nom_affiche, v.nom_atelier, p.email], p.telephone)
         order by lower(p.nom_affiche)
         limit 10
      ) x
  ), '[]'::jsonb);
end $$;

-- ---------------------------------------------------------------------------
-- Réglages et journal dans la console
-- ---------------------------------------------------------------------------
create or replace function public.console_lister_reglages()
returns jsonb
language plpgsql
stable
as $$
begin
  perform public.exiger_equipe();
  return coalesce((
    select jsonb_agg(to_jsonb(r) || jsonb_build_object(
      'modifie_par_nom', (select nom_affiche from public.profils where id = r.modifie_par)
    ) order by r.brique, r.cle)
    from public.reglages r
  ), '[]'::jsonb);
end $$;

create or replace function public.modifier_reglage(p_cle text, p_valeur jsonb)
returns jsonb
language plpgsql
as $$
declare
  r public.reglages;
begin
  perform public.exiger_administrateur();
  if not exists (select 1 from public.reglages where cle = p_cle) then raise exception 'reglage_inconnu'; end if;
  if p_valeur is null then raise exception 'valeur_reglage_invalide'; end if;
  update public.reglages set valeur = p_valeur where cle = p_cle returning * into r;
  return to_jsonb(r) || jsonb_build_object('modifie_par_nom', (select nom_affiche from public.profils where id = r.modifie_par));
end $$;

-- Journal, du plus récent au plus ancien, par pages (p_avant : id de la
-- dernière ligne déjà lue). Filtres facultatifs, combinables :
-- { "cible_type": "vendeur", "cible_id": "…", "action": "vendeur" (préfixe), "auteur_id": "…" }.
create or replace function public.console_lister_journal(p_filtre jsonb default '{}'::jsonb, p_limite integer default 50, p_avant bigint default null)
returns jsonb
language plpgsql
stable
as $$
declare
  v_limite integer := least(greatest(coalesce(p_limite, 50), 1), 200);
  v_filtre jsonb := coalesce(p_filtre, '{}'::jsonb);
  v_lignes jsonb;
begin
  perform public.exiger_equipe();
  if jsonb_typeof(v_filtre) <> 'object'
     or exists (select 1 from jsonb_each(v_filtre) e
                 where e.key not in ('cible_type', 'cible_id', 'action', 'auteur_id') or jsonb_typeof(e.value) <> 'string') then
    raise exception 'filtre_invalide';
  end if;
  select coalesce(jsonb_agg(to_jsonb(j) order by j.cree_le desc, j.id desc), '[]'::jsonb) into v_lignes
    from (
      select * from public.journal j
       where (p_avant is null or (j.cree_le, j.id) < (select a.cree_le, a.id from public.journal a where a.id = p_avant))
         and (v_filtre ->> 'cible_type' is null or j.cible_type = v_filtre ->> 'cible_type')
         and (v_filtre ->> 'cible_id' is null or j.cible_id = v_filtre ->> 'cible_id')
         and (v_filtre ->> 'action' is null or j.action = v_filtre ->> 'action'
              or starts_with(j.action, (v_filtre ->> 'action') || '.'))
         and (v_filtre ->> 'auteur_id' is null or j.auteur_id::text = v_filtre ->> 'auteur_id')
       order by j.cree_le desc, j.id desc
       limit v_limite + 1
    ) j;
  return jsonb_build_object(
    'lignes', (select coalesce(jsonb_agg(x.e order by x.n), '[]'::jsonb)
                 from jsonb_array_elements(v_lignes) with ordinality as x(e, n)
                where x.n <= v_limite),
    'suivant', case when jsonb_array_length(v_lignes) > v_limite
                    then (v_lignes -> (v_limite - 1) ->> 'id')::bigint end
  );
end $$;

-- Tableau de bord : ce qui attend l'équipe, et ses dernières actions.
create or replace function public.console_tableau_de_bord()
returns jsonb
language plpgsql
stable
as $$
begin
  perform public.exiger_equipe();
  return jsonb_build_object(
    'vendeurs', (select jsonb_build_object(
        'en_attente', count(*) filter (where statut = 'en_attente'),
        'verifie', count(*) filter (where statut = 'verifie'),
        'suspendu', count(*) filter (where statut = 'suspendu'),
        'attente_depuis', min(cree_le) filter (where statut = 'en_attente')) from public.vendeurs),
    'signalements', (select jsonb_build_object(
        'ouverts', count(*) filter (where statut = 'ouvert'),
        'ouvert_depuis', min(cree_le) filter (where statut = 'ouvert')) from public.signalements),
    'categories', (select jsonb_build_object(
        'ouvertes', count(*) filter (where not interdite),
        'interdites', count(*) filter (where interdite)) from public.categories),
    'interrupteurs', (select jsonb_build_object(
        'allumes', count(*) filter (where allume), 'total', count(*)) from public.interrupteurs),
    'journal', coalesce((select jsonb_agg(to_jsonb(j) order by j.cree_le desc, j.id desc)
                           from (select * from public.journal where auteur_id is not null
                                  order by cree_le desc, id desc limit 6) j), '[]'::jsonb),
    'administrateur', public.a_le_role('administrateur')
  );
end $$;

-- ---------------------------------------------------------------------------
-- Les fonctions internes ne sont pas appelables depuis l'application.
-- ---------------------------------------------------------------------------
revoke execute on function public.journal_ecrire(text, text, text, text, jsonb) from public, anon, authenticated;
revoke execute on function public.journal_inalterable() from public, anon, authenticated;
revoke execute on function public.reglages_avant_ecriture() from public, anon, authenticated;
revoke execute on function public.reglages_journaliser() from public, anon, authenticated;
revoke execute on function public.categories_avant_ecriture() from public, anon, authenticated;
revoke execute on function public.categories_journaliser() from public, anon, authenticated;
revoke execute on function public.signalements_avant_ecriture() from public, anon, authenticated;
revoke execute on function public.signalements_journaliser() from public, anon, authenticated;
revoke execute on function public.interrupteurs_journaliser() from public, anon, authenticated;
revoke execute on function public.profils_pour_journal(uuid[]) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Interrupteur de la brique : éteint (R10), allumé en préproduction par seed.sql.
-- La console elle-même n'en a pas : elle doit rester joignable pour éteindre les autres.
-- ---------------------------------------------------------------------------
insert into public.interrupteurs (nom, commentaire) values
  ('signaler', 'BM-03 · Bouton « Signaler » (ateliers, puis pièces et avis)')
on conflict (nom) do nothing;
