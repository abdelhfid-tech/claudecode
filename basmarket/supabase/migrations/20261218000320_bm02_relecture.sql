-- BM-02 · Relecture (sécurité) : interrupteurs contrôlés côté serveur, plus
-- d'écriture directe dans profils et vendeurs, textes propres, inscription
-- refusée quand la connexion est éteinte, décision de l'équipe sur la version lue.
-- R12 : on ajoute, on ne supprime ni ne renomme rien. Les fonctions existantes
-- gardent leur signature (create or replace).

-- ---------------------------------------------------------------------------
-- 1. Plus d'écriture directe dans profils et vendeurs
-- ---------------------------------------------------------------------------
-- Avant : un vendeur pouvait créer ou modifier sa demande par une requête
-- directe sur la table, sans passer par l'interrupteur « devenir_vendeur »
-- ni par les contrôles (un nom d'atelier de 50 000 espaces était accepté,
-- la contrainte ne mesurant que le texte rogné). De même pour le nom affiché.
-- Après : seules les fonctions écrivent ; elles nettoient et vérifient.
revoke insert, update on public.vendeurs from anon, authenticated;
revoke update on public.profils from anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Textes propres
-- ---------------------------------------------------------------------------
-- Une ligne de texte saisie par une personne (nom affiché, nom d'atelier,
-- métier, souk) : les blancs (espaces, tabulations, retours à la ligne,
-- espaces insécables) deviennent un seul espace, le texte est rogné ;
-- les caractères de contrôle, les contrôles de sens d'écriture (qui
-- retournent l'affichage d'un nom) et les espaces invisibles sont refusés.
-- Les marques de sens LRM/RLM et les liants ZWJ/ZWNJ restent permis (texte
-- arabe, emojis). null reste null.
create or replace function public.texte_propre(p_texte text)
returns text
language plpgsql
immutable
as $$
declare
  v text;
begin
  if p_texte is null then return null; end if;
  -- Garde avant les expressions régulières : aucun champ ne dépasse 500 caractères.
  if char_length(p_texte) > 2000 then raise exception 'texte_trop_long'; end if;
  v := btrim(regexp_replace(p_texte, '[[:space:]\u00a0\u1680\u2000-\u200a\u202f\u205f\u3000]+', ' ', 'g'));
  if v ~ '[\u0001-\u001f\u007f-\u009f\u200b\u2028\u2029\u202a-\u202e\u2066-\u2069\ufeff]' then
    raise exception 'texte_invalide';
  end if;
  return v;
end $$;

-- ---------------------------------------------------------------------------
-- 3. Mon profil
-- ---------------------------------------------------------------------------
-- security definer : la table n'a plus de droit update. La fonction n'écrit
-- que la ligne de la personne connectée, et seulement le nom et la langue.
-- Pas d'interrupteur : modifier son propre profil suit un compte existant.
create or replace function public.modifier_mon_profil(p_nom_affiche text default null, p_langue text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_nom text := public.texte_propre(p_nom_affiche);
begin
  if auth.uid() is null then raise exception 'connexion_requise'; end if;
  if v_nom is not null and char_length(v_nom) > 60 then raise exception 'nom_affiche_invalide'; end if;
  if p_langue is not null and p_langue not in ('fr', 'ar', 'en', 'es', 'zgh') then raise exception 'langue_invalide'; end if;
  update public.profils
     set nom_affiche = coalesce(v_nom, nom_affiche),
         langue = coalesce(p_langue, langue)
   where id = auth.uid();
  return public.mon_compte();
end $$;

-- ---------------------------------------------------------------------------
-- 4. Devenir vendeur : interrupteur côté serveur, une seule demande, textes propres
-- ---------------------------------------------------------------------------

-- La demande, textes nettoyés (nom d'atelier, métier, souk). Un objet attendu.
create or replace function public.demande_vendeur_propre(p_demande jsonb)
returns jsonb
language plpgsql
immutable
as $$
begin
  if p_demande is null or jsonb_typeof(p_demande) <> 'object' then
    raise exception 'type_vendeur_invalide';
  end if;
  return p_demande || jsonb_build_object(
    'nom_atelier', coalesce(public.texte_propre(p_demande ->> 'nom_atelier'), ''),
    'metier', coalesce(public.texte_propre(p_demande ->> 'metier'), ''),
    'souk', coalesce(public.texte_propre(p_demande ->> 'souk'), '')
  );
end $$;

-- Parcours « Devenir vendeur » : crée l'atelier, statut « en attente ».
-- Ouvre la fonctionnalité : exige l'interrupteur « devenir_vendeur » (R10).
-- Deux demandes simultanées (double clic, deux onglets) : la seconde reçoit
-- demande_deja_faite, jamais une erreur technique de clé unique.
create or replace function public.demander_a_devenir_vendeur(p_demande jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_vendeur public.vendeurs;
  v_demande jsonb;
begin
  perform public.exiger_interrupteur('devenir_vendeur');
  if auth.uid() is null then raise exception 'connexion_requise'; end if;
  if exists (select 1 from public.vendeurs where profil_id = auth.uid()) then
    raise exception 'demande_deja_faite';
  end if;
  v_demande := public.demande_vendeur_propre(p_demande);
  perform public.verifier_demande_vendeur(v_demande);
  insert into public.vendeurs (profil_id, type, nom_atelier, metier, souk, modes_vente)
  values (
    auth.uid(),
    v_demande ->> 'type',
    v_demande ->> 'nom_atelier',
    v_demande ->> 'metier',
    v_demande ->> 'souk',
    public.modes_vente_demande(v_demande)
  )
  on conflict (profil_id) do nothing
  returning * into v_vendeur;
  if v_vendeur.id is null then raise exception 'demande_deja_faite'; end if;
  return to_jsonb(v_vendeur);
end $$;

-- Modifier sa demande tant qu'elle est en attente. Suivi d'un objet existant :
-- selon la convention (AGENTS.md), pas d'interrupteur ; un atelier déjà
-- demandé reste modifiable si « devenir_vendeur » est éteint ensuite.
create or replace function public.modifier_ma_demande_vendeur(p_demande jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_vendeur public.vendeurs;
  v_demande jsonb;
begin
  if auth.uid() is null then raise exception 'connexion_requise'; end if;
  select * into v_vendeur from public.vendeurs where profil_id = auth.uid() for update;
  if v_vendeur.id is null then raise exception 'vendeur_inconnu'; end if;
  if v_vendeur.statut <> 'en_attente' then raise exception 'demande_non_modifiable'; end if;
  v_demande := public.demande_vendeur_propre(p_demande);
  perform public.verifier_demande_vendeur(v_demande);
  update public.vendeurs
     set type = v_demande ->> 'type',
         nom_atelier = v_demande ->> 'nom_atelier',
         metier = v_demande ->> 'metier',
         souk = v_demande ->> 'souk',
         modes_vente = public.modes_vente_demande(v_demande)
   where id = v_vendeur.id
  returning * into v_vendeur;
  return to_jsonb(v_vendeur);
end $$;

-- ---------------------------------------------------------------------------
-- 5. Décision de l'équipe sur la version lue
-- ---------------------------------------------------------------------------
-- Le vendeur peut modifier sa demande pendant qu'un membre de l'équipe la
-- lit : sans contrôle, l'équipe vérifierait un atelier qu'elle n'a pas vu.
-- La console envoie la date de modification qu'elle a affichée ; si la ligne
-- a changé depuis (modification du vendeur ou décision d'un autre membre),
-- rien n'est fait et la console recharge la fiche (demande_modifiee).
-- La version à trois paramètres reste pour la compatibilité (R12).
create or replace function public.definir_statut_vendeur(
  p_vendeur_id uuid,
  p_statut text,
  p_motif text,
  p_modifie_le timestamptz
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v public.vendeurs;
begin
  if not public.est_equipe() then raise exception 'acces_refuse' using errcode = '42501'; end if;
  if p_modifie_le is null then raise exception 'modification_invalide'; end if;
  select * into v from public.vendeurs where id = p_vendeur_id for update;
  if v.id is null then raise exception 'vendeur_inconnu'; end if;
  if v.modifie_le is distinct from p_modifie_le then raise exception 'demande_modifiee'; end if;
  return public.definir_statut_vendeur(p_vendeur_id, p_statut, p_motif);
end $$;

-- ---------------------------------------------------------------------------
-- 6. Rôles : paramètres absents ou inconnus refusés clairement
-- ---------------------------------------------------------------------------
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
  if p_profil_id is null then raise exception 'profil_inconnu'; end if;
  if p_profil_id = auth.uid() then raise exception 'role_sur_soi_interdit'; end if;
  if p_role is null or p_role not in ('acheteur', 'vendeur', 'administrateur', 'moderateur', 'coursier') then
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
  if p_profil_id is null then raise exception 'profil_inconnu'; end if;
  if p_profil_id = auth.uid() then raise exception 'role_sur_soi_interdit'; end if;
  if p_role is null or p_role not in ('acheteur', 'vendeur', 'administrateur', 'moderateur', 'coursier') then
    raise exception 'role_invalide';
  end if;
  if p_role = 'acheteur' then raise exception 'role_acheteur_permanent'; end if;
  if p_role = 'vendeur' then raise exception 'role_gere_par_statut'; end if;
  update public.profils
     set roles = array_remove(roles, p_role)
   where id = p_profil_id
  returning * into p;
  if p.id is null then raise exception 'profil_inconnu'; end if;
  return jsonb_build_object('id', p.id, 'roles', to_jsonb(p.roles));
end $$;

-- ---------------------------------------------------------------------------
-- 7. Téléphone : chiffres arabes acceptés, préfixe « 00 » retiré, vide = null
-- ---------------------------------------------------------------------------
-- Supabase Auth stocke déjà des chiffres seuls ; la fonction reste tolérante
-- pour toute autre source (import, console). Ne lève jamais d'erreur : elle
-- sert dans les déclencheurs de auth.users, qui ne doivent pas bloquer un compte.
create or replace function public.normaliser_telephone(p_telephone text)
returns text
language sql
immutable
as $$
  select case when x.d = '' then null else '+' || x.d end
    from (
      select regexp_replace(
               regexp_replace(
                 translate(coalesce(p_telephone, ''), '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', '01234567890123456789'),
                 '[^0-9]', '', 'g'),
               '^00', '') as d
    ) x
$$;

-- ---------------------------------------------------------------------------
-- 8. Inscription : la connexion éteinte l'est aussi côté Supabase Auth
-- ---------------------------------------------------------------------------
-- Crochet « Before User Created » de Supabase Auth (à brancher dans le
-- tableau de bord ou supabase/config.toml : voir README, « Lancer contre
-- Supabase »). Appelé avant toute création de compte, donc avant l'envoi du
-- premier SMS ou courriel à un numéro inconnu :
--   - « connexion » éteinte : aucun compte ne se crée (les comptes existants,
--     ceux de l'équipe, peuvent toujours se connecter) ;
--   - par courriel : « connexion_courriel » doit être allumé aussi ;
--   - tout autre moyen (fournisseur externe, compte anonyme) est refusé.
-- Réponse attendue par Supabase Auth : {} pour accepter,
-- {"error": {"http_code": …, "message": …}} pour refuser. Le message est un
-- code d'erreur que l'application traduit (erreurs.<code>).
-- La doublure (mode démo, tests) appelle la même fonction.
create or replace function public.avant_creation_compte(event jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_tel text := nullif(btrim(coalesce(event #>> '{user,phone}', '')), '');
  v_mail text := nullif(btrim(coalesce(event #>> '{user,email}', '')), '');
  v_fournisseur text := coalesce(event #>> '{user,app_metadata,provider}', case when v_tel is not null then 'phone' else 'email' end);
begin
  if not public.interrupteur_allume('connexion') then
    return jsonb_build_object('error', jsonb_build_object('http_code', 403, 'message', 'fonction_eteinte'));
  end if;
  if v_fournisseur = 'phone' and v_tel is not null then
    return '{}'::jsonb;
  end if;
  if v_fournisseur = 'email' and v_mail is not null then
    if not public.interrupteur_allume('connexion_courriel') then
      return jsonb_build_object('error', jsonb_build_object('http_code', 403, 'message', 'fonction_eteinte'));
    end if;
    return '{}'::jsonb;
  end if;
  return jsonb_build_object('error', jsonb_build_object('http_code', 403, 'message', 'acces_refuse'));
end $$;

revoke execute on function public.avant_creation_compte(jsonb) from public, anon, authenticated;
do $$
begin
  -- Le rôle de Supabase Auth n'existe pas dans la doublure (PGlite).
  if exists (select 1 from pg_roles where rolname = 'supabase_auth_admin') then
    grant usage on schema public to supabase_auth_admin;
    grant execute on function public.avant_creation_compte(jsonb) to supabase_auth_admin;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 9. Fonctions de l'équipe et fonctions internes : pas d'appel sans connexion
-- ---------------------------------------------------------------------------
revoke execute on function public.definir_statut_vendeur(uuid, text, text) from public, anon;
revoke execute on function public.definir_statut_vendeur(uuid, text, text, timestamptz) from public, anon;
revoke execute on function public.attribuer_role(uuid, text) from public, anon;
revoke execute on function public.retirer_role(uuid, text) from public, anon;
grant execute on function public.definir_statut_vendeur(uuid, text, text) to authenticated;
grant execute on function public.definir_statut_vendeur(uuid, text, text, timestamptz) to authenticated;
grant execute on function public.attribuer_role(uuid, text) to authenticated;
grant execute on function public.retirer_role(uuid, text) to authenticated;
-- Aides internes (aucun intérêt pour l'application).
revoke execute on function public.demande_vendeur_propre(jsonb) from public, anon, authenticated;
