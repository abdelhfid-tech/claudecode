-- BM-03 · Relecture (sécurité et hygiène) de la console.
-- R12 : on ajoute, on ne supprime ni ne renomme rien. Les fonctions gardent
-- leur signature (create or replace) ; les politiques d'écriture devenues
-- sans effet restent en place, comme dans 20261218000310 (BM-01).
--
-- Ce que la relecture a trouvé, et ce qui change :
--  1. journal : journaliser acceptait « vendeur.en.attente », qui s'affichait
--     comme « a remis en attente l'atelier » ; les détails n'avaient pas de
--     taille maximale ; anon et authenticated pouvaient remettre à zéro la
--     séquence des identifiants. → Actions réservées aux « . » et « _ » près,
--     détails limités, séquence fermée.
--  2. réglages : un visiteur lisait modifie_par (l'identifiant d'un compte
--     de l'équipe). → Lecture publique par colonnes, sans modifie_par ni
--     modifie_le ; écriture par modifier_reglage seulement.
--  3. catégories : une écriture directe de l'administrateur contournait le
--     contrôle des doublons ; un nom sans lettre latine se créait plusieurs
--     fois, et un nom arabe ou anglais n'était jamais comparé ; des décimaux (800.0) et une valeur non textuelle
--     ({"ar": 12}) donnaient une erreur technique ou un nom effacé en silence ;
--     deux créations simultanées du même nom échouaient en erreur technique.
--     → Écriture par les fonctions seulement (security definer), noms
--     nettoyés par texte_propre, un nom unique par langue (index uniques sur
--     une clé normalisée), création et modification sérialisées.
--  4. signalements : la limite par jour se contournait par des envois
--     simultanés ; un modérateur pouvait écrire en direct « cible retirée »
--     sans rien retirer, et décider de son propre signalement. → Verrou par
--     auteur avant le comptage, plus d'écriture directe des décisions,
--     l'auteur d'un signalement ne le décide pas.
--  5. textes saisis (précisions d'un signalement, note de décision, motifs de
--     retrait et de suspension, noms de catégorie) : seulement rognés ; ils
--     acceptaient les caractères de contrôle, les forçages de sens (U+202E) et
--     l'espace sans chasse. → texte_propre (BM-02, 20261218000320) partout ;
--     les précisions d'un signalement gardent leurs retours à la ligne. Un
--     motif montré au vendeur fait au moins 5 caractères.
--  6. droits : les fonctions de l'équipe n'étaient plus appelables sans
--     connexion pour BM-01 et BM-02 (000310, 000320), mais encore pour BM-03 ;
--     des aides techniques étaient exposées. → Même règle ici.
--  7. console : la recherche d'une personne (essai d'un interrupteur) montrait
--     le numéro complet de chacun → les 4 derniers chiffres seulement (R8) ;
--     le journal donne les noms d'une catégorie dans les 5 langues.

-- ---------------------------------------------------------------------------
-- 1. Journal
-- ---------------------------------------------------------------------------

-- Actions réservées : la liste exacte des actions qu'écrit la console, et
-- toute action qui s'écrit pareil une fois les « . » changés en « _ » :
-- « vendeur.en.attente » ou « vendeur_en.attente » se lisaient comme
-- « vendeur.en_attente » (« a remis en attente l'atelier »). Les autres
-- actions d'un même objet (« vendeur.appele ») restent permises aux briques
-- suivantes ; la console n'affiche en clair que les actions qu'elle connaît.
-- BM-30 remplace cette fonction (même signature) pour y ajouter
-- actions_journal_reservees : elle garde cette comparaison.
create or replace function public.action_journal_reservee(p_action text)
returns boolean
language sql
immutable
as $$
  select translate(coalesce(p_action, ''), '.', '_') = any (array[
           'vendeur_verifie', 'vendeur_suspendu', 'vendeur_en_attente',
           'categorie_creee', 'categorie_modifiee',
           'signalement_retenu', 'signalement_rejete',
           'interrupteur_allume', 'interrupteur_eteint', 'interrupteur_cree', 'interrupteur_commentaire_modifie',
           'interrupteur_profil_ajoute', 'interrupteur_profil_retire',
           'reglage_modifie'
         ])
$$;

-- Une ligne du journal ne peut plus être corrigée ni effacée : sa taille est
-- bornée sur tous les chemins (16 Ko de détails), et à 8 Ko pour journaliser.
alter table public.journal
  add constraint journal_details_taille check (octet_length(details::text) <= 16384);

-- journaliser (pour les briques suivantes) : mêmes règles qu'avant, plus :
--  - actions réservées, aux « . » et « _ » près (ci-dessus) ;
--  - détails de 8 Ko au plus (texte_trop_long) ;
--  - identifiant de cible fait de lettres, chiffres et « _ . : - » ;
--  - libellé de cible nettoyé (texte_propre : ni contrôle ni forçage de sens).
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
     or (p_cible_id is not null and p_cible_id !~ '^[A-Za-z0-9_.:-]+$')
     or (p_details is not null and jsonb_typeof(p_details) <> 'object') then
    raise exception 'action_journal_invalide';
  end if;
  if public.action_journal_reservee(p_action) then raise exception 'action_journal_reservee'; end if;
  if octet_length(coalesce(p_details, '{}'::jsonb)::text) > 8192 then raise exception 'texte_trop_long'; end if;
  return jsonb_build_object('id', public.journal_ecrire(
    p_action, p_cible_type, p_cible_id, coalesce(public.texte_propre(p_cible_libelle), ''), p_details));
end $$;

-- La séquence des identifiants : seule la base l'avance (journal_ecrire est
-- security definer). Sans cela, les droits par défaut de Supabase laissent
-- anon remettre le compteur à 1 (setval), et toute action journalisée échoue.
revoke all on sequence public.journal_id_seq from anon, authenticated;

-- Une ligne du journal telle que la console l'affiche : pour une catégorie,
-- ses noms actuels dans les 5 langues (la ligne garde le nom français du
-- moment de l'action).
create or replace function public.ligne_journal_console(j public.journal)
returns jsonb
language sql
stable
as $$
  select to_jsonb(j) || case
    when j.cible_type = 'categorie' then
      jsonb_build_object('cible_noms', (select c.noms from public.categories c where c.id::text = j.cible_id))
    else '{}'::jsonb
  end
$$;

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
  select coalesce(jsonb_agg(public.ligne_journal_console(j) order by j.cree_le desc, j.id desc), '[]'::jsonb) into v_lignes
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
    'journal', coalesce((select jsonb_agg(public.ligne_journal_console(j) order by j.cree_le desc, j.id desc)
                           from (select * from public.journal where auteur_id is not null
                                  order by cree_le desc, id desc limit 6) j), '[]'::jsonb),
    'administrateur', public.a_le_role('administrateur')
  );
end $$;

-- ---------------------------------------------------------------------------
-- 2. Réglages
-- ---------------------------------------------------------------------------
-- Lecture publique par colonnes : ni modifie_par (identifiant d'un compte de
-- l'équipe, R8) ni modifie_le. La console les lit par console_lister_reglages.
-- Plus d'écriture directe : modifier_reglage seulement (le déclencheur
-- contrôle et journalise toujours). Une brique qui ajoute une colonne
-- publique à reglages l'ajoute aussi à ce droit de lecture.
revoke all on public.reglages from anon, authenticated;
grant select (cle, valeur, type, minimum, maximum, unite, brique, en_service, description)
  on public.reglages to anon, authenticated;

create or replace function public.console_lister_reglages()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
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
security definer
set search_path = public
as $$
declare
  r public.reglages;
begin
  perform public.exiger_administrateur();
  if not exists (select 1 from public.reglages where cle = p_cle) then raise exception 'reglage_inconnu'; end if;
  if p_valeur is null then raise exception 'valeur_reglage_invalide'; end if;
  -- Seule la valeur change (le déclencheur refuse le reste aux rôles de
  -- l'application ; ici, c'est cette requête qui s'y limite).
  update public.reglages set valeur = p_valeur where cle = p_cle returning * into r;
  return to_jsonb(r) || jsonb_build_object('modifie_par_nom', (select nom_affiche from public.profils where id = r.modifie_par));
end $$;

-- ---------------------------------------------------------------------------
-- 3. Catégories
-- ---------------------------------------------------------------------------
-- Plus d'écriture directe, même pour l'administrateur : creer_categorie et
-- modifier_categorie (security definer, exiger_administrateur en premier)
-- portent tous les contrôles. Les déclencheurs restent (code figé, R6,
-- journal) ; les politiques d'écriture restent mais n'ont plus d'effet.
revoke insert, update on public.categories from anon, authenticated;

-- Clé de comparaison d'un nom, dans n'importe quelle langue : minuscules,
-- sans accents latins, sans voyelles brèves ni allongement arabes, formes de
-- l'alif ramenées à ا, ى à ي et ة à ه, article arabe « ال » en tête de mot
-- retiré, ponctuation et blancs ramenés à une espace. « Céramique » et
-- « ceramique ! » ont la même clé, comme « الخزف » et « خزف ». null si le nom
-- n'a ni lettre ni chiffre.
create or replace function public.cle_nom_categorie(p_nom text)
returns text
language sql
immutable
as $$
  select nullif(btrim(regexp_replace(regexp_replace(regexp_replace(
           translate(lower(coalesce(p_nom, '')),
             'àâäáãåçéèêëíìîïñóòôöõúùûüýÿœæأإآٱىة',
             'aaaaaaceeeeiiiinooooouuuuyyoaاااايه'),
           '[\u064b-\u065f\u0670\u0640\u200c-\u200f]', '', 'g'),
           '[^[:alnum:]]+', ' ', 'g'),
           '(^| )ال', '\1', 'g')), '')
$$;

-- Un nom par langue et par catégorie : deux catégories ne portent pas le
-- même nom dans une langue (sinon l'acheteur verrait deux « Céramique »).
-- Les index tiennent aussi sous des créations ou renommages simultanés.
create unique index categories_nom_fr_unique on public.categories (public.cle_nom_categorie(noms ->> 'fr'));
create unique index categories_nom_ar_unique on public.categories (public.cle_nom_categorie(noms ->> 'ar'));
create unique index categories_nom_en_unique on public.categories (public.cle_nom_categorie(noms ->> 'en'));
create unique index categories_nom_es_unique on public.categories (public.cle_nom_categorie(noms ->> 'es'));
create unique index categories_nom_zgh_unique on public.categories (public.cle_nom_categorie(noms ->> 'zgh'));

-- Champs d'une demande de création ou de modification. Les nombres sont des
-- entiers, même écrits « 800.0 » (pas d'erreur technique au moment du cast).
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

-- Noms nettoyés : chaque nom passe par texte_propre (blancs ramenés à une
-- espace ; contrôles, forçages de sens et espaces invisibles refusés :
-- texte_invalide) ; une langue vide est retirée ; une valeur qui n'est pas
-- un texte est refusée (nom_categorie_invalide) au lieu d'être ignorée.
create or replace function public.noms_nettoyes(p_noms jsonb)
returns jsonb
language plpgsql
immutable
as $$
declare
  e record;
  v text;
  r jsonb := '{}'::jsonb;
begin
  if p_noms is null or jsonb_typeof(p_noms) <> 'object' then raise exception 'nom_categorie_invalide'; end if;
  for e in select key, value from jsonb_each(p_noms) loop
    if jsonb_typeof(e.value) <> 'string' then raise exception 'nom_categorie_invalide'; end if;
    v := public.texte_propre(e.value #>> '{}');
    if v <> '' then r := r || jsonb_build_object(e.key, v); end if;
  end loop;
  return r;
end $$;

-- Noms d'une catégorie avant écriture (noms déjà nettoyés) :
--  - français obligatoire, 2 à 60 caractères ; les autres 60 au plus ; chacun
--    avec au moins une lettre ou un chiffre, dans n'importe quelle écriture ;
--  - aucun nom déjà porté par une autre catégorie dans la même langue
--    (categorie_existe), interdites comprises, quelle que soit l'écriture.
create or replace function public.verifier_noms_categorie(p_noms jsonb, p_sauf uuid)
returns void
language plpgsql
stable
as $$
begin
  if not public.noms_categorie_valides(p_noms)
     or exists (select 1 from jsonb_each_text(p_noms) n where public.cle_nom_categorie(n.value) is null) then
    raise exception 'nom_categorie_invalide';
  end if;
  if exists (select 1
               from public.categories c, jsonb_each_text(p_noms) n
              where c.id is distinct from p_sauf
                and public.cle_nom_categorie(c.noms ->> n.key) = public.cle_nom_categorie(n.value)) then
    raise exception 'categorie_existe';
  end if;
end $$;

-- Créer une catégorie (administrateur). Taux par défaut : le réglage
-- commission_par_defaut_pb. Le code se déduit du nom français et ne change
-- plus. Les créations et renommages se font l'un après l'autre (verrou) ;
-- les index uniques tiennent quoi qu'il arrive.
create or replace function public.creer_categorie(p_categorie jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_noms jsonb;
  v_code text;
  v_base text;
  v_n integer := 1;
  v_contrainte text;
  c public.categories;
begin
  perform public.exiger_administrateur();
  perform public.champs_categorie(p_categorie);
  v_noms := public.noms_nettoyes(coalesce(p_categorie -> 'noms', '{}'::jsonb));
  perform pg_advisory_xact_lock(hashtextextended('basmarket.categories', 0));
  perform public.verifier_noms_categorie(v_noms, null);
  v_base := public.code_depuis_nom(v_noms ->> 'fr');
  -- Un nom sans lettre latine donne « categorie », « categorie_2 »…
  if v_base !~ '^[a-z]' then v_base := 'categorie_' || v_base; end if;
  if char_length(v_base) < 2 then v_base := 'categorie'; end if;
  v_base := rtrim(left(v_base, 36), '_');
  v_code := v_base;
  while exists (select 1 from public.categories where code = v_code) loop
    v_n := v_n + 1;
    v_code := v_base || '_' || v_n;
  end loop;
  loop
    begin
      insert into public.categories (code, noms, taux_commission_pb, ouverte_particuliers, interdite, ordre)
      values (
        v_code,
        v_noms,
        coalesce(((p_categorie ->> 'taux_commission_pb')::numeric)::integer,
                 public.reglage_entier('commission_par_defaut_pb')::integer),
        coalesce((p_categorie ->> 'ouverte_particuliers')::boolean, false),
        coalesce((p_categorie ->> 'interdite')::boolean, false),
        coalesce(((p_categorie ->> 'ordre')::numeric)::integer,
                 (select coalesce(max(ordre), 0) + 10 from public.categories where ordre < 900))
      )
      returning * into c;
      exit;
    exception when unique_violation then
      get stacked diagnostics v_contrainte = constraint_name;
      -- Le même code pris entre-temps par un autre nom : on prend le suivant.
      if v_contrainte = 'categories_code_key' and v_n < 100 then
        v_n := v_n + 1;
        v_code := v_base || '_' || v_n;
      else
        raise exception 'categorie_existe';
      end if;
    end;
  end loop;
  return to_jsonb(c);
end $$;

-- Modifier une catégorie (administrateur) : noms (fusionnés : une langue vide
-- est retirée, le français reste obligatoire), taux de commission, ouverture
-- aux particuliers, interdiction, ordre. Chaque changement est journalisé.
create or replace function public.modifier_categorie(p_categorie_id uuid, p_modifs jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  c public.categories;
  v_noms jsonb;
begin
  perform public.exiger_administrateur();
  perform public.champs_categorie(p_modifs);
  if p_modifs ? 'noms' then
    -- Nettoyés avant tout verrou : un nom invalide est refusé tout de suite.
    perform public.noms_nettoyes(p_modifs -> 'noms');
    perform pg_advisory_xact_lock(hashtextextended('basmarket.categories', 0));
  end if;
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
    perform public.verifier_noms_categorie(v_noms, c.id);
  end if;
  begin
    update public.categories
       set noms = v_noms,
           taux_commission_pb = coalesce(((p_modifs ->> 'taux_commission_pb')::numeric)::integer, taux_commission_pb),
           ouverte_particuliers = coalesce((p_modifs ->> 'ouverte_particuliers')::boolean, ouverte_particuliers),
           interdite = coalesce((p_modifs ->> 'interdite')::boolean, interdite),
           ordre = coalesce(((p_modifs ->> 'ordre')::numeric)::integer, ordre)
     where id = c.id
    returning * into c;
  exception when unique_violation then
    raise exception 'categorie_existe';
  end;
  return to_jsonb(c);
end $$;

-- ---------------------------------------------------------------------------
-- 4. Signalements
-- ---------------------------------------------------------------------------
-- Plus de décision par écriture directe : decider_signalement et
-- retirer_cible_signalee (security definer) seulement. Sans cela, un
-- modérateur écrivait « retenu, cible retirée » sans rien retirer. La
-- création directe reste contrôlée de bout en bout par le déclencheur.
revoke update on public.signalements from anon, authenticated;

-- Texte de plusieurs lignes saisi par une personne (précisions d'un
-- signalement) : mêmes règles que texte_propre (BM-02), mais les retours à
-- la ligne restent (une ligne vide au plus entre deux paragraphes). Les
-- autres blancs, espaces insécables comprises, deviennent une espace.
create or replace function public.texte_propre_multiligne(p_texte text)
returns text
language plpgsql
immutable
as $$
declare
  v text;
begin
  if p_texte is null then return null; end if;
  if char_length(p_texte) > 2000 then raise exception 'texte_trop_long'; end if;
  v := replace(replace(p_texte, E'\r\n', E'\n'), E'\r', E'\n');
  v := regexp_replace(v, '[\t\u000b\u000c \u00a0\u1680\u2000-\u200a\u202f\u205f\u3000]+', ' ', 'g');
  v := regexp_replace(v, ' ?\n ?', E'\n', 'g');
  v := regexp_replace(v, '\n{3,}', E'\n\n', 'g');
  v := btrim(v, E' \n');
  if v ~ '[\u0001-\u0009\u000b-\u001f\u007f-\u009f\u200b\u2028\u2029\u202a-\u202e\u2066-\u2069\ufeff]' then
    raise exception 'texte_invalide';
  end if;
  return v;
end $$;

-- Un motif montré au vendeur (suspension, retrait) : nettoyé, au moins 5
-- caractères (« . » ou « ok » ne disent rien au vendeur), 500 au plus.
create or replace function public.motif_montre_au_vendeur(p_motif text)
returns text
language plpgsql
immutable
as $$
declare
  v text := nullif(public.texte_propre(p_motif), '');
begin
  if v is null then raise exception 'motif_requis'; end if;
  if char_length(v) < 5 then raise exception 'motif_trop_court'; end if;
  if char_length(v) > 500 then raise exception 'texte_trop_long'; end if;
  return v;
end $$;

-- Écriture d'un signalement. Changements par rapport à BM-03 :
--  - création : verrou par auteur avant le comptage du plafond par jour, pour
--    que des envois simultanés ne passent pas tous (niveau d'isolement « read
--    committed », celui de Supabase : chaque requête voit ce qui a été validé
--    avant elle) ; précisions nettoyées (texte_propre_multiligne), puis
--    obligatoires pour « autre » ;
--  - décision : note nettoyée (texte_propre).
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
    -- Un signalement à la fois par personne, jusqu'à la fin de la transaction.
    perform pg_advisory_xact_lock(hashtextextended('basmarket.signaler:' || auth.uid()::text, 0));
    new.auteur_id := auth.uid();
    new.statut := 'ouvert';
    new.cible_retiree := false;
    new.decision := null;
    new.decide_par := null;
    new.decide_le := null;
    new.cree_le := now();
    new.details := coalesce(public.texte_propre_multiligne(new.details), '');
    if char_length(new.details) > 500 then raise exception 'texte_trop_long'; end if;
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
  -- Décision : une seule fois, et jamais sur son propre atelier ou ce qu'on a
  -- publié (séparation des tâches, comme statut_sur_soi_interdit de BM-02).
  if old.statut <> 'ouvert' then raise exception 'signalement_deja_traite'; end if;
  if new.statut not in ('retenu', 'rejete') then raise exception 'decision_invalide'; end if;
  if public.cible_est_a_moi(old.cible_type, old.cible_id) then raise exception 'decision_sur_soi_interdite'; end if;
  if new.cible_type is distinct from old.cible_type or new.cible_id is distinct from old.cible_id
     or new.auteur_id is distinct from old.auteur_id or new.motif is distinct from old.motif
     or new.details is distinct from old.details or new.cree_le is distinct from old.cree_le then
    raise exception 'acces_refuse' using errcode = '42501';
  end if;
  if new.cible_retiree and new.statut <> 'retenu' then raise exception 'decision_invalide'; end if;
  new.decision := nullif(public.texte_propre(new.decision), '');
  if char_length(coalesce(new.decision, '')) > 500 then raise exception 'texte_trop_long'; end if;
  new.decide_par := auth.uid();
  new.decide_le := now();
  return new;
end $$;

-- Un signalement tel que la console l'affiche : en plus, par_moi (la
-- personne connectée l'a envoyé : elle ne le décide pas).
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
    'sur_moi', public.cible_est_a_moi(s.cible_type, s.cible_id),
    -- Vrai si la personne connectée a envoyé ce signalement : elle ne le décide pas.
    'par_moi', s.auteur_id is not null and s.auteur_id = auth.uid()
  )
$$;

-- Décision sans retrait : « retenu » (fondé) ou « rejete » (classé sans
-- suite), avec une note interne facultative, nettoyée.
create or replace function public.decider_signalement(p_signalement_id uuid, p_decision text, p_note text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  s public.signalements;
  v_note text := nullif(public.texte_propre(p_note), '');
begin
  perform public.exiger_equipe();
  if p_decision is null or p_decision not in ('retenu', 'rejete') then raise exception 'decision_invalide'; end if;
  if char_length(coalesce(v_note, '')) > 500 then raise exception 'texte_trop_long'; end if;
  select * into s from public.signalements where id = p_signalement_id for update;
  if s.id is null then raise exception 'signalement_inconnu'; end if;
  if s.statut <> 'ouvert' then raise exception 'signalement_deja_traite'; end if;
  if public.cible_est_a_moi(s.cible_type, s.cible_id) then raise exception 'decision_sur_soi_interdite'; end if;
  if s.auteur_id = auth.uid() then raise exception 'decision_sur_son_signalement_interdite'; end if;
  update public.signalements set statut = p_decision, decision = v_note where id = s.id returning * into s;
  return public.signalement_console(s);
end $$;

-- Retrait en un geste : la cible est retirée (motif obligatoire, montré à son
-- propriétaire, 5 caractères au moins) et tous les signalements ouverts sur
-- elle sont retenus. Le journal garde chaque étape. L'auteur du signalement
-- choisi ne le décide pas ; ses autres signalements ouverts sur la même cible
-- suivent la décision prise par un autre.
create or replace function public.retirer_cible_signalee(p_signalement_id uuid, p_motif text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  s public.signalements;
  v_motif text;
begin
  perform public.exiger_equipe();
  v_motif := public.motif_montre_au_vendeur(p_motif);
  select * into s from public.signalements where id = p_signalement_id for update;
  if s.id is null then raise exception 'signalement_inconnu'; end if;
  if s.statut <> 'ouvert' then raise exception 'signalement_deja_traite'; end if;
  if public.cible_est_a_moi(s.cible_type, s.cible_id) then raise exception 'decision_sur_soi_interdite'; end if;
  if s.auteur_id = auth.uid() then raise exception 'decision_sur_son_signalement_interdite'; end if;
  perform public.retirer_cible(s.cible_type, s.cible_id, v_motif);
  update public.signalements
     set statut = 'retenu', cible_retiree = true, decision = v_motif
   where cible_type = s.cible_type and cible_id = s.cible_id and statut = 'ouvert';
  select * into s from public.signalements where id = p_signalement_id;
  return public.signalement_console(s);
end $$;

-- ---------------------------------------------------------------------------
-- 5. Vendeurs : motif nettoyé (enrichit encore BM-02, même signature)
-- ---------------------------------------------------------------------------
-- Le motif d'une suspension est montré au vendeur (SuiviDemande, BM-02) :
-- texte_propre, 5 caractères au moins. La note facultative d'une
-- vérification est nettoyée aussi, sans longueur minimale. La version à
-- quatre paramètres (20261218000320) appelle celle-ci.
create or replace function public.definir_statut_vendeur(p_vendeur_id uuid, p_statut text, p_motif text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v public.vendeurs;
  v_avant text;
  v_motif text;
begin
  if not public.est_equipe() then raise exception 'acces_refuse' using errcode = '42501'; end if;
  if p_statut is null or p_statut not in ('en_attente', 'verifie', 'suspendu') then raise exception 'statut_invalide'; end if;
  if p_statut = 'suspendu' then
    v_motif := public.motif_montre_au_vendeur(p_motif);
  else
    v_motif := nullif(public.texte_propre(p_motif), '');
    if char_length(coalesce(v_motif, '')) > 500 then raise exception 'texte_trop_long'; end if;
  end if;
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

-- ---------------------------------------------------------------------------
-- 6. Recherche d'une personne (essai d'un interrupteur) : les 4 derniers
--    chiffres du téléphone seulement (R8). La recherche par numéro marche
--    toujours ; le numéro complet reste sur la fiche d'un vendeur.
-- ---------------------------------------------------------------------------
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
        select jsonb_build_object('id', p.id, 'nom_affiche', p.nom_affiche,
                                  'telephone_fin', nullif(right(regexp_replace(coalesce(p.telephone, ''), '[^0-9]', '', 'g'), 4), ''),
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
-- 7. Droits d'exécution
-- ---------------------------------------------------------------------------
-- Fonctions de l'équipe : pas d'appel sans connexion (comme 000310 et 000320).
-- Elles refusent déjà hors équipe ; ceci retire l'accès dès la porte.
revoke execute on function public.console_tableau_de_bord() from public, anon;
revoke execute on function public.console_lister_vendeurs(text, text) from public, anon;
revoke execute on function public.console_vendeur(uuid) from public, anon;
revoke execute on function public.console_lister_categories() from public, anon;
revoke execute on function public.console_lister_signalements(text, integer) from public, anon;
revoke execute on function public.console_lister_interrupteurs() from public, anon;
revoke execute on function public.console_chercher_profils(text) from public, anon;
revoke execute on function public.console_lister_reglages() from public, anon;
revoke execute on function public.console_lister_journal(jsonb, integer, bigint) from public, anon;
revoke execute on function public.creer_categorie(jsonb) from public, anon;
revoke execute on function public.modifier_categorie(uuid, jsonb) from public, anon;
revoke execute on function public.modifier_reglage(text, jsonb) from public, anon;
revoke execute on function public.decider_signalement(uuid, text, text) from public, anon;
revoke execute on function public.retirer_cible_signalee(uuid, text) from public, anon;
revoke execute on function public.journaliser(text, text, text, text, jsonb) from public, anon;
grant execute on function public.console_tableau_de_bord() to authenticated;
grant execute on function public.console_lister_vendeurs(text, text) to authenticated;
grant execute on function public.console_vendeur(uuid) to authenticated;
grant execute on function public.console_lister_categories() to authenticated;
grant execute on function public.console_lister_signalements(text, integer) to authenticated;
grant execute on function public.console_lister_interrupteurs() to authenticated;
grant execute on function public.console_chercher_profils(text) to authenticated;
grant execute on function public.console_lister_reglages() to authenticated;
grant execute on function public.console_lister_journal(jsonb, integer, bigint) to authenticated;
grant execute on function public.creer_categorie(jsonb) to authenticated;
grant execute on function public.modifier_categorie(uuid, jsonb) to authenticated;
grant execute on function public.modifier_reglage(text, jsonb) to authenticated;
grant execute on function public.decider_signalement(uuid, text, text) to authenticated;
grant execute on function public.retirer_cible_signalee(uuid, text) to authenticated;
grant execute on function public.journaliser(text, text, text, text, jsonb) to authenticated;

-- retirer_cible devient interne : seul retirer_cible_signalee (security
-- definer) l'appelle. Une brique qui la complète (BM-04 pour les pièces,
-- BM-12 pour les avis) garde ce droit (create or replace le conserve).
revoke execute on function public.retirer_cible(text, uuid, text) from public, anon, authenticated;

-- Aides des fonctions de la console, appelées seulement par des fonctions
-- security definer : pas appelables depuis l'application.
revoke execute on function public.champs_categorie(jsonb) from public, anon, authenticated;
revoke execute on function public.noms_nettoyes(jsonb) from public, anon, authenticated;
revoke execute on function public.verifier_noms_categorie(jsonb, uuid) from public, anon, authenticated;
revoke execute on function public.code_depuis_nom(text) from public, anon, authenticated;
revoke execute on function public.cle_nom_categorie(text) from public, anon, authenticated;
revoke execute on function public.signalement_console(public.signalements) from public, anon, authenticated;
revoke execute on function public.motif_montre_au_vendeur(text) from public, anon, authenticated;

-- Aides des fonctions console_* lancées au nom de l'équipe (security invoker) :
-- l'équipe en a besoin, un visiteur non.
revoke execute on function public.interrupteur_console(public.interrupteurs) from public, anon;
revoke execute on function public.texte_correspond(text, text[], text) from public, anon;
revoke execute on function public.ligne_journal_console(public.journal) from public, anon;
grant execute on function public.interrupteur_console(public.interrupteurs) to authenticated;
grant execute on function public.texte_correspond(text, text[], text) to authenticated;
grant execute on function public.ligne_journal_console(public.journal) to authenticated;
