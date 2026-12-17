-- BM-02 · Comptes et rôles
-- Tables profils et vendeurs, rôles, demande pour devenir vendeur.
-- Règles d'accès (R8) : chacun ne lit et ne modifie que son profil ; un vendeur
-- ne voit que son atelier ; l'équipe (administrateur, modérateur) voit tout.
-- Le téléphone d'un vendeur n'est jamais lisible par un acheteur : la vitrine
-- passe par vendeur_public / lister_vendeurs_publics (champs publics seulement).
-- Un utilisateur ne s'attribue jamais un rôle lui-même.
-- R12 : on ajoute, on ne supprime ni ne renomme rien.

-- ---------------------------------------------------------------------------
-- Outils
-- ---------------------------------------------------------------------------

-- Numéro au format international « +<chiffres> ». Supabase Auth (GoTrue)
-- stocke auth.users.phone sans « + » ; la doublure fait de même.
create or replace function public.normaliser_telephone(p_telephone text)
returns text
language sql
immutable
as $$
  select case
    when p_telephone is null or btrim(p_telephone) = '' then null
    else '+' || regexp_replace(p_telephone, '[^0-9]', '', 'g')
  end
$$;

-- ---------------------------------------------------------------------------
-- profils : une personne (acheteur, vendeur ou membre de l'équipe)
-- ---------------------------------------------------------------------------
create table public.profils (
  id uuid primary key references auth.users (id) on delete cascade,
  nom_affiche text not null default '' check (char_length(nom_affiche) <= 60),
  telephone text,
  email text,
  langue text not null default 'fr' check (langue in ('fr', 'ar', 'en', 'es', 'zgh')),
  roles text[] not null default array['acheteur']::text[]
    check (
      cardinality(roles) > 0
      and roles <@ array['acheteur', 'vendeur', 'administrateur', 'moderateur', 'coursier']::text[]
    ),
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);

alter table public.profils enable row level security;

-- Droits par colonne : un utilisateur ne peut modifier que son nom affiché
-- et sa langue. Les rôles, le téléphone et le courriel ne s'écrivent jamais
-- directement (seulement par les fonctions de l'équipe ou le déclencheur).
revoke all on public.profils from anon, authenticated;
grant select on public.profils to authenticated;
grant update (nom_affiche, langue) on public.profils to authenticated;

create policy profils_soi_lecture on public.profils
  for select to authenticated using (id = auth.uid());

create policy profils_equipe_lecture on public.profils
  for select to authenticated using (public.est_equipe());

create policy profils_soi_modification on public.profils
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Rôle d'après profils.roles de l'utilisateur courant. Remplace la version
-- du socle (même signature). security definer : évite la récursion avec
-- les règles d'accès de profils, qui appellent elles-mêmes est_equipe().
create or replace function public.a_le_role(p_role text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select p_role = any (p.roles) from public.profils p where p.id = auth.uid()),
    false
  )
$$;

-- Garde-fou : même avec un droit mal réglé, un utilisateur connecté ne peut
-- jamais changer des rôles par une requête directe. Seules les fonctions
-- security definer (propriétaire de la base) et le seed le peuvent.
create or replace function public.profils_avant_modification()
returns trigger
language plpgsql
as $$
begin
  if new.roles is distinct from old.roles and current_user in ('anon', 'authenticated') then
    raise exception 'acces_refuse' using errcode = '42501';
  end if;
  if new.id is distinct from old.id then
    raise exception 'acces_refuse' using errcode = '42501';
  end if;
  new.modifie_le := now();
  return new;
end $$;

create trigger profils_avant_modification
  before update on public.profils
  for each row execute function public.profils_avant_modification();

-- Création automatique du profil à l'inscription (Supabase Auth).
create or replace function public.creer_profil_apres_inscription()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_langue text := coalesce(new.raw_user_meta_data ->> 'langue', 'fr');
begin
  if v_langue not in ('fr', 'ar', 'en', 'es', 'zgh') then v_langue := 'fr'; end if;
  insert into public.profils (id, telephone, email, nom_affiche, langue)
  values (
    new.id,
    public.normaliser_telephone(new.phone),
    nullif(lower(new.email), ''),
    left(coalesce(new.raw_user_meta_data ->> 'nom_affiche', ''), 60),
    v_langue
  )
  on conflict (id) do nothing;
  return new;
end $$;

create trigger creer_profil_apres_inscription
  after insert on auth.users
  for each row execute function public.creer_profil_apres_inscription();

-- Le téléphone et le courriel du profil suivent ceux du compte.
create or replace function public.suivre_coordonnees_compte()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.profils
     set telephone = public.normaliser_telephone(new.phone),
         email = nullif(lower(new.email), '')
   where id = new.id;
  return new;
end $$;

create trigger suivre_coordonnees_compte
  after update of phone, email on auth.users
  for each row execute function public.suivre_coordonnees_compte();

-- Comptes créés avant cette migration.
insert into public.profils (id, telephone, email)
select u.id, public.normaliser_telephone(u.phone), nullif(lower(u.email), '')
  from auth.users u
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- vendeurs : un atelier ou une boutique
-- ---------------------------------------------------------------------------
create table public.vendeurs (
  id uuid primary key default gen_random_uuid(),
  profil_id uuid not null unique references public.profils (id) on delete cascade,
  type text not null check (type in ('artisan', 'commercant', 'particulier')),
  nom_atelier text not null check (char_length(btrim(nom_atelier)) between 2 and 60),
  metier text not null default '' check (char_length(metier) <= 60),
  souk text not null default '' check (char_length(souk) <= 60),
  statut text not null default 'en_attente' check (statut in ('en_attente', 'verifie', 'suspendu')),
  motif_statut text,
  modes_vente text[] not null default array['en_stock']::text[]
    check (cardinality(modes_vente) > 0 and modes_vente <@ array['en_stock', 'sur_commande']::text[]),
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  statut_modifie_le timestamptz not null default now(),
  verifie_le timestamptz,
  -- Un artisan ou un commerçant a un métier et un souk.
  constraint vendeurs_metier_souk check (
    type = 'particulier' or (char_length(btrim(metier)) > 0 and char_length(btrim(souk)) > 0)
  ),
  -- Un particulier vend de l'occasion déjà en sa possession : pas de fabrication sur commande (R6).
  constraint vendeurs_particulier_en_stock check (
    type <> 'particulier' or modes_vente = array['en_stock']::text[]
  )
);

alter table public.vendeurs enable row level security;

-- Un vendeur peut créer sa demande et la modifier tant qu'elle est en attente.
-- Le statut ne s'écrit jamais directement : seulement par definir_statut_vendeur.
revoke all on public.vendeurs from anon, authenticated;
grant select on public.vendeurs to authenticated;
grant insert (profil_id, type, nom_atelier, metier, souk, modes_vente) on public.vendeurs to authenticated;
grant update (type, nom_atelier, metier, souk, modes_vente) on public.vendeurs to authenticated;

create policy vendeurs_soi_lecture on public.vendeurs
  for select to authenticated using (profil_id = auth.uid());

create policy vendeurs_equipe_lecture on public.vendeurs
  for select to authenticated using (public.est_equipe());

create policy vendeurs_soi_creation on public.vendeurs
  for insert to authenticated
  with check (profil_id = auth.uid() and statut = 'en_attente' and motif_statut is null);

create policy vendeurs_soi_modification on public.vendeurs
  for update to authenticated
  using (profil_id = auth.uid() and statut = 'en_attente')
  with check (profil_id = auth.uid() and statut = 'en_attente');

create or replace function public.vendeurs_avant_modification()
returns trigger
language plpgsql
as $$
begin
  if current_user in ('anon', 'authenticated') and (
       new.statut is distinct from old.statut
    or new.profil_id is distinct from old.profil_id
    or new.motif_statut is distinct from old.motif_statut
    or new.verifie_le is distinct from old.verifie_le
  ) then
    raise exception 'acces_refuse' using errcode = '42501';
  end if;
  new.modifie_le := now();
  return new;
end $$;

create trigger vendeurs_avant_modification
  before update on public.vendeurs
  for each row execute function public.vendeurs_avant_modification();

-- ---------------------------------------------------------------------------
-- Fonctions : mon compte
-- ---------------------------------------------------------------------------

-- Le compte de l'utilisateur courant : profil (avec son propre téléphone),
-- atelier éventuel, appartenance à l'équipe. null si personne n'est connecté.
create or replace function public.mon_compte()
returns jsonb
language plpgsql
stable
as $$
declare
  r jsonb;
begin
  if auth.uid() is null then return null; end if;
  select jsonb_build_object(
    'profil', jsonb_build_object(
      'id', p.id, 'nom_affiche', p.nom_affiche, 'telephone', p.telephone,
      'email', p.email, 'langue', p.langue, 'roles', to_jsonb(p.roles), 'cree_le', p.cree_le
    ),
    'vendeur', (select to_jsonb(v) from public.vendeurs v where v.profil_id = p.id),
    'est_equipe', public.est_equipe()
  ) into r
  from public.profils p where p.id = auth.uid();
  return r;
end $$;

create or replace function public.modifier_mon_profil(p_nom_affiche text default null, p_langue text default null)
returns jsonb
language plpgsql
as $$
declare
  v_nom text := btrim(coalesce(p_nom_affiche, ''));
begin
  if auth.uid() is null then raise exception 'connexion_requise'; end if;
  if p_nom_affiche is not null and char_length(v_nom) > 60 then raise exception 'nom_affiche_invalide'; end if;
  if p_langue is not null and p_langue not in ('fr', 'ar', 'en', 'es', 'zgh') then raise exception 'langue_invalide'; end if;
  update public.profils
     set nom_affiche = case when p_nom_affiche is null then nom_affiche else v_nom end,
         langue = coalesce(p_langue, langue)
   where id = auth.uid();
  return public.mon_compte();
end $$;

-- ---------------------------------------------------------------------------
-- Fonctions : devenir vendeur
-- ---------------------------------------------------------------------------

-- Modes de vente d'une demande, normalisés (sans doublon, triés). Absent ou
-- null : « en stock ». Présent mais pas un tableau : erreur métier (et non
-- l'erreur technique de jsonb_array_elements_text sur un scalaire).
create or replace function public.modes_vente_demande(p_demande jsonb)
returns text[]
language plpgsql
immutable
as $$
declare
  v_modes text[];
begin
  if p_demande -> 'modes_vente' is null or jsonb_typeof(p_demande -> 'modes_vente') = 'null' then
    return array['en_stock'];
  end if;
  if jsonb_typeof(p_demande -> 'modes_vente') <> 'array' then
    raise exception 'mode_vente_invalide';
  end if;
  if exists (select 1 from jsonb_array_elements(p_demande -> 'modes_vente') e where jsonb_typeof(e) <> 'string') then
    raise exception 'mode_vente_invalide';
  end if;
  select coalesce(array_agg(distinct x order by x), '{}') into v_modes
    from jsonb_array_elements_text(p_demande -> 'modes_vente') x;
  return v_modes;
end $$;

-- Contrôle commun d'une demande (création ou modification). Lève une erreur métier.
create or replace function public.verifier_demande_vendeur(p_demande jsonb)
returns void
language plpgsql
immutable
as $$
declare
  v_type text := p_demande ->> 'type';
  v_nom text := btrim(coalesce(p_demande ->> 'nom_atelier', ''));
  v_metier text := btrim(coalesce(p_demande ->> 'metier', ''));
  v_souk text := btrim(coalesce(p_demande ->> 'souk', ''));
  v_modes text[];
begin
  if v_type is null or v_type not in ('artisan', 'commercant', 'particulier') then
    raise exception 'type_vendeur_invalide';
  end if;
  if char_length(v_nom) < 2 or char_length(v_nom) > 60 then raise exception 'nom_atelier_invalide'; end if;
  if char_length(v_metier) > 60 or char_length(v_souk) > 60 then raise exception 'texte_trop_long'; end if;
  if v_type <> 'particulier' and v_metier = '' then raise exception 'metier_requis'; end if;
  if v_type <> 'particulier' and v_souk = '' then raise exception 'souk_requis'; end if;
  v_modes := public.modes_vente_demande(p_demande);
  if cardinality(v_modes) = 0 or not v_modes <@ array['en_stock', 'sur_commande']::text[] then
    raise exception 'mode_vente_invalide';
  end if;
  if v_type = 'particulier' and v_modes <> array['en_stock']::text[] then
    raise exception 'mode_vente_interdit_particulier';
  end if;
end $$;

-- Parcours « Devenir vendeur » : crée l'atelier, statut « en attente ».
create or replace function public.demander_a_devenir_vendeur(p_demande jsonb)
returns jsonb
language plpgsql
as $$
declare
  v_vendeur public.vendeurs;
  v_modes text[];
begin
  if auth.uid() is null then raise exception 'connexion_requise'; end if;
  if exists (select 1 from public.vendeurs where profil_id = auth.uid()) then
    raise exception 'demande_deja_faite';
  end if;
  perform public.verifier_demande_vendeur(p_demande);
  v_modes := public.modes_vente_demande(p_demande);
  insert into public.vendeurs (profil_id, type, nom_atelier, metier, souk, modes_vente)
  values (
    auth.uid(),
    p_demande ->> 'type',
    btrim(p_demande ->> 'nom_atelier'),
    btrim(coalesce(p_demande ->> 'metier', '')),
    btrim(coalesce(p_demande ->> 'souk', '')),
    v_modes
  )
  returning * into v_vendeur;
  return to_jsonb(v_vendeur);
end $$;

-- Modifier sa demande tant qu'elle est en attente. Une fois vérifié,
-- un changement passe par l'équipe (évite qu'un atelier vérifié change d'identité).
create or replace function public.modifier_ma_demande_vendeur(p_demande jsonb)
returns jsonb
language plpgsql
as $$
declare
  v_vendeur public.vendeurs;
  v_modes text[];
begin
  if auth.uid() is null then raise exception 'connexion_requise'; end if;
  select * into v_vendeur from public.vendeurs where profil_id = auth.uid();
  if v_vendeur.id is null then raise exception 'vendeur_inconnu'; end if;
  if v_vendeur.statut <> 'en_attente' then raise exception 'demande_non_modifiable'; end if;
  perform public.verifier_demande_vendeur(p_demande);
  v_modes := public.modes_vente_demande(p_demande);
  update public.vendeurs
     set type = p_demande ->> 'type',
         nom_atelier = btrim(p_demande ->> 'nom_atelier'),
         metier = btrim(coalesce(p_demande ->> 'metier', '')),
         souk = btrim(coalesce(p_demande ->> 'souk', '')),
         modes_vente = v_modes
   where id = v_vendeur.id
  returning * into v_vendeur;
  return to_jsonb(v_vendeur);
end $$;

-- ---------------------------------------------------------------------------
-- Fonctions : publier (règle 5 de l'étape)
-- ---------------------------------------------------------------------------

-- Vrai seulement pour un atelier vérifié dont le profil porte le rôle vendeur
-- (le statut est la source de vérité ; le rôle est vérifié en plus, par
-- prudence). Un vendeur « en attente » ou « suspendu » ne peut rien publier.
-- Ne révèle rien de plus que la vitrine.
create or replace function public.vendeur_peut_publier(p_vendeur_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.vendeurs v join public.profils p on p.id = v.profil_id
     where v.id = p_vendeur_id and v.statut = 'verifie' and 'vendeur' = any (p.roles)
  )
$$;

-- À appeler au début de toute fonction qui publie pour un vendeur (BM-04 et suivantes).
-- Réservé au vendeur lui-même et à l'équipe.
create or replace function public.exiger_vendeur_actif(p_vendeur_id uuid)
returns void
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v public.vendeurs;
begin
  if auth.uid() is null then raise exception 'acces_refuse' using errcode = '42501'; end if;
  select * into v from public.vendeurs where id = p_vendeur_id;
  -- Hors équipe, un atelier inconnu et l'atelier d'un autre donnent la même
  -- réponse : on ne révèle pas qu'un identifiant existe.
  if not public.est_equipe() and (v.id is null or v.profil_id <> auth.uid()) then
    raise exception 'acces_refuse' using errcode = '42501';
  end if;
  if v.id is null then raise exception 'vendeur_inconnu'; end if;
  if v.statut = 'en_attente' then raise exception 'vendeur_en_attente'; end if;
  if v.statut = 'suspendu' then raise exception 'vendeur_suspendu'; end if;
  if not exists (select 1 from public.profils p where p.id = v.profil_id and 'vendeur' = any (p.roles)) then
    raise exception 'vendeur_en_attente';
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Fonctions : vitrine publique (jamais de téléphone)
-- ---------------------------------------------------------------------------

-- Champs publics d'un atelier vérifié. null si l'atelier n'est pas vérifié.
-- security definer : les acheteurs n'ont aucun accès à la table vendeurs ;
-- la liste des champs exposés est fixée ici (ni téléphone, ni profil, ni motif).
create or replace function public.vendeur_public(p_vendeur_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'id', v.id, 'type', v.type, 'nom_atelier', v.nom_atelier, 'metier', v.metier,
    'souk', v.souk, 'modes_vente', to_jsonb(v.modes_vente), 'verifie', true, 'depuis', v.verifie_le
  )
  from public.vendeurs v
  where v.id = p_vendeur_id and v.statut = 'verifie'
$$;

create or replace function public.lister_vendeurs_publics(p_souk text default null)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(jsonb_agg(public.vendeur_public(v.id) order by v.nom_atelier), '[]'::jsonb)
  from public.vendeurs v
  where v.statut = 'verifie' and (p_souk is null or v.souk = p_souk)
$$;

-- ---------------------------------------------------------------------------
-- Fonctions de l'équipe (la console arrive avec BM-03, qui pourra les
-- enrichir par « create or replace » en gardant leur signature)
-- ---------------------------------------------------------------------------

-- Passe un atelier en « vérifié » ou « suspendu » (ou le remet en attente).
-- Le statut est la seule source du rôle vendeur : « vérifié » ou « suspendu »
-- (vendeur qui a été vérifié) le donne, « en attente » le retire.
-- Personne, même dans l'équipe, ne change le statut de son propre atelier
-- (séparation des tâches : sinon un modérateur se donnerait le rôle vendeur).
create or replace function public.definir_statut_vendeur(p_vendeur_id uuid, p_statut text, p_motif text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v public.vendeurs;
  v_motif text := nullif(btrim(coalesce(p_motif, '')), '');
begin
  if not public.est_equipe() then raise exception 'acces_refuse' using errcode = '42501'; end if;
  if p_statut not in ('en_attente', 'verifie', 'suspendu') then raise exception 'statut_invalide'; end if;
  if p_statut = 'suspendu' and v_motif is null then raise exception 'motif_requis'; end if;
  select * into v from public.vendeurs where id = p_vendeur_id for update;
  if v.id is null then raise exception 'vendeur_inconnu'; end if;
  if v.profil_id = auth.uid() then raise exception 'statut_sur_soi_interdit'; end if;
  -- Remis « en attente », l'atelier redevient une demande : verifie_le repart
  -- de zéro (la vitrine affichera la date de la nouvelle vérification).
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
  return to_jsonb(v);
end $$;

-- Attribuer ou retirer un rôle : administrateur seulement, jamais sur soi-même.
create or replace function public.attribuer_role(p_profil_id uuid, p_role text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  p public.profils;
begin
  if not public.a_le_role('administrateur') then raise exception 'acces_refuse' using errcode = '42501'; end if;
  if p_profil_id = auth.uid() then raise exception 'role_sur_soi_interdit'; end if;
  if p_role not in ('acheteur', 'vendeur', 'administrateur', 'moderateur', 'coursier') then
    raise exception 'role_invalide';
  end if;
  -- Le rôle vendeur suit le statut de l'atelier : seulement par definir_statut_vendeur.
  if p_role = 'vendeur' then raise exception 'role_gere_par_statut'; end if;
  update public.profils
     set roles = array(select distinct r from unnest(roles || array[p_role]) r order by r)
   where id = p_profil_id
  returning * into p;
  if p.id is null then raise exception 'profil_inconnu'; end if;
  return jsonb_build_object('id', p.id, 'roles', to_jsonb(p.roles));
end $$;

create or replace function public.retirer_role(p_profil_id uuid, p_role text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  p public.profils;
begin
  if not public.a_le_role('administrateur') then raise exception 'acces_refuse' using errcode = '42501'; end if;
  if p_profil_id = auth.uid() then raise exception 'role_sur_soi_interdit'; end if;
  if p_role = 'acheteur' then raise exception 'role_acheteur_permanent'; end if;
  if p_role = 'vendeur' then raise exception 'role_gere_par_statut'; end if;
  update public.profils
     set roles = array_remove(roles, p_role)
   where id = p_profil_id
  returning * into p;
  if p.id is null then raise exception 'profil_inconnu'; end if;
  return jsonb_build_object('id', p.id, 'roles', to_jsonb(p.roles));
end $$;

-- Les fonctions internes ne sont pas appelables depuis l'application.
revoke execute on function public.profils_avant_modification() from anon, authenticated, public;
revoke execute on function public.vendeurs_avant_modification() from anon, authenticated, public;
revoke execute on function public.creer_profil_apres_inscription() from anon, authenticated, public;
revoke execute on function public.suivre_coordonnees_compte() from anon, authenticated, public;

-- ---------------------------------------------------------------------------
-- Interrupteurs de la brique : éteints (R10), allumés en préproduction par seed.sql.
-- ---------------------------------------------------------------------------
insert into public.interrupteurs (nom, commentaire) values
  ('connexion', 'BM-02 · Connexion par téléphone et en-tête de compte'),
  ('connexion_courriel', 'BM-02 · Connexion par courriel en secours'),
  ('devenir_vendeur', 'BM-02 · Parcours « Devenir vendeur » dans l''onglet Vendre')
on conflict (nom) do nothing;
