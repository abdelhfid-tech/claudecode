-- BM-03 · Relecture, deuxième tour (contre-vérification du commit ee305ba).
-- R12 : on ajoute, on ne supprime ni ne renomme rien. Les fonctions gardent
-- leur signature (create or replace) ; les index des noms de catégorie sont
-- reconstruits (reindex) parce que leur clé change de définition.
--
-- Ce que la contre-vérification a trouvé, et ce qui change :
--  1. R6 : renommer « Alimentaire » en « Épices » libérait le nom, et une
--     nouvelle catégorie « Alimentaire » ouverte aux particuliers se créait.
--     → Les noms d'une catégorie interdite par R6 ne changent plus depuis
--     l'application (une langue qui manque peut s'ajouter).
--  2. Noms de catégorie : comparés langue par langue seulement (« خزف » en
--     français à côté de « الخزف » en arabe, « Ceramics » en français à côté de
--     « Ceramics » en anglais) ; un trait d'union conditionnel invisible ou un
--     « е » cyrillique faisaient un autre nom ; la clé dépendait de la locale
--     de la base ([[:alnum:]] et lower() ne voient que l'ASCII en « C »).
--     → Un nom ne doit égaler aucun nom d'une autre catégorie, toutes langues
--     confondues ; écritures permises : latine, arabe, tifinagh ; clé
--     calculée sur des plages Unicode explicites, après normalisation NFKD.
--  3. Textes saisis : U+2060, U+3164, U+00AD… passaient (signalement « autre »
--     fait d'un seul caractère invisible, motif de suspension invisible).
--     → texte_propre (BM-02) et texte_propre_multiligne refusent tous les
--     caractères invisibles ; leurs blancs sont une liste explicite, la même
--     que le miroir du navigateur, quelle que soit la locale ; un motif montré
--     au vendeur compte au moins 5 lettres ou chiffres, des précisions
--     « autre » au moins une.
--  4. Signalements : le retrait balayait aussi le signalement ouvert du
--     décideur sur la même cible ; deux retraits simultanés de la même cible
--     depuis deux signalements finissaient en interblocage (40P01) ; la note
--     d'une décision était contrôlée avant le rôle (un acheteur recevait
--     texte_invalide au lieu de acces_refuse).
--     → Qui a signalé une cible (signalement ouvert) ne décide d'aucun
--     signalement sur elle ; le déclencheur refuse toute décision prise par
--     l'auteur ; un verrou par cible avant tout autre verrou ; le rôle d'abord.

-- ---------------------------------------------------------------------------
-- 1. Textes saisis : tous les caractères invisibles refusés
-- ---------------------------------------------------------------------------
-- Remplace texte_propre de BM-02 (20261218000320, même signature, même
-- contrat : « caractères de contrôle et invisibles refusés »). La liste
-- ajoute les autres caractères invisibles d'Unicode qui n'ont pas d'usage
-- dans un nom ou un motif : trait d'union conditionnel (U+00AD), liant de
-- graphèmes (U+034F), bouche-trous hangul (U+115F, U+1160, U+3164, U+FFA0),
-- voyelles invisibles khmères (U+17B4, U+17B5), sélecteurs et séparateur
-- mongols (U+180B à U+180F), U+2060 à U+206F (gluon, opérateurs invisibles,
-- isolats, formes dépréciées), annotations (U+FFF9 à U+FFFB), formats
-- musicaux (U+1D173 à U+1D17A) et étiquettes (U+E0000 à U+E007F). Le motif
-- braille vide (U+2800) devient une espace comme les autres blancs. Les
-- blancs sont une liste explicite, et non plus [[:space:]], qui suit la
-- locale de la base (U+0085, U+2028 et U+2029 en sont avec C.UTF-8, pas avec
-- « C ») ; ces trois-là deviennent une espace (un retour à la ligne dans un
-- texte de plusieurs lignes), comme dans le miroir du navigateur. Restent
-- permis : LRM, RLM, ALM, ZWJ, ZWNJ et les sélecteurs de variante (texte
-- arabe, emojis).
create or replace function public.texte_propre(p_texte text)
returns text
language plpgsql
immutable
as $$
declare
  v text;
begin
  if p_texte is null then return null; end if;
  if char_length(p_texte) > 2000 then raise exception 'texte_trop_long'; end if;
  v := btrim(regexp_replace(p_texte, '[\t\n\u000b\u000c\r \u0085\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u2800\u3000]+', ' ', 'g'), ' ');
  if v ~ '[\u0001-\u001f\u007f-\u009f\u00ad\u034f\u115f\u1160\u17b4\u17b5\u180b-\u180f\u200b\u2028\u2029\u202a-\u202e\u2060-\u206f\u3164\ufeff\uffa0\ufff9-\ufffb\U0001d173-\U0001d17a\U000e0000-\U000e007f]' then
    raise exception 'texte_invalide';
  end if;
  return v;
end $$;

-- Même liste pour un texte de plusieurs lignes (précisions d'un signalement).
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
  v := regexp_replace(replace(p_texte, E'\r\n', E'\n'), '[\r\u0085\u2028\u2029]', E'\n', 'g');
  v := regexp_replace(v, '[\t\u000b\u000c \u00a0\u1680\u2000-\u200a\u202f\u205f\u2800\u3000]+', ' ', 'g');
  v := regexp_replace(v, ' ?\n ?', E'\n', 'g');
  v := regexp_replace(v, '\n{3,}', E'\n\n', 'g');
  v := btrim(v, E' \n');
  if v ~ '[\u0001-\u0009\u000b-\u001f\u007f-\u009f\u00ad\u034f\u115f\u1160\u17b4\u17b5\u180b-\u180f\u200b\u2028\u2029\u202a-\u202e\u2060-\u206f\u3164\ufeff\uffa0\ufff9-\ufffb\U0001d173-\U0001d17a\U000e0000-\U000e007f]' then
    raise exception 'texte_invalide';
  end if;
  return v;
end $$;

-- Nombre de lettres et de chiffres d'un texte. Forme NFKD d'abord (accents,
-- hamza et formes de présentation détachés), puis signes combinants (accents,
-- tachkil) et allongement (tatweel) retirés : ils ne comptent pas. Les
-- écritures de Basmarket (latine, arabe, tifinagh) et les chiffres arabes
-- sont des plages explicites, comptées quelle que soit la locale de la base
-- ([[:alnum:]] ne voit que l'ASCII quand lc_ctype vaut « C ») ; les lettres
-- d'une autre écriture comptent en plus quand la locale les connaît. Ni la
-- ponctuation, ni les symboles, ni les blancs ne comptent. Miroir dans le
-- navigateur : lettresEtChiffres (src/features/console/format.ts).
create or replace function public.lettres_et_chiffres(p_texte text)
returns integer
language sql
immutable
as $$
  select char_length(regexp_replace(
    regexp_replace(normalize(coalesce(p_texte, ''), NFKD), '[\u0300-\u036f\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640\u2d7f]', '', 'g'),
    '[^[:alnum:]0-9A-Za-z\u00c0-\u00d6\u00d8-\u00f6\u00f8-\u02af\u1e00-\u1eff\u0620-\u063f\u0641-\u064a\u0660-\u0669\u066e\u066f\u0671-\u06d3\u06d5\u06ee-\u06ff\u0750-\u077f\u2d30-\u2d67\u2d6f]',
    '', 'g'))
$$;

-- Un motif montré au vendeur (suspension, retrait) : nettoyé, au moins 5
-- lettres ou chiffres (« ..... », « ok ! » ou cinq caractères invisibles ne
-- disent rien au vendeur), 500 caractères au plus.
create or replace function public.motif_montre_au_vendeur(p_motif text)
returns text
language plpgsql
immutable
as $$
declare
  v text := nullif(public.texte_propre(p_motif), '');
begin
  if v is null then raise exception 'motif_requis'; end if;
  if public.lettres_et_chiffres(v) < 5 then raise exception 'motif_trop_court'; end if;
  if char_length(v) > 500 then raise exception 'texte_trop_long'; end if;
  return v;
end $$;

-- ---------------------------------------------------------------------------
-- 2. Catégories : clé des noms, écritures permises, noms uniques toutes
--    langues confondues, noms R6 figés
-- ---------------------------------------------------------------------------

-- Clé de comparaison d'un nom, la même quelle que soit la locale de la base :
--  - NFKD : formes de présentation arabes, pleine chasse et ligatures ramenées
--    aux lettres ordinaires, accents et hamza détachés de leur lettre ;
--  - signes combinants (accents, tachkil, hamza détachée), allongement et
--    caractères invisibles retirés (« Céra­mique » avec un trait d'union
--    conditionnel est « ceramique ») ;
--  - minuscules (lower() suffit pour l'ASCII ; les quelques majuscules
--    latines sans décomposition sont ramenées à la main), œ → oe, æ → ae,
--    ß → ss ; ٱ ى ة ی ک ۃ → ا ي ه ي ك ه ; chiffres arabes → 0-9 ;
--  - tout ce qui n'est ni lettre latine, arabe ou tifinagh, ni chiffre,
--    devient une espace (plages explicites, pas [[:alnum:]]) ;
--  - l'article arabe « ال » en tête de mot est retiré.
-- null si le nom n'a ni lettre ni chiffre.
create or replace function public.cle_nom_categorie(p_nom text)
returns text
language sql
immutable
as $$
  select nullif(btrim(regexp_replace(regexp_replace(
    translate(
      replace(replace(replace(
        lower(translate(
          regexp_replace(normalize(coalesce(p_nom, ''), NFKD),
            '[\u0300-\u036f\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180b-\u180f\u200b-\u200f\u202a-\u202e\u2060-\u206f\u2d7f\u3164\ufe00-\ufe0f\ufeff\uffa0]',
            '', 'g'),
          'ÆÐØÞŒŁĐŊƐƔ', 'æðøþœłđŋɛɣ')),
        'œ', 'oe'), 'æ', 'ae'), 'ß', 'ss'),
      'ٱىةیکۃ٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', 'ايهيكه01234567890123456789'),
    '[^0-9a-z\u00df-\u00f6\u00f8-\u02af\u1e00-\u1eff\u0620-\u063f\u0641-\u064a\u066e\u066f\u0671-\u06d3\u06d5\u06ee-\u06ff\u0750-\u077f\u2d30-\u2d67\u2d6f]+',
    ' ', 'g'),
    '(^| )ال', '\1', 'g')), '')
$$;

-- La clé a changé : les index uniques qui l'utilisent sont reconstruits.
reindex table public.categories;

-- Code d'une catégorie tiré de son nom français, sans dépendre non plus de la
-- locale : accents détachés (NFKD) puis retirés, minuscules ASCII.
create or replace function public.code_depuis_nom(p_nom text)
returns text
language sql
immutable
as $$
  select left(btrim(regexp_replace(
    replace(replace(lower(regexp_replace(normalize(coalesce(p_nom, ''), NFKD), '[\u0300-\u036f]', '', 'g')), 'œ', 'oe'), 'æ', 'ae'),
    '[^a-z0-9]+', '_', 'g'), '_'), 36)
$$;

-- Écritures permises dans un nom de catégorie (forme NFKC) : lettres latines
-- (accents et lettres amazighes latines comprises), arabes et tifinaghes,
-- chiffres, et une ponctuation simple (espace ' ’ - – . , ; : ! ? ( ) / & +
-- « » " · … ، ؛ ؟). Un nom qui mêle par exemple une lettre cyrillique à des
-- lettres latines (« Cеramique ») est refusé : il imiterait un autre nom.
-- Ni emoji, ni symbole, ni caractère invisible.
create or replace function public.nom_categorie_ecriture_permise(p_nom text)
returns boolean
language sql
immutable
as $$
  select normalize(coalesce(p_nom, ''), NFKC)
    ~ '^[ 0-9A-Za-z\u00c0-\u00d6\u00d8-\u00f6\u00f8-\u02af\u0300-\u034e\u0350-\u036f\u1e00-\u1eff\u060c\u061b\u061f\u0610-\u061a\u0620-\u065f\u0660-\u06d5\u06e5\u06e6\u06ee-\u06ff\u0750-\u077f\u2d30-\u2d67\u2d6f\u2d70\u2d7f''’‘.,;:!?()/&+«»"“”·…‐–—-]*$'
$$;

-- Noms nettoyés : texte_propre, puis forme NFKC (ligatures, pleine chasse,
-- formes de présentation arabes ramenées aux lettres ordinaires), puis
-- écritures permises (nom_categorie_ecriture) ; une langue vide est retirée ;
-- une valeur qui n'est pas un texte est refusée (nom_categorie_invalide).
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
    if v <> '' then
      v := public.texte_propre(normalize(v, NFKC));
      if not public.nom_categorie_ecriture_permise(v) then raise exception 'nom_categorie_ecriture'; end if;
      r := r || jsonb_build_object(e.key, v);
    end if;
  end loop;
  return r;
end $$;

-- Noms d'une catégorie avant écriture (noms déjà nettoyés) :
--  - français obligatoire, 2 à 60 caractères ; les autres 60 au plus ; chacun
--    avec au moins une lettre ou un chiffre ;
--  - aucun nom égal à un nom d'une autre catégorie, interdites comprises, et
--    TOUTES LANGUES CONFONDUES : l'écran affiche le nom de la langue, sinon
--    le français, et « Ceramics » en français serait sinon affiché deux fois
--    à l'acheteur anglophone ; « Food » en français à côté d'« Alimentaire »
--    (R6) ne passe pas non plus. Une même catégorie peut porter le même nom
--    dans plusieurs langues (« Zellige »).
-- Appelée sous le verrou « basmarket.categories » (créations et renommages
-- l'un après l'autre) : les index uniques par langue tiennent en plus quoi
-- qu'il arrive.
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
               from public.categories c
              cross join lateral jsonb_each_text(c.noms) a
              cross join lateral jsonb_each_text(p_noms) n
              where c.id is distinct from p_sauf
                and public.cle_nom_categorie(a.value) = public.cle_nom_categorie(n.value)) then
    raise exception 'categorie_existe';
  end if;
end $$;

-- Garde-fous des catégories, quel que soit le chemin d'écriture. En plus de
-- BM-03 (code figé, R6 ne se lève pas, interdite = fermée aux particuliers) :
-- R6, les noms d'une catégorie interdite ne se libèrent pas. Sans cela,
-- renommer « Alimentaire » en « Épices » puis créer « Alimentaire » ouverte
-- aux particuliers contournait R6. Chaque nom existant garde sa clé (une
-- correction de majuscule ou d'accent passe) ; une langue qui manque peut
-- s'ajouter ; aucune ne se retire. La base elle-même (migration validée par
-- le porteur) peut encore corriger un nom.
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
    if old.interdite_r6
       and (auth.uid() is not null or current_user in ('anon', 'authenticated'))
       and exists (select 1 from jsonb_each_text(old.noms) o
                    where public.cle_nom_categorie(new.noms ->> o.key) is distinct from public.cle_nom_categorie(o.value)) then
      raise exception 'categorie_interdite_r6';
    end if;
    new.modifie_le := now();
  elsif current_user in ('anon', 'authenticated') then
    new.interdite_r6 := false;
  end if;
  if new.interdite then new.ouverte_particuliers := false; end if;
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- 3. Signalements
-- ---------------------------------------------------------------------------

-- Un verrou par cible (fin de transaction) : deux décisions sur la même
-- cible passent l'une après l'autre. Pris AVANT le verrou du signalement :
-- deux retraits simultanés de la même cible depuis deux signalements
-- différents s'attendaient l'un l'autre (signalement, atelier, signalement)
-- et PostgreSQL en arrêtait un (« deadlock detected », 40P01).
create or replace function public.verrouiller_cible(p_cible_type text, p_cible_id uuid)
returns void
language plpgsql
as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('basmarket.cible:' || coalesce(p_cible_type, '') || ':' || coalesce(p_cible_id::text, ''), 0));
end $$;

-- Vrai si la personne connectée a un signalement ouvert sur cette cible :
-- elle ne décide d'aucun signalement sur la même cible (séparation des
-- tâches, comme decision_sur_son_signalement_interdite).
create or replace function public.cible_signalee_par_moi(p_cible_type text, p_cible_id uuid)
returns boolean
language sql
stable
as $$
  select auth.uid() is not null and exists (
    select 1 from public.signalements o
     where o.auteur_id = auth.uid() and o.cible_type = p_cible_type and o.cible_id = p_cible_id and o.statut = 'ouvert')
$$;

-- Écriture d'un signalement (remplace 20261218000330, mêmes règles), plus :
--  - « autre » exige des précisions avec au moins une lettre ou un chiffre ;
--  - aucune décision par l'auteur du signalement, quel que soit le chemin
--    (une fonction security definer future comprise).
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
    if new.motif = 'autre' and public.lettres_et_chiffres(new.details) = 0 then raise exception 'details_requis'; end if;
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
  -- Décision : une seule fois, jamais sur son propre atelier ou ce qu'on a
  -- publié, jamais sur un signalement qu'on a soi-même envoyé.
  if old.statut <> 'ouvert' then raise exception 'signalement_deja_traite'; end if;
  if new.statut not in ('retenu', 'rejete') then raise exception 'decision_invalide'; end if;
  if public.cible_est_a_moi(old.cible_type, old.cible_id) then raise exception 'decision_sur_soi_interdite'; end if;
  if old.auteur_id is not null and old.auteur_id = auth.uid() then
    raise exception 'decision_sur_son_signalement_interdite';
  end if;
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

-- Un signalement tel que la console l'affiche : en plus,
-- cible_signalee_par_moi (la personne connectée a elle-même signalé la
-- cible : elle ne décide d'aucun de ses signalements).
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
    'sur_moi', public.cible_est_a_moi(s.cible_type, s.cible_id),
    'par_moi', s.auteur_id is not null and s.auteur_id = auth.uid(),
    'cible_signalee_par_moi', public.cible_signalee_par_moi(s.cible_type, s.cible_id)
  )
$$;

-- Décision sans retrait : « retenu » (fondé) ou « rejete » (classé sans
-- suite), avec une note interne facultative. Le rôle est contrôlé avant
-- tout le reste (un acheteur reçoit acces_refuse, jamais une règle de
-- saisie) ; puis le verrou de la cible, puis celui du signalement.
create or replace function public.decider_signalement(p_signalement_id uuid, p_decision text, p_note text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  s public.signalements;
  v_note text;
begin
  perform public.exiger_equipe();
  if p_decision is null or p_decision not in ('retenu', 'rejete') then raise exception 'decision_invalide'; end if;
  v_note := nullif(public.texte_propre(p_note), '');
  if char_length(coalesce(v_note, '')) > 500 then raise exception 'texte_trop_long'; end if;
  select * into s from public.signalements where id = p_signalement_id;
  if s.id is null then raise exception 'signalement_inconnu'; end if;
  perform public.verrouiller_cible(s.cible_type, s.cible_id);
  select * into s from public.signalements where id = p_signalement_id for update;
  if s.statut <> 'ouvert' then raise exception 'signalement_deja_traite'; end if;
  if public.cible_est_a_moi(s.cible_type, s.cible_id) then raise exception 'decision_sur_soi_interdite'; end if;
  if s.auteur_id = auth.uid() or public.cible_signalee_par_moi(s.cible_type, s.cible_id) then
    raise exception 'decision_sur_son_signalement_interdite';
  end if;
  update public.signalements set statut = p_decision, decision = v_note where id = s.id returning * into s;
  return public.signalement_console(s);
end $$;

-- Retrait en un geste : la cible est retirée (motif montré à son
-- propriétaire) et les signalements ouverts sur elle sont retenus. Qui a
-- lui-même signalé la cible ne retire pas : un autre membre décide. Le
-- balayage laisse de côté, par sûreté, un signalement du décideur envoyé
-- entre-temps : il reste ouvert pour un autre membre.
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
  select * into s from public.signalements where id = p_signalement_id;
  if s.id is null then raise exception 'signalement_inconnu'; end if;
  perform public.verrouiller_cible(s.cible_type, s.cible_id);
  select * into s from public.signalements where id = p_signalement_id for update;
  if s.statut <> 'ouvert' then raise exception 'signalement_deja_traite'; end if;
  if public.cible_est_a_moi(s.cible_type, s.cible_id) then raise exception 'decision_sur_soi_interdite'; end if;
  if s.auteur_id = auth.uid() or public.cible_signalee_par_moi(s.cible_type, s.cible_id) then
    raise exception 'decision_sur_son_signalement_interdite';
  end if;
  perform public.retirer_cible(s.cible_type, s.cible_id, v_motif);
  update public.signalements
     set statut = 'retenu', cible_retiree = true, decision = v_motif
   where cible_type = s.cible_type and cible_id = s.cible_id and statut = 'ouvert'
     and auteur_id is distinct from auth.uid();
  select * into s from public.signalements where id = p_signalement_id;
  return public.signalement_console(s);
end $$;

-- ---------------------------------------------------------------------------
-- 4. Droits d'exécution des nouvelles aides
-- ---------------------------------------------------------------------------
-- Internes : appelées seulement par des fonctions security definer.
revoke execute on function public.verrouiller_cible(text, uuid) from public, anon, authenticated;
revoke execute on function public.nom_categorie_ecriture_permise(text) from public, anon, authenticated;
-- cible_signalee_par_moi : lue par signalement_console (security definer) et
-- par les deux fonctions de décision ; pas utile à l'application.
revoke execute on function public.cible_signalee_par_moi(text, uuid) from public, anon, authenticated;
-- lettres_et_chiffres reste appelable : le déclencheur des signalements
-- l'appelle au nom de la personne qui signale (signaler est security invoker).
