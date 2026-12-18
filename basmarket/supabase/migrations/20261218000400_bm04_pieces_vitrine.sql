-- =============================================================================
-- BM-04 · Pièces et vitrine
-- =============================================================================
-- Les pièces des ateliers, leurs photos (l'original gardé tel quel, R2) et
-- leurs traductions ; la file « à relire » de l'équipe (la première pièce de
-- chaque vendeur passe par un modérateur, R1) ; la vitrine publique (Médina,
-- fiche produit, page de l'atelier), dans la langue de l'acheteur quand une
-- traduction validée existe (R3).
--
-- Règles tenues ici, quel que soit le chemin :
--  - une pièce non publiée n'est jamais lue par un acheteur, même par son
--    adresse directe : les tables sont fermées au public, la vitrine ne passe
--    que par pieces_visibles() (publiée, atelier vérifié, catégorie permise) ;
--  - un particulier ne vend que de l'occasion, dans une catégorie ouverte aux
--    particuliers ; personne ne vend dans une catégorie interdite (R6) ;
--  - la photo d'origine n'est ni modifiée ni supprimée (R2), ni en base ni
--    dans le stockage (aucune règle update ni delete sur le bucket) ;
--  - toute fonction qui publie appelle exiger_interrupteur('vitrine') et
--    exiger_vendeur_actif (BM-02).
-- Écriture : par les fonctions de la console seulement (équipe). En V1,
-- l'équipe saisit les pièces pour le compte des vendeurs ; l'espace artisan
-- (V1.1) ajoutera ses propres fonctions.

-- ---------------------------------------------------------------------------
-- 1. Interrupteur, réglage
-- ---------------------------------------------------------------------------
insert into public.interrupteurs (nom, commentaire) values
  ('vitrine', 'BM-04 · Vitrine (Médina, fiche produit, page de l''atelier) et publication des pièces')
on conflict (nom) do nothing;

insert into public.reglages (cle, valeur, type, minimum, maximum, unite, brique, en_service, description) values
  ('photo_principale_min_px', '500', 'entier', 100, 5000, 'px', 'BM-04', true,
   'Côté minimal de la photo principale, en pixels. En dessous, la console avertit (Google refuse ces images dès le 31/01/2027 et en recommande 1 500) ; la pièce se publie quand même.')
on conflict (cle) do nothing;

-- ---------------------------------------------------------------------------
-- 2. Matières : vocabulaire fermé, noms dans les 5 langues
-- ---------------------------------------------------------------------------
-- Les mêmes noms sont dans les fichiers de langue (pieces.matieres.<code>) ;
-- un test vérifie qu'ils restent identiques. « soie_vegetale » se dit
-- « sabra (fibre végétale) », sans le mot « soie » : « soie de cactus »
-- n'est pas un nom de fibre admis dans l'UE (docs/recherche-export.md).
create or replace function public.noms_matiere_valides(p_noms jsonb)
returns boolean
language sql
immutable
as $$
  select jsonb_typeof(p_noms) = 'object' and p_noms ?& array['fr', 'ar', 'en', 'es', 'zgh']
     and not exists (select 1 from jsonb_each(p_noms) x
                      where jsonb_typeof(x.value) <> 'string' or char_length(x.value #>> '{}') not between 1 and 60)
$$;

create table public.matieres (
  code text primary key check (code ~ '^[a-z][a-z_]{1,29}$'),
  noms jsonb not null check (public.noms_matiere_valides(noms)),
  ordre integer not null unique
);

alter table public.matieres enable row level security;
revoke all on public.matieres from anon, authenticated;
grant select on public.matieres to anon, authenticated;
create policy matieres_tous_lecture on public.matieres for select to anon, authenticated using (true);

insert into public.matieres (code, ordre, noms) values
  ('laine', 10, '{"fr": "Laine", "ar": "صوف", "en": "Wool", "es": "Lana", "zgh": "ⵜⴰⴹⵓⵟ"}'),
  ('coton', 20, '{"fr": "Coton", "ar": "قطن", "en": "Cotton", "es": "Algodón", "zgh": "ⵍⵇⵟⵟⵏ"}'),
  ('soie', 30, '{"fr": "Soie", "ar": "حرير", "en": "Silk", "es": "Seda", "zgh": "ⵍⵃⵔⵉⵔ"}'),
  ('soie_vegetale', 40, '{"fr": "Sabra (fibre végétale)", "ar": "صبرة (ألياف نباتية)", "en": "Sabra (plant fibre)", "es": "Sabra (fibra vegetal)", "zgh": "ⵚⴰⴱⵔⴰ (ⴰⴼⵉⵍ ⵏ ⵜⵎⵖⵉ)"}'),
  ('cuir_chevre', 50, '{"fr": "Cuir de chèvre", "ar": "جلد الماعز", "en": "Goat leather", "es": "Piel de cabra", "zgh": "ⵉⵍⵎ ⵏ ⵜⵖⴰⵟ"}'),
  ('cuir_vache', 60, '{"fr": "Cuir de vache", "ar": "جلد البقر", "en": "Cowhide", "es": "Piel de vaca", "zgh": "ⵉⵍⵎ ⵏ ⵜⴼⵓⵏⴰⵙⵜ"}'),
  ('cuivre', 70, '{"fr": "Cuivre", "ar": "نحاس أحمر", "en": "Copper", "es": "Cobre", "zgh": "ⵏⵏⵃⴰⵙ ⴰⵣⴳⴳⵡⴰⵖ"}'),
  ('laiton', 80, '{"fr": "Laiton", "ar": "نحاس أصفر", "en": "Brass", "es": "Latón", "zgh": "ⵏⵏⵃⴰⵙ ⴰⵡⵔⴰⵖ"}'),
  ('argent', 90, '{"fr": "Argent", "ar": "فضة", "en": "Silver", "es": "Plata", "zgh": "ⵏⵏⵓⵇⵔⵜ"}'),
  ('maillechort', 100, '{"fr": "Maillechort", "ar": "الفضة الألمانية", "en": "Nickel silver", "es": "Alpaca (metal)", "zgh": "ⵎⴰⵢⵛⵓⵔ"}'),
  ('fer', 110, '{"fr": "Fer", "ar": "حديد", "en": "Iron", "es": "Hierro", "zgh": "ⵓⵣⵣⴰⵍ"}'),
  ('bois_cedre', 120, '{"fr": "Bois de cèdre", "ar": "خشب الأرز", "en": "Cedar wood", "es": "Madera de cedro", "zgh": "ⴰⴽⵛⵛⵓⴹ ⵏ ⵉⴷⴳⵍ"}'),
  ('bois_thuya', 130, '{"fr": "Bois de thuya", "ar": "خشب العرعار", "en": "Thuya wood", "es": "Madera de tuya", "zgh": "ⴰⴽⵛⵛⵓⴹ ⵏ ⵓⵣⵓⴽⵏⵉ"}'),
  ('bois_noyer', 140, '{"fr": "Bois de noyer", "ar": "خشب الجوز", "en": "Walnut wood", "es": "Madera de nogal", "zgh": "ⴰⴽⵛⵛⵓⴹ ⵏ ⵜⴳⵓⵥⵜ"}'),
  ('bois_olivier', 150, '{"fr": "Bois d''olivier", "ar": "خشب الزيتون", "en": "Olive wood", "es": "Madera de olivo", "zgh": "ⴰⴽⵛⵛⵓⴹ ⵏ ⵓⵣⵎⵎⵓⵔ"}'),
  ('argile', 160, '{"fr": "Argile (terre cuite)", "ar": "طين (فخار)", "en": "Clay (terracotta)", "es": "Arcilla (terracota)", "zgh": "ⴰⵍⵓⴹ"}'),
  ('faience_emaillee', 170, '{"fr": "Faïence émaillée", "ar": "خزف مزجج", "en": "Glazed earthenware", "es": "Loza esmaltada", "zgh": "ⴰⵍⵓⴹ ⵉⵜⵜⵓⵣⵡⴰⵇⵏ"}'),
  ('verre', 180, '{"fr": "Verre", "ar": "زجاج", "en": "Glass", "es": "Vidrio", "zgh": "ⵍⵊⴰⵊ"}'),
  ('os', 190, '{"fr": "Os", "ar": "عظم", "en": "Bone", "es": "Hueso", "zgh": "ⵉⵖⵙ"}'),
  ('corne', 200, '{"fr": "Corne", "ar": "قرن", "en": "Horn", "es": "Cuerno", "zgh": "ⵉⵙⴽ"}'),
  ('pierre', 210, '{"fr": "Pierre", "ar": "حجر", "en": "Stone", "es": "Piedra", "zgh": "ⴰⵣⵔⵓ"}'),
  ('palmier_doum', 220, '{"fr": "Palmier doum", "ar": "الدوم", "en": "Doum palm", "es": "Palmito (doum)", "zgh": "ⴷⴷⵓⵎ"}'),
  ('platre', 230, '{"fr": "Plâtre", "ar": "جبس", "en": "Plaster", "es": "Yeso", "zgh": "ⵍⵊⴱⵙ"}'),
  ('autre', 900, '{"fr": "Autre", "ar": "أخرى", "en": "Other", "es": "Otra", "zgh": "ⵢⴰⴹⵏ"}')
on conflict (code) do nothing;

-- ---------------------------------------------------------------------------
-- 3. Tables : pieces, photos, traductions, presentations_ateliers
-- ---------------------------------------------------------------------------
create table public.pieces (
  id uuid primary key default gen_random_uuid(),
  vendeur_id uuid not null references public.vendeurs (id),
  categorie_id uuid not null references public.categories (id),
  titre text not null check (char_length(titre) between 3 and 120),
  description text not null default '' check (char_length(description) <= 2000),
  langue_origine text not null check (langue_origine in ('fr', 'ar', 'en', 'es', 'zgh')),
  -- R3 : « vendeur » (ses mots, saisis par l'équipe en V1) ou « ia » (rédigé
  -- avec l'IA, validé par le vendeur : la fiche porte la mention).
  origine_texte text not null default 'vendeur' check (origine_texte in ('vendeur', 'ia')),
  -- Centimes de dirham (convention Argent) : de 1 DH à 1 000 000 DH.
  prix_centimes bigint not null check (prix_centimes between 100 and 100000000),
  etat text not null check (etat in ('neuf', 'occasion')),
  mode_vente text not null check (mode_vente in ('en_stock', 'sur_commande')),
  -- Délai de fabrication d'une pièce sur commande, en jours.
  delai_jours integer check (delai_jours between 1 and 365),
  -- Quantité disponible d'une pièce en stock (0 : épuisée, hors des listes).
  stock integer check (stock between 0 and 9999),
  statut text not null default 'brouillon' check (statut in ('brouillon', 'a_relire', 'publiee', 'retiree')),
  -- Motif montré au vendeur : relecture renvoyée ou retrait.
  motif_statut text check (char_length(motif_statut) <= 500),
  -- Compléments export (facultatifs en V1) : millimètres et grammes entiers.
  longueur_mm integer check (longueur_mm between 1 and 10000),
  largeur_mm integer check (largeur_mm between 1 and 10000),
  hauteur_mm integer check (hauteur_mm between 1 and 10000),
  poids_g integer check (poids_g between 1 and 500000),
  matieres text[] not null default '{}' check (cardinality(matieres) <= 24),
  fragile boolean not null default false,
  -- Faite pour recevoir aliments ou boissons (plat, tajine de cuisson,
  -- théière, verre). Fait référence pour la fiche export (BM-25).
  contact_alimentaire boolean not null default false,
  cree_le timestamptz not null default now(),
  cree_par uuid,
  modifie_le timestamptz not null default now(),
  soumise_le timestamptz,
  soumise_par uuid,
  relue_le timestamptz,
  relue_par uuid,
  publiee_le timestamptz,
  retiree_le timestamptz,
  constraint pieces_delai_sur_commande check ((mode_vente = 'sur_commande') = (delai_jours is not null)),
  constraint pieces_stock_en_stock check ((mode_vente = 'en_stock') = (stock is not null)),
  constraint pieces_publiee_datee check (statut <> 'publiee' or publiee_le is not null)
);

create index pieces_vitrine on public.pieces (publiee_le desc, id desc) where statut = 'publiee';
create index pieces_vendeur on public.pieces (vendeur_id, statut);
create index pieces_categorie on public.pieces (categorie_id);
create index pieces_a_relire on public.pieces (soumise_le) where statut = 'a_relire';

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  piece_id uuid not null references public.pieces (id),
  -- Place parmi les photos montrées (1 : la photo principale).
  ordre smallint not null check (ordre between 1 and 4),
  vue text not null default 'face' check (vue in ('face', 'detail', 'dos', 'atelier')),
  -- L'original, tel que déposé (R2) ; la copie optimisée et la vignette sont
  -- faites à partir de lui, à part.
  chemin_origine text not null unique check (char_length(chemin_origine) <= 200),
  chemin_optimisee text not null check (char_length(chemin_optimisee) <= 200),
  chemin_vignette text check (char_length(chemin_vignette) <= 200),
  type_mime text not null check (type_mime in ('image/jpeg', 'image/png', 'image/webp', 'image/svg+xml')),
  largeur_px integer not null check (largeur_px between 1 and 20000),
  hauteur_px integer not null check (hauteur_px between 1 and 20000),
  poids_octets bigint check (poids_octets between 1 and 20000000),
  -- Retirée de la fiche : elle n'est plus montrée, l'original reste gardé.
  retiree_le timestamptz,
  cree_le timestamptz not null default now(),
  cree_par uuid
);

create index photos_piece on public.photos (piece_id, ordre) where retiree_le is null;

create table public.traductions (
  piece_id uuid not null references public.pieces (id),
  langue text not null check (langue in ('fr', 'ar', 'en', 'es', 'zgh')),
  titre text not null check (char_length(titre) between 3 and 120),
  description text not null default '' check (char_length(description) <= 2000),
  -- vendeur (traduit par l'atelier), equipe (par l'équipe Basmarket), ia
  -- (traduit par IA : la fiche porte la mention, R3).
  origine text not null check (origine in ('vendeur', 'equipe', 'ia')),
  -- Validée par le vendeur (R1) : seule une traduction validée est montrée.
  validee boolean not null default false,
  validee_le timestamptz,
  validee_par uuid,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  primary key (piece_id, langue),
  constraint traductions_validee_datee check (not validee or validee_le is not null)
);

-- Présentation d'un atelier dans la vitrine : le nom de la personne (avec
-- son accord, loi 09-08) et le libellé du bouton « Commander à… ». BM-22
-- (V2) reprendra l'accord dans consentements_artisan.
create table public.presentations_ateliers (
  vendeur_id uuid primary key references public.vendeurs (id) on delete cascade,
  nom_maalem text check (char_length(nom_maalem) between 2 and 60),
  accord_nom_le timestamptz,
  -- Comment l'accord a été recueilli (à l'atelier, en darija, par qui…).
  accord_nom_note text not null default '' check (char_length(accord_nom_note) <= 300),
  appellation text not null default 'atelier' check (appellation in ('atelier', 'maalem', 'maalma', 'cooperative')),
  modifie_le timestamptz not null default now(),
  modifie_par uuid,
  constraint presentations_nom_accord check (nom_maalem is null or accord_nom_le is not null),
  constraint presentations_accord_nom check (accord_nom_le is null or nom_maalem is not null),
  constraint presentations_appellation_nom check (appellation not in ('maalem', 'maalma') or nom_maalem is not null)
);

-- ---------------------------------------------------------------------------
-- 4. Droits et règles d'accès : tout est fermé au public
-- ---------------------------------------------------------------------------
-- Lecture directe : l'équipe, et le vendeur pour ce qui est à lui. Aucune
-- écriture directe (ni droit ni politique) : les fonctions seulement. Le
-- public lit la vitrine par ses fonctions, qui ne rendent que les pièces
-- publiées d'un atelier vérifié.
alter table public.pieces enable row level security;
alter table public.photos enable row level security;
alter table public.traductions enable row level security;
alter table public.presentations_ateliers enable row level security;

revoke all on public.pieces, public.photos, public.traductions, public.presentations_ateliers from anon, authenticated;
grant select on public.pieces, public.photos, public.traductions, public.presentations_ateliers to authenticated;

create policy pieces_equipe_lecture on public.pieces
  for select to authenticated using (public.est_equipe());
create policy pieces_vendeur_lecture on public.pieces
  for select to authenticated using (
    exists (select 1 from public.vendeurs v where v.id = pieces.vendeur_id and v.profil_id = auth.uid()));

create policy photos_equipe_lecture on public.photos
  for select to authenticated using (public.est_equipe());
create policy photos_vendeur_lecture on public.photos
  for select to authenticated using (
    exists (select 1 from public.pieces p join public.vendeurs v on v.id = p.vendeur_id
             where p.id = photos.piece_id and v.profil_id = auth.uid()));

create policy traductions_equipe_lecture on public.traductions
  for select to authenticated using (public.est_equipe());
create policy traductions_vendeur_lecture on public.traductions
  for select to authenticated using (
    exists (select 1 from public.pieces p join public.vendeurs v on v.id = p.vendeur_id
             where p.id = traductions.piece_id and v.profil_id = auth.uid()));

create policy presentations_ateliers_equipe_lecture on public.presentations_ateliers
  for select to authenticated using (public.est_equipe());
create policy presentations_ateliers_vendeur_lecture on public.presentations_ateliers
  for select to authenticated using (
    exists (select 1 from public.vendeurs v where v.id = presentations_ateliers.vendeur_id and v.profil_id = auth.uid()));

-- ---------------------------------------------------------------------------
-- 5. Déclencheurs : règles tenues sur tous les chemins
-- ---------------------------------------------------------------------------

-- Une pièce : catégorie permise (R6), façon de vendre proposée par l'atelier,
-- date de modification. Les règles R6 se vérifient quand la catégorie,
-- l'état, le vendeur ou la publication changent (une catégorie fermée plus
-- tard n'empêche pas de corriger le stock d'une pièce déjà là ; la vitrine,
-- elle, la cache aussitôt).
create or replace function public.pieces_avant_ecriture()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v public.vendeurs;
  c public.categories;
begin
  if tg_op = 'UPDATE' then
    new.id := old.id;
    new.cree_le := old.cree_le;
    new.cree_par := old.cree_par;
    new.modifie_le := now();
  end if;
  if tg_op = 'INSERT'
     or new.categorie_id is distinct from old.categorie_id
     or new.etat is distinct from old.etat
     or new.vendeur_id is distinct from old.vendeur_id
     or new.mode_vente is distinct from old.mode_vente
     or (new.statut in ('a_relire', 'publiee') and new.statut is distinct from old.statut) then
    select * into v from public.vendeurs where id = new.vendeur_id;
    select * into c from public.categories where id = new.categorie_id;
    if v.id is null then raise exception 'vendeur_inconnu'; end if;
    if c.id is null then raise exception 'categorie_inconnue'; end if;
    if c.interdite then raise exception 'categorie_interdite'; end if;
    if v.type = 'particulier' and (new.etat <> 'occasion' or not c.ouverte_particuliers) then
      raise exception 'particulier_occasion_seulement';
    end if;
    if not public.categorie_permise(c.id, v.type) then raise exception 'categorie_non_permise'; end if;
    if not (new.mode_vente = any (v.modes_vente)) then raise exception 'mode_vente_non_propose'; end if;
  end if;
  return new;
end $$;

create trigger pieces_avant_ecriture
  before insert or update on public.pieces
  for each row execute function public.pieces_avant_ecriture();

-- Personne n'efface une pièce (elle se retire) : ses photos d'origine et son
-- historique restent (R2).
create or replace function public.pieces_ineffacables()
returns trigger
language plpgsql
as $$
begin
  raise exception 'suppression_interdite' using errcode = '42501';
end $$;

create trigger pieces_ni_suppression
  before delete on public.pieces
  for each row execute function public.pieces_ineffacables();

-- R2 : l'original d'une photo n'est jamais modifié ni supprimé. Seuls
-- changent sa place, sa vue, sa copie optimisée (recadrage, lumière) et son
-- retrait de la fiche (l'original reste gardé).
create or replace function public.photos_origine_inalterable()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'suppression_interdite' using errcode = '42501';
  end if;
  if new.id is distinct from old.id or new.piece_id is distinct from old.piece_id
     or new.chemin_origine is distinct from old.chemin_origine or new.type_mime is distinct from old.type_mime
     or new.largeur_px is distinct from old.largeur_px or new.hauteur_px is distinct from old.hauteur_px
     or new.poids_octets is distinct from old.poids_octets or new.cree_le is distinct from old.cree_le
     or new.cree_par is distinct from old.cree_par
     or (old.retiree_le is not null and new.retiree_le is distinct from old.retiree_le) then
    raise exception 'photo_origine_inalterable' using errcode = '42501';
  end if;
  return new;
end $$;

create trigger photos_origine_inalterable
  before update or delete on public.photos
  for each row execute function public.photos_origine_inalterable();

create trigger photos_pas_de_vidage
  before truncate on public.photos
  for each statement execute function public.pieces_ineffacables();

create trigger pieces_pas_de_vidage
  before truncate on public.pieces
  for each statement execute function public.pieces_ineffacables();

-- Une traduction n'est jamais dans la langue d'origine de sa pièce.
create or replace function public.traductions_avant_ecriture()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if exists (select 1 from public.pieces p where p.id = new.piece_id and p.langue_origine = new.langue) then
    raise exception 'traduction_langue_origine';
  end if;
  if tg_op = 'UPDATE' then new.modifie_le := now(); end if;
  return new;
end $$;

create trigger traductions_avant_ecriture
  before insert or update on public.traductions
  for each row execute function public.traductions_avant_ecriture();

-- « Maâlem », « maâlma » et « coopérative » : pour un artisan seulement.
create or replace function public.presentations_avant_ecriture()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.appellation <> 'atelier'
     and not exists (select 1 from public.vendeurs v where v.id = new.vendeur_id and v.type = 'artisan') then
    raise exception 'appellation_invalide';
  end if;
  new.modifie_le := now();
  return new;
end $$;

create trigger presentations_avant_ecriture
  before insert or update on public.presentations_ateliers
  for each row execute function public.presentations_avant_ecriture();

-- ---------------------------------------------------------------------------
-- 6. Aides internes (EXECUTE fermé à tous : appelées par les fonctions
--    security definer de cette brique)
-- ---------------------------------------------------------------------------

-- Identifiant venu d'une adresse (« /piece/… ») : null s'il n'en est pas un,
-- pour répondre « introuvable » plutôt qu'une erreur de format.
create or replace function public.uuid_ou_null(p_texte text)
returns uuid
language sql
immutable
as $$
  select case when p_texte ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then p_texte::uuid end
$$;

-- Les pièces que le public peut voir : publiées, d'un atelier vérifié qui a
-- le rôle vendeur, dans une catégorie permise pour son type (R6). Une pièce
-- qui sort de ces conditions (atelier suspendu, catégorie fermée) disparaît
-- aussitôt de la vitrine, sans qu'on touche à la pièce.
create or replace function public.pieces_visibles()
returns setof public.pieces
language sql
stable
as $$
  select p.*
    from public.pieces p
    join public.vendeurs v on v.id = p.vendeur_id and v.statut = 'verifie'
    join public.profils pr on pr.id = v.profil_id and 'vendeur' = any (pr.roles)
    join public.categories c on c.id = p.categorie_id and not c.interdite
   where p.statut = 'publiee'
     and (v.type in ('artisan', 'commercant') or (v.type = 'particulier' and p.etat = 'occasion' and c.ouverte_particuliers))
$$;

-- Le texte d'une pièce dans une langue : sa traduction validée, sinon son
-- original (la fiche dit alors « texte original en … »).
create or replace function public.texte_piece(p public.pieces, p_langue text)
returns jsonb
language sql
stable
as $$
  select coalesce(
    (select jsonb_build_object('titre', t.titre, 'description', t.description, 'langue', t.langue,
                               'origine', t.origine, 'traduction', true)
       from public.traductions t
      where t.piece_id = p.id and t.langue = p_langue and t.validee and p_langue <> p.langue_origine),
    jsonb_build_object('titre', p.titre, 'description', p.description, 'langue', p.langue_origine,
                       'origine', p.origine_texte, 'traduction', false))
$$;

-- Ce qu'on dit publiquement d'un atelier vérifié : les champs de
-- vendeur_public (BM-02), le nom de la personne seulement avec son accord,
-- le libellé du bouton « Commander à… ». null si l'atelier n'est pas vérifié.
create or replace function public.atelier_public(p_vendeur_id uuid)
returns jsonb
language sql
stable
as $$
  select public.vendeur_public(p_vendeur_id) || jsonb_build_object(
    'nom_maalem', (select pa.nom_maalem from public.presentations_ateliers pa
                    where pa.vendeur_id = p_vendeur_id and pa.accord_nom_le is not null),
    'appellation', coalesce((select pa.appellation from public.presentations_ateliers pa
                              where pa.vendeur_id = p_vendeur_id), 'atelier'))
$$;

-- Photo principale d'une pièce (la première montrée), ou null.
create or replace function public.photo_principale(p_piece_id uuid)
returns public.photos
language sql
stable
as $$
  select ph.* from public.photos ph
   where ph.piece_id = p_piece_id and ph.retiree_le is null
   order by ph.ordre, ph.cree_le
   limit 1
$$;

-- Une pièce sur une carte de la vitrine (liste, page de l'atelier).
create or replace function public.carte_piece(p public.pieces, p_langue text)
returns jsonb
language sql
stable
as $$
  select jsonb_build_object(
    'id', p.id,
    'titre', x.t ->> 'titre',
    'langue', x.t ->> 'langue',
    'prix_centimes', p.prix_centimes,
    'etat', p.etat,
    'mode_vente', p.mode_vente,
    'delai_jours', p.delai_jours,
    'disponible', p.mode_vente = 'sur_commande' or coalesce(p.stock, 0) > 0,
    'categorie', c.code,
    'vendeur', jsonb_build_object('id', v.id, 'nom_atelier', v.nom_atelier, 'souk', v.souk, 'type', v.type),
    'photo', case when ph.id is not null then jsonb_build_object(
               'vignette', coalesce(ph.chemin_vignette, ph.chemin_optimisee), 'optimisee', ph.chemin_optimisee,
               'largeur_px', ph.largeur_px, 'hauteur_px', ph.hauteur_px, 'vue', ph.vue) end
  )
  from (select public.texte_piece(p, p_langue) as t) x
  join public.vendeurs v on v.id = p.vendeur_id
  join public.categories c on c.id = p.categorie_id
  left join lateral (select * from public.photo_principale(p.id)) ph on true
$$;

-- Ce qu'on cherche dans une pièce : ses textes et ses traductions validées,
-- l'atelier (nom, métier, souk, nom du maâlem s'il l'accepte), la catégorie
-- et les matières dans les 5 langues. Ramené à la clé de comparaison de
-- BM-03 (accents, casse, tachkil, hamza, article « ال » sans effet).
create or replace function public.texte_recherche_piece(p public.pieces)
returns text
language sql
stable
as $$
  select ' ' || coalesce(public.cle_nom_categorie(concat_ws(' ',
    p.titre, p.description, v.nom_atelier, v.metier, v.souk,
    (select pa.nom_maalem from public.presentations_ateliers pa where pa.vendeur_id = v.id and pa.accord_nom_le is not null),
    (select string_agg(x.value, ' ') from jsonb_each_text(c.noms) x),
    (select string_agg(t.titre || ' ' || t.description, ' ') from public.traductions t where t.piece_id = p.id and t.validee),
    (select string_agg(x.value, ' ') from public.matieres m cross join lateral jsonb_each_text(m.noms) x
      where m.code = any (p.matieres))
  )), '') || ' '
  from public.vendeurs v, public.categories c
  where v.id = p.vendeur_id and c.id = p.categorie_id
$$;

-- Vrai si le fichier existe dans le stockage : Supabase Storage, ou la
-- doublure de la démo et des tests (demo.fichiers).
create or replace function public.fichier_existe(p_bucket text, p_chemin text)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v boolean := false;
begin
  if to_regclass('storage.objects') is not null then
    execute 'select exists (select 1 from storage.objects where bucket_id = $1 and name = $2)' into v using p_bucket, p_chemin;
  elsif to_regclass('demo.fichiers') is not null then
    execute 'select exists (select 1 from demo.fichiers where bucket = $1 and chemin = $2)' into v using p_bucket, p_chemin;
  end if;
  return coalesce(v, false);
end $$;

-- Lecture d'un entier d'un objet JSON : absent ou null → null ; sinon un
-- nombre entier entre p_min et p_max, ou l'erreur p_code.
create or replace function public.entier_json(p jsonb, p_cle text, p_min bigint, p_max bigint, p_code text)
returns bigint
language plpgsql
immutable
as $$
declare
  n numeric;
begin
  if p is null or not (p ? p_cle) or jsonb_typeof(p -> p_cle) = 'null' then return null; end if;
  if jsonb_typeof(p -> p_cle) <> 'number' then raise exception '%', p_code; end if;
  n := (p ->> p_cle)::numeric;
  if n <> trunc(n) or n < p_min or n > p_max then raise exception '%', p_code; end if;
  return n::bigint;
end $$;

-- Un booléen d'un objet JSON (absent : p_defaut).
create or replace function public.booleen_json(p jsonb, p_cle text, p_defaut boolean)
returns boolean
language plpgsql
immutable
as $$
begin
  if p is null or not (p ? p_cle) then return p_defaut; end if;
  if jsonb_typeof(p -> p_cle) <> 'boolean' then raise exception 'modification_invalide'; end if;
  return (p ->> p_cle)::boolean;
end $$;

-- Les champs d'une pièce saisis dans la console, contrôlés. p_avant : la
-- pièce telle qu'elle est (null à la création) ; les champs absents de
-- p_piece gardent leur valeur. Les règles R6 et la façon de vendre sont
-- aussi tenues par le déclencheur.
create or replace function public.piece_depuis_saisie(p_vendeur public.vendeurs, p_avant public.pieces, p_piece jsonb)
returns public.pieces
language plpgsql
stable
as $$
declare
  r public.pieces;
  c public.categories;
  k text;
  v_matieres text[];
  v_titre text;
begin
  if p_piece is null or jsonb_typeof(p_piece) <> 'object' then raise exception 'modification_invalide'; end if;
  for k in select jsonb_object_keys(p_piece) loop
    if k not in ('categorie', 'titre', 'description', 'langue_origine', 'origine_texte', 'prix_centimes', 'etat',
                 'mode_vente', 'delai_jours', 'stock', 'longueur_mm', 'largeur_mm', 'hauteur_mm', 'poids_g',
                 'matieres', 'fragile', 'contact_alimentaire') then
      raise exception 'modification_invalide';
    end if;
  end loop;

  if p_avant.id is not null then
    r := p_avant;
  else
    r.vendeur_id := p_vendeur.id;
    r.statut := 'brouillon';
    r.origine_texte := 'vendeur';
    r.description := '';
    r.matieres := '{}';
    r.fragile := false;
    r.contact_alimentaire := false;
    r.stock := 1;
  end if;

  if p_piece ? 'categorie' then
    select * into c from public.categories where code = p_piece ->> 'categorie';
    if c.id is null then raise exception 'categorie_inconnue'; end if;
    r.categorie_id := c.id;
  end if;
  if r.categorie_id is null then raise exception 'categorie_inconnue'; end if;

  if p_piece ? 'titre' or p_avant.id is null then
    v_titre := public.texte_propre(p_piece ->> 'titre');
    if v_titre is null or char_length(v_titre) not between 3 and 120 or public.lettres_et_chiffres(v_titre) < 3 then
      raise exception 'titre_piece_invalide';
    end if;
    r.titre := v_titre;
  end if;
  if p_piece ? 'description' then
    r.description := coalesce(public.texte_propre_multiligne(p_piece ->> 'description'), '');
    if char_length(r.description) > 2000 then raise exception 'texte_trop_long'; end if;
  end if;
  if p_piece ? 'langue_origine' or p_avant.id is null then
    if coalesce(p_piece ->> 'langue_origine', '') not in ('fr', 'ar', 'en', 'es', 'zgh') then raise exception 'langue_invalide'; end if;
    r.langue_origine := p_piece ->> 'langue_origine';
  end if;
  if p_piece ? 'origine_texte' then
    if coalesce(p_piece ->> 'origine_texte', '') not in ('vendeur', 'ia') then raise exception 'modification_invalide'; end if;
    r.origine_texte := p_piece ->> 'origine_texte';
  end if;
  if p_piece ? 'prix_centimes' or p_avant.id is null then
    r.prix_centimes := public.entier_json(p_piece, 'prix_centimes', 100, 100000000, 'prix_invalide');
    if r.prix_centimes is null then raise exception 'prix_invalide'; end if;
  end if;
  if p_piece ? 'etat' or p_avant.id is null then
    if coalesce(p_piece ->> 'etat', '') not in ('neuf', 'occasion') then raise exception 'etat_invalide'; end if;
    r.etat := p_piece ->> 'etat';
  end if;
  if p_piece ? 'mode_vente' or p_avant.id is null then
    if coalesce(p_piece ->> 'mode_vente', '') not in ('en_stock', 'sur_commande') then raise exception 'mode_vente_piece_invalide'; end if;
    r.mode_vente := p_piece ->> 'mode_vente';
  end if;
  if p_piece ? 'delai_jours' then r.delai_jours := public.entier_json(p_piece, 'delai_jours', 1, 365, 'delai_invalide'); end if;
  if p_piece ? 'stock' then r.stock := public.entier_json(p_piece, 'stock', 0, 9999, 'stock_invalide'); end if;
  if r.mode_vente = 'sur_commande' then
    r.stock := null;
    if r.delai_jours is null then raise exception 'delai_invalide'; end if;
  else
    r.delai_jours := null;
    if r.stock is null then raise exception 'stock_invalide'; end if;
  end if;

  if p_piece ? 'longueur_mm' then r.longueur_mm := public.entier_json(p_piece, 'longueur_mm', 1, 10000, 'dimension_invalide'); end if;
  if p_piece ? 'largeur_mm' then r.largeur_mm := public.entier_json(p_piece, 'largeur_mm', 1, 10000, 'dimension_invalide'); end if;
  if p_piece ? 'hauteur_mm' then r.hauteur_mm := public.entier_json(p_piece, 'hauteur_mm', 1, 10000, 'dimension_invalide'); end if;
  if p_piece ? 'poids_g' then r.poids_g := public.entier_json(p_piece, 'poids_g', 1, 500000, 'poids_invalide'); end if;

  if p_piece ? 'matieres' then
    if jsonb_typeof(p_piece -> 'matieres') = 'null' then
      v_matieres := '{}';
    elsif jsonb_typeof(p_piece -> 'matieres') <> 'array'
          or exists (select 1 from jsonb_array_elements(p_piece -> 'matieres') e where jsonb_typeof(e) <> 'string') then
      raise exception 'matiere_inconnue';
    else
      v_matieres := array(select e from jsonb_array_elements_text(p_piece -> 'matieres') with ordinality x(e, n) order by n);
    end if;
    if exists (select 1 from unnest(v_matieres) m where not exists (select 1 from public.matieres mt where mt.code = m)) then
      raise exception 'matiere_inconnue';
    end if;
    if cardinality(v_matieres) <> (select count(distinct m) from unnest(v_matieres) m) then
      raise exception 'matiere_en_double';
    end if;
    r.matieres := v_matieres;
  end if;

  r.fragile := public.booleen_json(p_piece, 'fragile', r.fragile);
  r.contact_alimentaire := public.booleen_json(p_piece, 'contact_alimentaire', r.contact_alimentaire);
  return r;
end $$;

-- Nom affiché d'un membre de l'équipe (console), ou null.
create or replace function public.nom_profil(p_id uuid)
returns text
language sql
stable
as $$
  select nullif(nom_affiche, '') from public.profils where id = p_id
$$;

-- La pièce telle que la console la montre : tous ses champs, l'atelier, la
-- catégorie, toutes ses photos (retirées comprises) et ses traductions, qui
-- l'a préparée, envoyée, relue, et ce que l'écran doit signaler.
create or replace function public.piece_console(p public.pieces)
returns jsonb
language sql
stable
as $$
  select to_jsonb(p) || jsonb_build_object(
    'categorie', jsonb_build_object('id', c.id, 'code', c.code, 'noms', c.noms,
                                    'ouverte_particuliers', c.ouverte_particuliers, 'interdite', c.interdite),
    'vendeur', jsonb_build_object('id', v.id, 'nom_atelier', v.nom_atelier, 'type', v.type, 'statut', v.statut,
                                  'modes_vente', to_jsonb(v.modes_vente), 'metier', v.metier, 'souk', v.souk),
    'photos', coalesce((select jsonb_agg(to_jsonb(ph) order by ph.retiree_le is not null, ph.ordre, ph.cree_le)
                          from public.photos ph where ph.piece_id = p.id), '[]'::jsonb),
    'traductions', coalesce((select jsonb_agg(to_jsonb(t) order by t.langue)
                               from public.traductions t where t.piece_id = p.id), '[]'::jsonb),
    'cree_par_nom', public.nom_profil(p.cree_par),
    'soumise_par_nom', public.nom_profil(p.soumise_par),
    'relue_par_nom', public.nom_profil(p.relue_par),
    'premiere_piece', not exists (select 1 from public.pieces o where o.vendeur_id = p.vendeur_id and o.publiee_le is not null),
    'peut_relire', auth.uid() is distinct from p.cree_par and auth.uid() is distinct from p.soumise_par,
    'visible', exists (select 1 from public.pieces_visibles() x where x.id = p.id),
    'photo_min_px', public.reglage_entier('photo_principale_min_px'),
    'photo_principale_petite', coalesce((select least(ph.largeur_px, ph.hauteur_px) < public.reglage_entier('photo_principale_min_px')
                                           from public.photo_principale(p.id) ph where ph.id is not null), false)
  )
  from public.vendeurs v, public.categories c
  where v.id = p.vendeur_id and c.id = p.categorie_id
$$;

-- Verrouille une pièce pour la modifier (les gestes sur une même pièce
-- passent l'un après l'autre) et vérifie que personne ne l'a changée depuis
-- que la console l'a lue (p_modifiee_le : sa date de modification lue).
create or replace function public.piece_a_modifier(p_piece_id uuid, p_modifiee_le timestamptz)
returns public.pieces
language plpgsql
as $$
declare
  p public.pieces;
begin
  select * into p from public.pieces where id = p_piece_id for update;
  if p.id is null then raise exception 'piece_inconnue'; end if;
  if p_modifiee_le is null or p.modifie_le <> p_modifiee_le then raise exception 'piece_modifiee'; end if;
  return p;
end $$;

-- Publie une pièce verrouillée, ou l'envoie en relecture si son atelier n'a
-- encore aucune pièce publiée (R1). Tout est revérifié : interrupteur,
-- atelier actif (BM-02), au moins une photo, catégorie permise (déclencheur).
create or replace function public.piece_mettre_en_vitrine(p public.pieces, p_relue boolean)
returns public.pieces
language plpgsql
as $$
declare
  v_premiere boolean;
begin
  perform public.exiger_interrupteur('vitrine');
  perform public.exiger_vendeur_actif(p.vendeur_id);
  if not exists (select 1 from public.photos ph where ph.piece_id = p.id and ph.retiree_le is null) then
    raise exception 'piece_sans_photo';
  end if;
  -- Deux premières pièces du même atelier envoyées en même temps : la
  -- décision « première pièce » se prend l'une après l'autre.
  perform pg_advisory_xact_lock(hashtextextended('basmarket.vendeur_pieces:' || p.vendeur_id::text, 0));
  -- Une pièce déjà publiée une fois (retirée puis republiée) compte : son
  -- atelier a déjà passé la relecture.
  v_premiere := not exists (select 1 from public.pieces o where o.vendeur_id = p.vendeur_id and o.publiee_le is not null);
  if p_relue or not v_premiere then
    update public.pieces
       set statut = 'publiee', publiee_le = coalesce(publiee_le, now()), retiree_le = null, motif_statut = null,
           relue_le = case when p_relue then now() else relue_le end,
           relue_par = case when p_relue then auth.uid() else relue_par end,
           soumise_le = case when p_relue then soumise_le else now() end,
           soumise_par = case when p_relue then soumise_par else auth.uid() end
     where id = p.id
     returning * into p;
  else
    update public.pieces
       set statut = 'a_relire', soumise_le = now(), soumise_par = auth.uid(), motif_statut = null
     where id = p.id
     returning * into p;
  end if;
  return p;
end $$;

-- ---------------------------------------------------------------------------
-- 7. Vitrine publique (anon et connectés) : derrière l'interrupteur vitrine
-- ---------------------------------------------------------------------------

-- Liste de la Médina : filtres par catégorie (code), par souk, recherche
-- tolérante aux accents et à l'arabe ; les plus récentes d'abord, par pages
-- (« apres » : le curseur rendu dans « suivant »). Rend aussi le nombre de
-- pièces par catégorie et par souk (chacun selon les autres filtres).
create or replace function public.vitrine_lister(p_filtres jsonb default '{}'::jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  f jsonb := coalesce(p_filtres, '{}'::jsonb);
  v_langue text;
  v_categorie text;
  v_souk text;
  v_mots text[];
  v_limite integer := 24;
  v_apres_le timestamptz;
  v_apres_id uuid;
  k text;
  v jsonb;
begin
  perform public.exiger_interrupteur('vitrine');
  if jsonb_typeof(f) <> 'object' then raise exception 'filtre_invalide'; end if;
  for k in select jsonb_object_keys(f) loop
    if k not in ('langue', 'categorie', 'souk', 'recherche', 'limite', 'apres')
       or (k <> 'limite' and jsonb_typeof(f -> k) not in ('string', 'null'))
       or (k = 'limite' and jsonb_typeof(f -> k) not in ('number', 'null')) then
      raise exception 'filtre_invalide';
    end if;
  end loop;
  v_langue := coalesce(f ->> 'langue', 'fr');
  if v_langue not in ('fr', 'ar', 'en', 'es', 'zgh') then raise exception 'langue_invalide'; end if;
  v_categorie := nullif(f ->> 'categorie', '');
  v_souk := public.cle_nom_categorie(left(f ->> 'souk', 60));
  v_mots := array(select m from unnest(string_to_array(coalesce(public.cle_nom_categorie(left(f ->> 'recherche', 100)), ''), ' ')) m
                   where m <> '' limit 8);
  if jsonb_typeof(f -> 'limite') = 'number' then
    v_limite := least(greatest(floor((f ->> 'limite')::numeric)::integer, 1), 60);
  end if;
  if nullif(f ->> 'apres', '') is not null then
    begin
      v_apres_le := split_part(f ->> 'apres', '|', 1)::timestamptz;
      v_apres_id := split_part(f ->> 'apres', '|', 2)::uuid;
    exception when others then
      raise exception 'filtre_invalide';
    end;
  end if;

  -- Recherche : chaque mot cherché commence un mot du texte de la pièce.
  with base as (
    select p as piece, p.id, p.publiee_le, c.code as categorie,
           public.cle_nom_categorie(vd.souk) as cle_souk, vd.souk,
           case when cardinality(v_mots) > 0 then public.texte_recherche_piece(p) end as doc
      from public.pieces_visibles() p
      join public.vendeurs vd on vd.id = p.vendeur_id
      join public.categories c on c.id = p.categorie_id
     where p.mode_vente = 'sur_commande' or coalesce(p.stock, 0) > 0
  ),
  visibles as (
    select b.*, (b.doc is null or (select bool_and(strpos(b.doc, ' ' || m) > 0) from unnest(v_mots) m)) as trouvee
      from base b
  ),
  choisies as (
    select * from visibles
     where trouvee
       and (v_categorie is null or categorie = v_categorie)
       and (v_souk is null or cle_souk = v_souk)
  ),
  page as (
    select * from choisies
     where v_apres_le is null or (publiee_le, id) < (v_apres_le, v_apres_id)
     order by publiee_le desc, id desc
     limit v_limite + 1
  )
  select jsonb_build_object(
    'pieces', coalesce((select jsonb_agg(public.carte_piece(x.piece, v_langue) order by x.publiee_le desc, x.id desc)
                          from (select * from page order by publiee_le desc, id desc limit v_limite) x), '[]'::jsonb),
    'suivant', (select case when count(*) > v_limite then
                  (select to_char(y.publiee_le at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') || '|' || y.id
                     from (select * from page order by publiee_le desc, id desc offset v_limite - 1 limit 1) y) end
                  from page),
    'total', (select count(*) from choisies),
    'categories', coalesce((select jsonb_agg(jsonb_build_object('code', g.categorie, 'noms', c.noms, 'nombre', g.n)
                                             order by c.ordre, c.code)
                              from (select categorie, count(*) as n from visibles
                                     where trouvee and (v_souk is null or cle_souk = v_souk)
                                     group by categorie) g
                              join public.categories c on c.code = g.categorie), '[]'::jsonb),
    'souks', coalesce((select jsonb_agg(jsonb_build_object('souk', g.souk, 'nombre', g.n) order by g.souk)
                         from (select min(souk) as souk, count(*) as n from visibles
                                where trouvee and cle_souk is not null and (v_categorie is null or categorie = v_categorie)
                                group by cle_souk) g), '[]'::jsonb)
  ) into v;
  return v;
end $$;

-- Fiche d'une pièce publiée. Une pièce non publiée (brouillon, à relire,
-- retirée), d'un atelier non vérifié, ou une adresse fausse : la même
-- réponse, piece_introuvable.
create or replace function public.vitrine_piece(p_piece_id text, p_langue text default 'fr')
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  p public.pieces;
  c public.categories;
  v_texte jsonb;
begin
  perform public.exiger_interrupteur('vitrine');
  if coalesce(p_langue, '') not in ('fr', 'ar', 'en', 'es', 'zgh') then raise exception 'langue_invalide'; end if;
  select * into p from public.pieces_visibles() x where x.id = public.uuid_ou_null(p_piece_id);
  if p.id is null then raise exception 'piece_introuvable'; end if;
  select * into c from public.categories where id = p.categorie_id;
  v_texte := public.texte_piece(p, p_langue);
  return jsonb_build_object(
    'id', p.id,
    'titre', v_texte ->> 'titre',
    'description', v_texte ->> 'description',
    'langue', v_texte ->> 'langue',
    'origine_texte', v_texte ->> 'origine',
    'traduction', (v_texte ->> 'traduction')::boolean,
    'langue_origine', p.langue_origine,
    'langues', (select to_jsonb(array_agg(l order by l)) from (
                  select p.langue_origine as l
                  union select t.langue from public.traductions t where t.piece_id = p.id and t.validee) ls),
    'prix_centimes', p.prix_centimes,
    'etat', p.etat,
    'mode_vente', p.mode_vente,
    'delai_jours', p.delai_jours,
    'disponible', p.mode_vente = 'sur_commande' or coalesce(p.stock, 0) > 0,
    'categorie', jsonb_build_object('code', c.code, 'noms', c.noms),
    'atelier', public.atelier_public(p.vendeur_id),
    'photos', coalesce((select jsonb_agg(jsonb_build_object(
                          'id', ph.id, 'ordre', ph.ordre, 'vue', ph.vue,
                          'origine', ph.chemin_origine, 'optimisee', ph.chemin_optimisee,
                          'vignette', coalesce(ph.chemin_vignette, ph.chemin_optimisee),
                          'type_mime', ph.type_mime, 'largeur_px', ph.largeur_px, 'hauteur_px', ph.hauteur_px,
                          'cree_le', ph.cree_le) order by ph.ordre, ph.cree_le)
                          from public.photos ph where ph.piece_id = p.id and ph.retiree_le is null), '[]'::jsonb),
    'longueur_mm', p.longueur_mm,
    'largeur_mm', p.largeur_mm,
    'hauteur_mm', p.hauteur_mm,
    'poids_g', p.poids_g,
    'matieres', to_jsonb(p.matieres),
    'fragile', p.fragile,
    'contact_alimentaire', p.contact_alimentaire,
    'publiee_le', p.publiee_le
  );
end $$;

-- Page d'un atelier vérifié : l'atelier et le maâlem d'abord, puis ses
-- pièces publiées, les pièces « sur commande » en tête (« Commander à cet
-- atelier »).
create or replace function public.vitrine_atelier(p_vendeur_id text, p_langue text default 'fr')
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_id uuid := public.uuid_ou_null(p_vendeur_id);
  v_atelier jsonb;
begin
  perform public.exiger_interrupteur('vitrine');
  if coalesce(p_langue, '') not in ('fr', 'ar', 'en', 'es', 'zgh') then raise exception 'langue_invalide'; end if;
  v_atelier := public.atelier_public(v_id);
  if v_atelier is null
     or not exists (select 1 from public.vendeurs v join public.profils pr on pr.id = v.profil_id
                     where v.id = v_id and 'vendeur' = any (pr.roles)) then
    raise exception 'atelier_introuvable';
  end if;
  return jsonb_build_object(
    'atelier', v_atelier,
    'pieces', coalesce((select jsonb_agg(public.carte_piece(p, p_langue)
                                         order by p.mode_vente = 'sur_commande' desc, p.publiee_le desc, p.id desc)
                          from public.pieces_visibles() p
                         where p.vendeur_id = v_id and (p.mode_vente = 'sur_commande' or coalesce(p.stock, 0) > 0)), '[]'::jsonb)
  );
end $$;

-- Vrai si la pièce est en vitrine (crochet des signalements, BM-03).
create or replace function public.piece_publique(p_piece_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.pieces_visibles() p where p.id = p_piece_id)
$$;

-- Vrai si la pièce appartient à la personne connectée.
create or replace function public.piece_est_a_moi(p_piece_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() is not null and exists (
    select 1 from public.pieces p join public.vendeurs v on v.id = p.vendeur_id
     where p.id = p_piece_id and v.profil_id = auth.uid())
$$;

-- Vrai si l'utilisateur connecté peut lire ce fichier du bucket « pieces » :
-- photo montrée d'une pièce en vitrine, ou pièce à lui, ou équipe. Sert la
-- règle de lecture du stockage Supabase (URL signées).
create or replace function public.photo_lisible(p_chemin text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.photos ph
     where p_chemin in (ph.chemin_origine, ph.chemin_optimisee, ph.chemin_vignette)
       and (public.est_equipe()
            or public.piece_est_a_moi(ph.piece_id)
            or (ph.retiree_le is null and public.piece_publique(ph.piece_id))))
$$;

-- Chemin permis pour un dépôt dans le bucket « pieces » :
-- <pièce>/<photo>/origine.(jpg|png|webp) | optimisee.(webp|jpg) | vignette.(webp|jpg),
-- pour une pièce qui existe.
create or replace function public.chemin_photo_permis(p_chemin text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(p_chemin ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/(origine\.(jpg|png|webp)|optimisee\.(webp|jpg)|vignette\.(webp|jpg))$', false)
     and exists (select 1 from public.pieces p where p.id = public.uuid_ou_null(split_part(p_chemin, '/', 1)))
$$;

-- ---------------------------------------------------------------------------
-- 8. Console de l'équipe
-- ---------------------------------------------------------------------------

-- Les pièces, par statut (« a_relire » : la plus ancienne en tête), par
-- atelier, par recherche ; et le nombre de pièces de chaque statut.
create or replace function public.console_lister_pieces(p_filtre jsonb default '{}'::jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  f jsonb := coalesce(p_filtre, '{}'::jsonb);
  v_statut text;
  v_vendeur uuid;
  v_q text;
  k text;
begin
  perform public.exiger_equipe();
  if jsonb_typeof(f) <> 'object' then raise exception 'filtre_invalide'; end if;
  for k in select jsonb_object_keys(f) loop
    if k not in ('statut', 'vendeur_id', 'recherche') or jsonb_typeof(f -> k) not in ('string', 'null') then
      raise exception 'filtre_invalide';
    end if;
  end loop;
  v_statut := nullif(f ->> 'statut', '');
  if v_statut is not null and v_statut not in ('brouillon', 'a_relire', 'publiee', 'retiree') then raise exception 'filtre_invalide'; end if;
  if nullif(f ->> 'vendeur_id', '') is not null then
    v_vendeur := public.uuid_ou_null(f ->> 'vendeur_id');
    if v_vendeur is null then raise exception 'filtre_invalide'; end if;
  end if;
  v_q := nullif(btrim(coalesce(f ->> 'recherche', '')), '');
  if char_length(coalesce(v_q, '')) > 60 then raise exception 'texte_trop_long'; end if;

  return jsonb_build_object(
    'pieces', coalesce((
      select jsonb_agg(x.j order by x.cle_attente nulls last, x.modifie_le desc, x.id)
        from (
          select jsonb_build_object(
                   'id', p.id, 'titre', p.titre, 'langue_origine', p.langue_origine, 'statut', p.statut,
                   'prix_centimes', p.prix_centimes, 'etat', p.etat, 'mode_vente', p.mode_vente,
                   'modifie_le', p.modifie_le, 'soumise_le', p.soumise_le, 'publiee_le', p.publiee_le,
                   'motif_statut', p.motif_statut,
                   'categorie', jsonb_build_object('code', c.code, 'noms', c.noms),
                   'vendeur', jsonb_build_object('id', v.id, 'nom_atelier', v.nom_atelier, 'type', v.type, 'statut', v.statut),
                   'photo', (select jsonb_build_object('vignette', coalesce(ph.chemin_vignette, ph.chemin_optimisee),
                                                       'largeur_px', ph.largeur_px, 'hauteur_px', ph.hauteur_px)
                               from public.photo_principale(p.id) ph where ph.id is not null),
                   'photos', (select count(*) from public.photos ph where ph.piece_id = p.id and ph.retiree_le is null),
                   'cree_par_nom', public.nom_profil(p.cree_par),
                   'soumise_par_nom', public.nom_profil(p.soumise_par),
                   'peut_relire', auth.uid() is distinct from p.cree_par and auth.uid() is distinct from p.soumise_par,
                   'signalements_ouverts', (select count(*) from public.signalements s
                                             where s.cible_type = 'piece' and s.cible_id = p.id and s.statut = 'ouvert')
                 ) as j,
                 case when p.statut = 'a_relire' then p.soumise_le end as cle_attente,
                 p.modifie_le, p.id
            from public.pieces p
            join public.vendeurs v on v.id = p.vendeur_id
            join public.categories c on c.id = p.categorie_id
           where (v_statut is null or p.statut = v_statut)
             and (v_vendeur is null or p.vendeur_id = v_vendeur)
             and public.texte_correspond(v_q, array[p.titre, v.nom_atelier, v.souk, c.noms ->> 'fr', c.noms ->> 'ar'])
           order by 2 nulls last, 3 desc
           limit 300
        ) x
    ), '[]'::jsonb),
    'compteurs', (select jsonb_build_object(
                    'brouillon', count(*) filter (where p.statut = 'brouillon'),
                    'a_relire', count(*) filter (where p.statut = 'a_relire'),
                    'publiee', count(*) filter (where p.statut = 'publiee'),
                    'retiree', count(*) filter (where p.statut = 'retiree'))
                    from public.pieces p where v_vendeur is null or p.vendeur_id = v_vendeur)
  );
end $$;

-- Une pièce pour la console.
create or replace function public.console_piece(p_piece_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  p public.pieces;
begin
  perform public.exiger_equipe();
  select * into p from public.pieces where id = p_piece_id;
  if p.id is null then raise exception 'piece_inconnue'; end if;
  return public.piece_console(p);
end $$;

-- Les ateliers pour lesquels l'équipe saisit des pièces : type, statut,
-- façons de vendre, présentation (nom du maâlem, accord, libellé), nombre
-- de pièces par statut.
create or replace function public.console_ateliers_pieces()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  perform public.exiger_equipe();
  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'id', v.id, 'nom_atelier', v.nom_atelier, 'type', v.type, 'statut', v.statut,
             'metier', v.metier, 'souk', v.souk, 'modes_vente', to_jsonb(v.modes_vente),
             'presentation', (select jsonb_build_object('nom_maalem', pa.nom_maalem, 'accord_nom_le', pa.accord_nom_le,
                                                        'accord_nom_note', pa.accord_nom_note, 'appellation', pa.appellation,
                                                        'modifie_le', pa.modifie_le)
                                from public.presentations_ateliers pa where pa.vendeur_id = v.id),
             'pieces', (select jsonb_build_object(
                          'brouillon', count(*) filter (where p.statut = 'brouillon'),
                          'a_relire', count(*) filter (where p.statut = 'a_relire'),
                          'publiee', count(*) filter (where p.statut = 'publiee'),
                          'retiree', count(*) filter (where p.statut = 'retiree'))
                          from public.pieces p where p.vendeur_id = v.id)
           ) order by v.statut = 'suspendu', lower(v.nom_atelier))
      from public.vendeurs v
  ), '[]'::jsonb);
end $$;

-- Crée une pièce (brouillon) pour le compte d'un atelier.
create or replace function public.console_creer_piece(p_vendeur_id uuid, p_piece jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v public.vendeurs;
  r public.pieces;
begin
  perform public.exiger_equipe();
  select * into v from public.vendeurs where id = p_vendeur_id;
  if v.id is null then raise exception 'vendeur_inconnu'; end if;
  r := public.piece_depuis_saisie(v, null, p_piece);
  r.id := gen_random_uuid();
  r.cree_le := now();
  r.modifie_le := now();
  r.cree_par := auth.uid();
  insert into public.pieces select r.*;
  select * into r from public.pieces where id = r.id;
  perform public.journal_ecrire('piece.creee', 'piece', r.id::text, r.titre,
    jsonb_build_object('vendeur_id', v.id, 'vendeur', v.nom_atelier));
  return public.piece_console(r);
end $$;

-- Corrige une pièce (tous statuts). Un texte d'origine qui change rend ses
-- traductions à valider de nouveau (R1 : le vendeur valide ce qui est montré).
create or replace function public.console_modifier_piece(p_piece_id uuid, p_piece jsonb, p_modifiee_le timestamptz)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  avant public.pieces;
  r public.pieces;
  v public.vendeurs;
  v_champs text[];
begin
  perform public.exiger_equipe();
  avant := public.piece_a_modifier(p_piece_id, p_modifiee_le);
  select * into v from public.vendeurs where id = avant.vendeur_id;
  r := public.piece_depuis_saisie(v, avant, p_piece);
  if r.langue_origine <> avant.langue_origine
     and exists (select 1 from public.traductions t where t.piece_id = r.id and t.langue = r.langue_origine) then
    raise exception 'traduction_langue_origine';
  end if;
  update public.pieces set
    categorie_id = r.categorie_id, titre = r.titre, description = r.description, langue_origine = r.langue_origine,
    origine_texte = r.origine_texte, prix_centimes = r.prix_centimes, etat = r.etat, mode_vente = r.mode_vente,
    delai_jours = r.delai_jours, stock = r.stock, longueur_mm = r.longueur_mm, largeur_mm = r.largeur_mm,
    hauteur_mm = r.hauteur_mm, poids_g = r.poids_g, matieres = r.matieres, fragile = r.fragile,
    contact_alimentaire = r.contact_alimentaire
   where id = r.id
   returning * into r;
  if r.titre <> avant.titre or r.description <> avant.description or r.langue_origine <> avant.langue_origine then
    update public.traductions set validee = false, validee_le = null, validee_par = null
     where piece_id = r.id and validee;
  end if;
  v_champs := array(select e.key from jsonb_each(to_jsonb(r)) e
                     where e.key not in ('modifie_le') and e.value is distinct from to_jsonb(avant) -> e.key);
  if cardinality(v_champs) > 0 then
    perform public.journal_ecrire('piece.modifiee', 'piece', r.id::text, r.titre,
      jsonb_build_object('champs', to_jsonb(v_champs), 'statut', r.statut));
  end if;
  return public.piece_console(r);
end $$;

-- Publie une pièce (brouillon ou retirée) : publiée tout de suite, ou mise
-- dans la file « à relire » si c'est la première de son atelier (R1).
create or replace function public.console_publier_piece(p_piece_id uuid, p_modifiee_le timestamptz)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  p public.pieces;
  v_avant text;
begin
  perform public.exiger_equipe();
  p := public.piece_a_modifier(p_piece_id, p_modifiee_le);
  if p.statut not in ('brouillon', 'retiree') then raise exception 'statut_piece_invalide'; end if;
  v_avant := p.statut;
  p := public.piece_mettre_en_vitrine(p, false);
  perform public.journal_ecrire(
    case when p.statut = 'publiee' then 'piece.publiee' else 'piece.envoyee_relecture' end,
    'piece', p.id::text, p.titre, jsonb_build_object('avant', v_avant, 'apres', p.statut, 'vendeur_id', p.vendeur_id));
  return public.piece_console(p);
end $$;

-- Relecture d'une pièce « à relire » par un autre membre de l'équipe que
-- celui qui l'a préparée ou envoyée : « publier », ou « renvoyer » en
-- brouillon avec un motif montré au vendeur.
create or replace function public.console_relire_piece(p_piece_id uuid, p_decision text, p_motif text, p_modifiee_le timestamptz)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  p public.pieces;
  v_motif text;
begin
  perform public.exiger_equipe();
  if coalesce(p_decision, '') not in ('publier', 'renvoyer') then raise exception 'decision_invalide'; end if;
  if p_decision = 'renvoyer' then v_motif := public.motif_montre_au_vendeur(p_motif); end if;
  select * into p from public.pieces where id = p_piece_id for update;
  if p.id is null then raise exception 'piece_inconnue'; end if;
  if p.statut <> 'a_relire' then raise exception 'piece_pas_a_relire'; end if;
  if p_modifiee_le is null or p.modifie_le <> p_modifiee_le then raise exception 'piece_modifiee'; end if;
  if auth.uid() = p.cree_par or auth.uid() = p.soumise_par then raise exception 'relecture_par_soi_interdite'; end if;
  if p_decision = 'publier' then
    p := public.piece_mettre_en_vitrine(p, true);
    perform public.journal_ecrire('piece.relue_publiee', 'piece', p.id::text, p.titre,
      jsonb_build_object('avant', 'a_relire', 'apres', 'publiee', 'vendeur_id', p.vendeur_id));
  else
    update public.pieces set statut = 'brouillon', motif_statut = v_motif, relue_le = now(), relue_par = auth.uid()
     where id = p.id returning * into p;
    perform public.journal_ecrire('piece.relue_renvoyee', 'piece', p.id::text, p.titre,
      jsonb_build_object('avant', 'a_relire', 'apres', 'brouillon', 'motif', v_motif, 'vendeur_id', p.vendeur_id));
  end if;
  return public.piece_console(p);
end $$;

-- Retire une pièce de la vitrine (ou de la file), avec un motif montré au
-- vendeur. Elle reste gardée, ses photos aussi, et peut être republiée.
create or replace function public.piece_retirer(p public.pieces, p_motif text, p_source text)
returns public.pieces
language plpgsql
as $$
declare
  v_avant text := p.statut;
begin
  if p.statut not in ('publiee', 'a_relire') then raise exception 'statut_piece_invalide'; end if;
  update public.pieces set statut = 'retiree', motif_statut = p_motif, retiree_le = now()
   where id = p.id returning * into p;
  perform public.journal_ecrire('piece.retiree', 'piece', p.id::text, p.titre,
    jsonb_build_object('avant', v_avant, 'apres', 'retiree', 'motif', p_motif, 'source', p_source, 'vendeur_id', p.vendeur_id));
  return p;
end $$;

create or replace function public.console_retirer_piece(p_piece_id uuid, p_motif text, p_modifiee_le timestamptz)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  p public.pieces;
  v_motif text;
begin
  perform public.exiger_equipe();
  v_motif := public.motif_montre_au_vendeur(p_motif);
  p := public.piece_a_modifier(p_piece_id, p_modifiee_le);
  p := public.piece_retirer(p, v_motif, 'console');
  return public.piece_console(p);
end $$;

-- Ajoute une photo déjà déposée dans le stockage (bucket « pieces »).
-- p_photo : id (celui du chemin), vue, chemin_origine, chemin_optimisee,
-- chemin_vignette, type_mime, largeur_px, hauteur_px, poids_octets.
create or replace function public.console_ajouter_photo(p_piece_id uuid, p_photo jsonb, p_modifiee_le timestamptz)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  p public.pieces;
  v_id uuid;
  v_base text;
  v_ext text;
  v_type text;
  v_origine text;
  v_optimisee text;
  v_vignette text;
  v_vue text;
  v_largeur bigint;
  v_hauteur bigint;
  v_poids bigint;
  v_n integer;
  k text;
begin
  perform public.exiger_equipe();
  if p_photo is null or jsonb_typeof(p_photo) <> 'object' then raise exception 'photo_invalide'; end if;
  for k in select jsonb_object_keys(p_photo) loop
    if k not in ('id', 'vue', 'chemin_origine', 'chemin_optimisee', 'chemin_vignette', 'type_mime',
                 'largeur_px', 'hauteur_px', 'poids_octets') then
      raise exception 'photo_invalide';
    end if;
  end loop;
  p := public.piece_a_modifier(p_piece_id, p_modifiee_le);

  v_id := public.uuid_ou_null(p_photo ->> 'id');
  v_type := p_photo ->> 'type_mime';
  v_vue := coalesce(p_photo ->> 'vue', 'face');
  if v_id is null or v_vue not in ('face', 'detail', 'dos', 'atelier') then raise exception 'photo_invalide'; end if;
  v_ext := case v_type when 'image/jpeg' then 'jpg' when 'image/png' then 'png' when 'image/webp' then 'webp' end;
  if v_ext is null then raise exception 'photo_format_invalide'; end if;
  v_base := p.id::text || '/' || v_id::text || '/';
  v_origine := p_photo ->> 'chemin_origine';
  v_optimisee := p_photo ->> 'chemin_optimisee';
  v_vignette := nullif(p_photo ->> 'chemin_vignette', '');
  if v_origine is distinct from v_base || 'origine.' || v_ext
     or coalesce(v_optimisee, '') not in (v_base || 'optimisee.webp', v_base || 'optimisee.jpg')
     or (v_vignette is not null and v_vignette not in (v_base || 'vignette.webp', v_base || 'vignette.jpg')) then
    raise exception 'photo_invalide';
  end if;
  v_largeur := public.entier_json(p_photo, 'largeur_px', 1, 20000, 'photo_invalide');
  v_hauteur := public.entier_json(p_photo, 'hauteur_px', 1, 20000, 'photo_invalide');
  v_poids := public.entier_json(p_photo, 'poids_octets', 1, 9223372036854775807, 'photo_invalide');
  if v_largeur is null or v_hauteur is null then raise exception 'photo_invalide'; end if;
  if v_poids > 20000000 then raise exception 'photo_trop_lourde'; end if;
  if not public.fichier_existe('pieces', v_origine) or not public.fichier_existe('pieces', v_optimisee)
     or (v_vignette is not null and not public.fichier_existe('pieces', v_vignette)) then
    raise exception 'fichier_introuvable';
  end if;
  if exists (select 1 from public.photos where id = v_id or chemin_origine = v_origine) then raise exception 'photo_invalide'; end if;
  select count(*) into v_n from public.photos where piece_id = p.id and retiree_le is null;
  if v_n >= 4 then raise exception 'trop_de_photos'; end if;

  insert into public.photos (id, piece_id, ordre, vue, chemin_origine, chemin_optimisee, chemin_vignette, type_mime,
                             largeur_px, hauteur_px, poids_octets, cree_par)
  values (v_id, p.id, v_n + 1, v_vue, v_origine, v_optimisee, v_vignette, v_type, v_largeur, v_hauteur, v_poids, auth.uid());
  update public.pieces set modifie_le = now() where id = p.id returning * into p;
  perform public.journal_ecrire('piece.photo_ajoutee', 'piece', p.id::text, p.titre,
    jsonb_build_object('photo_id', v_id, 'vue', v_vue, 'largeur_px', v_largeur, 'hauteur_px', v_hauteur, 'ordre', v_n + 1));
  return public.piece_console(p);
end $$;

-- Retire une photo de la fiche : elle n'est plus montrée, son original reste
-- gardé dans le stockage (R2). Une pièce en vitrine garde au moins une photo.
create or replace function public.console_retirer_photo(p_photo_id uuid, p_modifiee_le timestamptz)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  ph public.photos;
  p public.pieces;
begin
  perform public.exiger_equipe();
  select * into ph from public.photos where id = p_photo_id;
  if ph.id is null or ph.retiree_le is not null then raise exception 'photo_inconnue'; end if;
  p := public.piece_a_modifier(ph.piece_id, p_modifiee_le);
  if p.statut in ('publiee', 'a_relire')
     and (select count(*) from public.photos where piece_id = p.id and retiree_le is null) <= 1 then
    raise exception 'derniere_photo';
  end if;
  update public.photos set retiree_le = now() where id = ph.id;
  update public.photos x set ordre = n.rang
    from (select id, row_number() over (order by ordre, cree_le) as rang
            from public.photos where piece_id = p.id and retiree_le is null) n
   where x.id = n.id and x.ordre <> n.rang;
  update public.pieces set modifie_le = now() where id = p.id returning * into p;
  perform public.journal_ecrire('piece.photo_retiree', 'piece', p.id::text, p.titre,
    jsonb_build_object('photo_id', ph.id, 'chemin_origine', ph.chemin_origine));
  return public.piece_console(p);
end $$;

-- Range les photos montrées (la première est la photo principale) et fixe la
-- vue de chacune. p_photos : [{ id, vue }] dans l'ordre voulu, toutes les
-- photos montrées et elles seules.
create or replace function public.console_ranger_photos(p_piece_id uuid, p_photos jsonb, p_modifiee_le timestamptz)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  p public.pieces;
  e jsonb;
  n integer := 0;
  v_ids uuid[] := '{}';
begin
  perform public.exiger_equipe();
  p := public.piece_a_modifier(p_piece_id, p_modifiee_le);
  if p_photos is null or jsonb_typeof(p_photos) <> 'array' then raise exception 'modification_invalide'; end if;
  for e in select x from jsonb_array_elements(p_photos) x loop
    if jsonb_typeof(e) <> 'object' or public.uuid_ou_null(e ->> 'id') is null
       or coalesce(e ->> 'vue', '') not in ('face', 'detail', 'dos', 'atelier') then
      raise exception 'modification_invalide';
    end if;
    v_ids := v_ids || (e ->> 'id')::uuid;
  end loop;
  if cardinality(v_ids) <> (select count(distinct x) from unnest(v_ids) x)
     or (select coalesce(array_agg(id order by id), '{}') from public.photos where piece_id = p.id and retiree_le is null)
        <> (select coalesce(array_agg(x order by x), '{}') from unnest(v_ids) x) then
    raise exception 'modification_invalide';
  end if;
  for e in select x from jsonb_array_elements(p_photos) x loop
    n := n + 1;
    update public.photos set ordre = n, vue = e ->> 'vue' where id = (e ->> 'id')::uuid;
  end loop;
  update public.pieces set modifie_le = now() where id = p.id returning * into p;
  perform public.journal_ecrire('piece.photos_rangees', 'piece', p.id::text, p.titre,
    jsonb_build_object('ordre', p_photos));
  return public.piece_console(p);
end $$;

-- Enregistre la traduction d'une pièce dans une langue (création ou
-- correction). « validee » : le vendeur l'a validée (R1) ; seule une
-- traduction validée est montrée dans la vitrine.
create or replace function public.console_enregistrer_traduction(p_piece_id uuid, p_traduction jsonb, p_modifiee_le timestamptz)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  p public.pieces;
  t jsonb := p_traduction;
  v_langue text;
  v_titre text;
  v_description text;
  v_origine text;
  v_validee boolean;
  k text;
begin
  perform public.exiger_equipe();
  if t is null or jsonb_typeof(t) <> 'object' then raise exception 'modification_invalide'; end if;
  for k in select jsonb_object_keys(t) loop
    if k not in ('langue', 'titre', 'description', 'origine', 'validee') then raise exception 'modification_invalide'; end if;
  end loop;
  p := public.piece_a_modifier(p_piece_id, p_modifiee_le);
  v_langue := t ->> 'langue';
  if coalesce(v_langue, '') not in ('fr', 'ar', 'en', 'es', 'zgh') then raise exception 'langue_invalide'; end if;
  if v_langue = p.langue_origine then raise exception 'traduction_langue_origine'; end if;
  v_titre := public.texte_propre(t ->> 'titre');
  if v_titre is null or char_length(v_titre) not between 3 and 120 or public.lettres_et_chiffres(v_titre) < 3 then
    raise exception 'titre_piece_invalide';
  end if;
  v_description := coalesce(public.texte_propre_multiligne(t ->> 'description'), '');
  if char_length(v_description) > 2000 then raise exception 'texte_trop_long'; end if;
  v_origine := coalesce(t ->> 'origine', '');
  if v_origine not in ('vendeur', 'equipe', 'ia') then raise exception 'modification_invalide'; end if;
  v_validee := public.booleen_json(t, 'validee', false);
  insert into public.traductions (piece_id, langue, titre, description, origine, validee, validee_le, validee_par)
  values (p.id, v_langue, v_titre, v_description, v_origine, v_validee,
          case when v_validee then now() end, case when v_validee then auth.uid() end)
  on conflict (piece_id, langue) do update set
    titre = excluded.titre, description = excluded.description, origine = excluded.origine,
    validee = excluded.validee,
    validee_le = case when excluded.validee then coalesce(
                   case when traductions.validee and traductions.titre = excluded.titre
                             and traductions.description = excluded.description then traductions.validee_le end,
                   now()) end,
    validee_par = case when excluded.validee then coalesce(
                   case when traductions.validee and traductions.titre = excluded.titre
                             and traductions.description = excluded.description then traductions.validee_par end,
                   auth.uid()) end;
  update public.pieces set modifie_le = now() where id = p.id returning * into p;
  perform public.journal_ecrire('piece.traduction_enregistree', 'piece', p.id::text, p.titre,
    jsonb_build_object('langue', v_langue, 'origine', v_origine, 'validee', v_validee));
  return public.piece_console(p);
end $$;

create or replace function public.console_supprimer_traduction(p_piece_id uuid, p_langue text, p_modifiee_le timestamptz)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  p public.pieces;
begin
  perform public.exiger_equipe();
  p := public.piece_a_modifier(p_piece_id, p_modifiee_le);
  delete from public.traductions where piece_id = p.id and langue = p_langue;
  if not found then raise exception 'traduction_inconnue'; end if;
  update public.pieces set modifie_le = now() where id = p.id returning * into p;
  perform public.journal_ecrire('piece.traduction_supprimee', 'piece', p.id::text, p.titre,
    jsonb_build_object('langue', p_langue));
  return public.piece_console(p);
end $$;

-- Présentation d'un atelier : nom de la personne (avec son accord et la
-- façon dont il a été recueilli), libellé du bouton « Commander à… ».
-- Sans nom : l'accord est retiré aussitôt (loi 09-08). p_modifiee_le : la
-- date de modification lue (null si l'atelier n'a pas encore de
-- présentation) ; refusée si quelqu'un l'a changée entre-temps.
create or replace function public.console_modifier_presentation(p_vendeur_id uuid, p_presentation jsonb, p_modifiee_le timestamptz)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v public.vendeurs;
  avant public.presentations_ateliers;
  r public.presentations_ateliers;
  t jsonb := p_presentation;
  v_nom text;
  v_note text;
  v_appellation text;
  k text;
begin
  perform public.exiger_equipe();
  if t is null or jsonb_typeof(t) <> 'object' then raise exception 'modification_invalide'; end if;
  for k in select jsonb_object_keys(t) loop
    if k not in ('nom_maalem', 'accord_nom_note', 'appellation') then raise exception 'modification_invalide'; end if;
  end loop;
  select * into v from public.vendeurs where id = p_vendeur_id;
  if v.id is null then raise exception 'vendeur_inconnu'; end if;
  -- Deux enregistrements simultanés (même la toute première présentation,
  -- quand il n'y a pas encore de ligne à verrouiller) passent l'un après l'autre.
  perform pg_advisory_xact_lock(hashtextextended('basmarket.presentation:' || v.id::text, 0));
  select * into avant from public.presentations_ateliers where vendeur_id = v.id for update;
  if (avant.vendeur_id is null and p_modifiee_le is not null)
     or (avant.vendeur_id is not null and (p_modifiee_le is null or avant.modifie_le <> p_modifiee_le)) then
    raise exception 'presentation_modifiee';
  end if;
  v_nom := nullif(public.texte_propre(t ->> 'nom_maalem'), '');
  if v_nom is not null and (char_length(v_nom) not between 2 and 60 or public.lettres_et_chiffres(v_nom) < 2) then
    raise exception 'nom_maalem_invalide';
  end if;
  v_note := coalesce(public.texte_propre(t ->> 'accord_nom_note'), '');
  if v_nom is not null then
    if public.lettres_et_chiffres(v_note) < 5 then raise exception 'accord_nom_requis'; end if;
    if char_length(v_note) > 300 then raise exception 'texte_trop_long'; end if;
  else
    v_note := '';
  end if;
  v_appellation := coalesce(t ->> 'appellation', 'atelier');
  if v_appellation not in ('atelier', 'maalem', 'maalma', 'cooperative') then raise exception 'appellation_invalide'; end if;
  if (v_appellation in ('maalem', 'maalma') and v_nom is null)
     or (v_appellation <> 'atelier' and v.type <> 'artisan') then
    raise exception 'appellation_invalide';
  end if;
  insert into public.presentations_ateliers (vendeur_id, nom_maalem, accord_nom_le, accord_nom_note, appellation, modifie_par)
  values (v.id, v_nom, case when v_nom is not null then now() end, v_note, v_appellation, auth.uid())
  on conflict (vendeur_id) do update set
    nom_maalem = excluded.nom_maalem,
    accord_nom_le = case when excluded.nom_maalem is null then null
                         when presentations_ateliers.nom_maalem = excluded.nom_maalem
                              and presentations_ateliers.accord_nom_note = excluded.accord_nom_note
                           then presentations_ateliers.accord_nom_le
                         else now() end,
    accord_nom_note = excluded.accord_nom_note,
    appellation = excluded.appellation,
    modifie_par = excluded.modifie_par
  returning * into r;
  perform public.journal_ecrire('atelier.presentation_modifiee', 'vendeur', v.id::text, v.nom_atelier,
    jsonb_build_object(
      'avant', case when avant.vendeur_id is null then null
                    else jsonb_build_object('nom_maalem', avant.nom_maalem, 'appellation', avant.appellation,
                                            'accord', avant.accord_nom_le is not null) end,
      'apres', jsonb_build_object('nom_maalem', r.nom_maalem, 'appellation', r.appellation,
                                  'accord', r.accord_nom_le is not null)));
  return jsonb_build_object('nom_maalem', r.nom_maalem, 'accord_nom_le', r.accord_nom_le,
                            'accord_nom_note', r.accord_nom_note, 'appellation', r.appellation, 'modifie_le', r.modifie_le);
end $$;

-- ---------------------------------------------------------------------------
-- 9. Crochets des signalements (BM-03), complétés pour les pièces
--    (create or replace, même signature, les autres types gardés)
-- ---------------------------------------------------------------------------
create or replace function public.cible_signalable(p_cible_type text, p_cible_id uuid)
returns boolean
language sql
stable
as $$
  select case p_cible_type
    when 'vendeur' then public.vendeur_public(p_cible_id) is not null
    when 'piece' then public.piece_publique(p_cible_id)
    else false
  end
$$;

create or replace function public.cible_est_a_moi(p_cible_type text, p_cible_id uuid)
returns boolean
language sql
stable
as $$
  select case p_cible_type
    when 'vendeur' then exists (select 1 from public.vendeurs v where v.id = p_cible_id and v.profil_id = auth.uid())
    when 'piece' then public.piece_est_a_moi(p_cible_id)
    else false
  end
$$;

create or replace function public.libelle_cible(p_cible_type text, p_cible_id uuid)
returns text
language sql
stable
as $$
  select case p_cible_type
    when 'vendeur' then (select nom_atelier from public.vendeurs where id = p_cible_id)
    when 'piece' then (select p.titre || ' · ' || v.nom_atelier
                         from public.pieces p join public.vendeurs v on v.id = p.vendeur_id where p.id = p_cible_id)
    else null
  end
$$;

-- Retrait en un geste depuis un signalement : atelier suspendu (BM-02,
-- BM-03) ; pièce retirée de la vitrine avec le motif (BM-04). Avis et
-- réponses : BM-12.
create or replace function public.retirer_cible(p_cible_type text, p_cible_id uuid, p_motif text)
returns jsonb
language plpgsql
as $$
declare
  v_statut text;
  p public.pieces;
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
  if p_cible_type = 'piece' then
    select * into p from public.pieces where id = p_cible_id for update;
    if p.id is null then raise exception 'cible_inconnue'; end if;
    if p.statut in ('publiee', 'a_relire') then
      p := public.piece_retirer(p, public.motif_montre_au_vendeur(p_motif), 'signalement');
    end if;
    return jsonb_build_object('cible_type', p_cible_type, 'cible_id', p_cible_id, 'retiree', true);
  end if;
  raise exception 'retrait_indisponible';
end $$;

-- Les actions de BM-04 s'écrivent seulement par ses fonctions : personne,
-- même dans l'équipe, ne les inscrit au journal à la main (journaliser).
-- Remplace la fonction de BM-03 (même signature) en gardant sa liste et sa
-- comparaison aux « . » et « _ » près ; BM-30 la remplacera pour lire une table.
create or replace function public.action_journal_reservee(p_action text)
returns boolean
language sql
immutable
as $$
  select translate(coalesce(p_action, ''), '.', '_') = any (array[
           -- BM-03
           'vendeur_verifie', 'vendeur_suspendu', 'vendeur_en_attente',
           'categorie_creee', 'categorie_modifiee',
           'signalement_retenu', 'signalement_rejete',
           'interrupteur_allume', 'interrupteur_eteint', 'interrupteur_cree', 'interrupteur_commentaire_modifie',
           'interrupteur_profil_ajoute', 'interrupteur_profil_retire',
           'reglage_modifie',
           -- BM-04
           'piece_creee', 'piece_modifiee', 'piece_publiee', 'piece_envoyee_relecture',
           'piece_relue_publiee', 'piece_relue_renvoyee', 'piece_retiree',
           'piece_photo_ajoutee', 'piece_photo_retiree', 'piece_photos_rangees',
           'piece_traduction_enregistree', 'piece_traduction_supprimee',
           'atelier_presentation_modifiee'
         ])
$$;

-- ---------------------------------------------------------------------------
-- 10. Stockage Supabase : bucket « pieces », privé, en écriture unique (R2)
-- ---------------------------------------------------------------------------
-- Sur Supabase seulement (la démo et les tests n'ont pas de schéma storage :
-- leur doublure est demo.fichiers). Lecture : par URL signée, pour ce que
-- photo_lisible permet. Dépôt : l'équipe, sur un chemin permis. Ni
-- modification ni suppression : aucune règle update ou delete n'existe.
do $$
begin
  if to_regclass('storage.buckets') is not null and to_regclass('storage.objects') is not null then
    execute $q$
      insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
      values ('pieces', 'pieces', false, 20000000, array['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'])
      on conflict (id) do nothing
    $q$;
    execute $q$
      create policy pieces_photos_lecture on storage.objects for select to anon, authenticated
        using (bucket_id = 'pieces' and public.photo_lisible(name))
    $q$;
    execute $q$
      create policy pieces_photos_depot_equipe on storage.objects for insert to authenticated
        with check (bucket_id = 'pieces' and public.est_equipe() and public.chemin_photo_permis(name))
    $q$;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 11. Droits d'exécution
-- ---------------------------------------------------------------------------
-- Internes : appelées seulement par les fonctions et déclencheurs de la base.
revoke execute on function public.pieces_avant_ecriture() from public, anon, authenticated;
revoke execute on function public.pieces_ineffacables() from public, anon, authenticated;
revoke execute on function public.photos_origine_inalterable() from public, anon, authenticated;
revoke execute on function public.traductions_avant_ecriture() from public, anon, authenticated;
revoke execute on function public.presentations_avant_ecriture() from public, anon, authenticated;
revoke execute on function public.uuid_ou_null(text) from public, anon, authenticated;
revoke execute on function public.noms_matiere_valides(jsonb) from public, anon, authenticated;
revoke execute on function public.pieces_visibles() from public, anon, authenticated;
revoke execute on function public.texte_piece(public.pieces, text) from public, anon, authenticated;
revoke execute on function public.atelier_public(uuid) from public, anon, authenticated;
revoke execute on function public.photo_principale(uuid) from public, anon, authenticated;
revoke execute on function public.carte_piece(public.pieces, text) from public, anon, authenticated;
revoke execute on function public.texte_recherche_piece(public.pieces) from public, anon, authenticated;
revoke execute on function public.fichier_existe(text, text) from public, anon, authenticated;
revoke execute on function public.entier_json(jsonb, text, bigint, bigint, text) from public, anon, authenticated;
revoke execute on function public.booleen_json(jsonb, text, boolean) from public, anon, authenticated;
revoke execute on function public.piece_depuis_saisie(public.vendeurs, public.pieces, jsonb) from public, anon, authenticated;
revoke execute on function public.nom_profil(uuid) from public, anon, authenticated;
revoke execute on function public.piece_console(public.pieces) from public, anon, authenticated;
revoke execute on function public.piece_a_modifier(uuid, timestamptz) from public, anon, authenticated;
revoke execute on function public.piece_mettre_en_vitrine(public.pieces, boolean) from public, anon, authenticated;
revoke execute on function public.piece_retirer(public.pieces, text, text) from public, anon, authenticated;
-- Règles du stockage : évaluées pour la personne qui lit ou dépose.
revoke execute on function public.photo_lisible(text) from public;
revoke execute on function public.chemin_photo_permis(text) from public, anon;
grant execute on function public.photo_lisible(text) to anon, authenticated;
grant execute on function public.chemin_photo_permis(text) to authenticated;
-- Crochets des signalements : piece_publique et piece_est_a_moi sont lus au
-- nom de la personne qui signale (signaler est security invoker).
revoke execute on function public.piece_publique(uuid) from public;
revoke execute on function public.piece_est_a_moi(uuid) from public, anon;
grant execute on function public.piece_publique(uuid) to anon, authenticated;
grant execute on function public.piece_est_a_moi(uuid) to authenticated;

-- Vitrine : tout le monde (anon compris).
grant execute on function public.vitrine_lister(jsonb) to anon, authenticated;
grant execute on function public.vitrine_piece(text, text) to anon, authenticated;
grant execute on function public.vitrine_atelier(text, text) to anon, authenticated;

-- Console : l'équipe (contrôlé dans chaque fonction), jamais anon.
revoke execute on function public.console_lister_pieces(jsonb) from public, anon;
revoke execute on function public.console_piece(uuid) from public, anon;
revoke execute on function public.console_ateliers_pieces() from public, anon;
revoke execute on function public.console_creer_piece(uuid, jsonb) from public, anon;
revoke execute on function public.console_modifier_piece(uuid, jsonb, timestamptz) from public, anon;
revoke execute on function public.console_publier_piece(uuid, timestamptz) from public, anon;
revoke execute on function public.console_relire_piece(uuid, text, text, timestamptz) from public, anon;
revoke execute on function public.console_retirer_piece(uuid, text, timestamptz) from public, anon;
revoke execute on function public.console_ajouter_photo(uuid, jsonb, timestamptz) from public, anon;
revoke execute on function public.console_retirer_photo(uuid, timestamptz) from public, anon;
revoke execute on function public.console_ranger_photos(uuid, jsonb, timestamptz) from public, anon;
revoke execute on function public.console_enregistrer_traduction(uuid, jsonb, timestamptz) from public, anon;
revoke execute on function public.console_supprimer_traduction(uuid, text, timestamptz) from public, anon;
revoke execute on function public.console_modifier_presentation(uuid, jsonb, timestamptz) from public, anon;
grant execute on function public.console_lister_pieces(jsonb) to authenticated;
grant execute on function public.console_piece(uuid) to authenticated;
grant execute on function public.console_ateliers_pieces() to authenticated;
grant execute on function public.console_creer_piece(uuid, jsonb) to authenticated;
grant execute on function public.console_modifier_piece(uuid, jsonb, timestamptz) to authenticated;
grant execute on function public.console_publier_piece(uuid, timestamptz) to authenticated;
grant execute on function public.console_relire_piece(uuid, text, text, timestamptz) to authenticated;
grant execute on function public.console_retirer_piece(uuid, text, timestamptz) to authenticated;
grant execute on function public.console_ajouter_photo(uuid, jsonb, timestamptz) to authenticated;
grant execute on function public.console_retirer_photo(uuid, timestamptz) to authenticated;
grant execute on function public.console_ranger_photos(uuid, jsonb, timestamptz) to authenticated;
grant execute on function public.console_enregistrer_traduction(uuid, jsonb, timestamptz) to authenticated;
grant execute on function public.console_supprimer_traduction(uuid, text, timestamptz) to authenticated;
grant execute on function public.console_modifier_presentation(uuid, jsonb, timestamptz) to authenticated;
