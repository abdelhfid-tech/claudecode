-- ============================================================================
-- BM-04 · Pièces et vitrine — corrections de relecture (2026-12-18)
-- R12 : on ajoute seulement (colonnes, fonctions) ; les fonctions changées
-- gardent leur signature (create or replace).
--  1. Quatre yeux : qui a changé la pièce depuis son envoi en relecture
--     (champs, photos, traductions, accord) ne la publie pas ; une pièce
--     renvoyée ou retirée après un signalement repasse par la relecture, et
--     une pièce retirée après un signalement ne compte plus comme « déjà
--     relue » pour son atelier.
--  2. Accord de l'atelier (R1) : daté, noté (comment, par qui), exigé pour
--     publier et pour changer le prix ou la fiche d'une pièce en vitrine ;
--     le journal garde les valeurs avant et après des champs sensibles.
--  3. Vitrine éteinte : rien n'est public (fiches, photos, signalements) ;
--     la console continue, publication comprise (convention des consoles,
--     décision 128).
--  4. Photos : une copie publique de l'original sans métadonnées (GPS,
--     appareil), aux pixels identiques ; l'original intact reste à l'équipe
--     (R2). Le stockage n'accepte plus le SVG (seed : préproduction).
--  5. Limite de la Médina bornée avant conversion ; souks cherchables en
--     arabe ; une pièce dont l'atelier ne propose plus la façon de vendre
--     sort de la vitrine ; tableau de bord : la file « à relire ».
--  6. Dimensions : longueur et largeur ensemble, la hauteur seulement avec
--     elles (dimensions_incompletes), à la création et quand elles changent.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Colonnes
-- ---------------------------------------------------------------------------
alter table public.pieces
  -- Dernier changement d'un champ couvert par l'accord de l'atelier (tout
  -- sauf le stock) : un accord plus ancien ne vaut plus.
  add column contenu_modifie_le timestamptz not null default now(),
  -- Membres de l'équipe qui ont changé la pièce depuis son dernier envoi en
  -- relecture (vidé à l'envoi et à la publication par un relecteur) : ils ne
  -- la publient pas. Celle qui l'envoie répond de ce qu'elle envoie.
  add column modifiee_par_depuis_envoi uuid[] not null default '{}',
  -- Renvoyée par un relecteur, ou retirée après un signalement : la remettre
  -- en vitrine repasse par la relecture, même si l'atelier a d'autres pièces.
  add column relecture_exigee boolean not null default false,
  -- Accord de l'atelier sur le prix et la fiche (R1) : quand, comment, qui.
  add column accord_atelier_le timestamptz,
  add column accord_atelier_note text not null default '' check (char_length(accord_atelier_note) <= 300),
  add column accord_atelier_par uuid;

alter table public.photos
  -- Copie de l'original sans métadonnées, montrée à l'acheteur. null pour
  -- les illustrations du seed (SVG, sans métadonnées).
  add column chemin_origine_publique text unique check (char_length(chemin_origine_publique) <= 200);

-- ---------------------------------------------------------------------------
-- 2. Déclencheur des pièces : date du contenu, auteurs depuis l'envoi
-- ---------------------------------------------------------------------------
create or replace function public.pieces_avant_ecriture()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v public.vendeurs;
  c public.categories;
  -- Colonnes du cheminement (statut, dates, relecture) : les changer n'est
  -- pas changer la pièce.
  v_flux constant text[] := array['statut', 'motif_statut', 'soumise_le', 'soumise_par', 'relue_le', 'relue_par',
                                  'publiee_le', 'retiree_le', 'relecture_exigee', 'modifie_le',
                                  'modifiee_par_depuis_envoi', 'contenu_modifie_le'];
  -- Champs couverts par l'accord de l'atelier : tout ce que montre la fiche,
  -- sauf le stock.
  v_couverts constant text[] := array['categorie_id', 'titre', 'description', 'langue_origine', 'origine_texte',
                                      'prix_centimes', 'etat', 'mode_vente', 'delai_jours', 'longueur_mm',
                                      'largeur_mm', 'hauteur_mm', 'poids_g', 'matieres', 'fragile',
                                      'contact_alimentaire'];
  v_avant jsonb;
  v_apres jsonb;
begin
  if tg_op = 'INSERT' then
    -- « insert … select r.* » donne null aux colonnes absentes de la saisie.
    new.contenu_modifie_le := coalesce(new.contenu_modifie_le, now());
    new.modifiee_par_depuis_envoi := coalesce(new.modifiee_par_depuis_envoi, '{}');
    new.relecture_exigee := coalesce(new.relecture_exigee, false);
    new.accord_atelier_note := coalesce(new.accord_atelier_note, '');
  else
    new.id := old.id;
    new.cree_le := old.cree_le;
    new.cree_par := old.cree_par;
    new.modifie_le := now();
    v_avant := to_jsonb(old);
    v_apres := to_jsonb(new);
    if exists (select 1 from unnest(v_couverts) k where v_apres -> k is distinct from v_avant -> k) then
      new.contenu_modifie_le := now();
    else
      new.contenu_modifie_le := old.contenu_modifie_le;
    end if;
    -- Un champ change, ou la pièce est « touchée » sans autre changement
    -- (photo ajoutée, retirée ou rangée, traduction enregistrée ou
    -- supprimée) : la personne connectée devient auteur de cette version.
    if auth.uid() is not null
       and ((v_apres - v_flux) is distinct from (v_avant - v_flux)
            or (v_apres - 'modifie_le') = (v_avant - 'modifie_le'))
       and not (auth.uid() = any (new.modifiee_par_depuis_envoi)) then
      new.modifiee_par_depuis_envoi := new.modifiee_par_depuis_envoi || auth.uid();
    end if;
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

-- ---------------------------------------------------------------------------
-- 3. Aides internes
-- ---------------------------------------------------------------------------

-- Nom arabe d'un souk de Fès (le même tableau que SOUKS_AR,
-- src/features/pieces/format.ts) : la recherche trouve « الصفارين ».
create or replace function public.souk_ar(p_souk text)
returns text
language sql
immutable
as $$
  -- L'apostrophe disparaît, comme dans cleSouk (« R'cif » → « rcif »).
  select case public.cle_nom_categorie(translate(p_souk, '''’', ''))
    when 'seffarine' then 'الصفارين'
    when 'chouara' then 'الشوارة'
    when 'attarine' then 'العطارين'
    when 'nejjarine' then 'النجارين'
    when 'ain allou' then 'عين علو'
    when 'ain nokbi' then 'عين النقبي'
    when 'kissariat al kifah' then 'قيسارية الكفاح'
    when 'souk el henna' then 'سوق الحناء'
    when 'souk sagha' then 'سوق الصاغة'
    when 'talaa kebira' then 'الطالعة الكبيرة'
    when 'talaa sghira' then 'الطالعة الصغيرة'
    when 'bab boujloud' then 'باب بوجلود'
    when 'rcif' then 'الرصيف'
    when 'fes jdid' then 'فاس الجديد'
    when 'fes' then 'فاس'
  end
$$;

-- L'accord de l'atelier saisi dans la console (clé « accord_atelier ») :
-- null s'il n'est pas donné ; sinon une note propre d'au moins 5 lettres
-- (« lu au téléphone à M. Benjelloun »), 300 caractères au plus.
create or replace function public.accord_atelier_saisi(p_piece jsonb)
returns text
language plpgsql
stable
as $$
declare
  v text;
begin
  if p_piece is null or jsonb_typeof(p_piece) <> 'object' or not (p_piece ? 'accord_atelier')
     or jsonb_typeof(p_piece -> 'accord_atelier') = 'null' then
    return null;
  end if;
  if jsonb_typeof(p_piece -> 'accord_atelier') <> 'string' then raise exception 'modification_invalide'; end if;
  v := public.texte_propre(p_piece ->> 'accord_atelier');
  if v is null or v = '' then return null; end if;
  if public.lettres_et_chiffres(v) < 5 then raise exception 'accord_atelier_requis'; end if;
  if char_length(v) > 300 then raise exception 'texte_trop_long'; end if;
  return v;
end $$;

-- Les valeurs avant et après des champs sensibles d'une pièce (journal) :
-- prix, façon de vendre, délai, stock, état, catégorie, textes courts,
-- compléments export. La description, trop longue, n'est que nommée.
create or replace function public.valeurs_changees(p_avant public.pieces, p_apres public.pieces)
returns jsonb
language sql
stable
as $$
  select coalesce((
    select jsonb_object_agg(k, jsonb_build_object(
             'avant', case when p_avant.id is null then null else to_jsonb(p_avant) -> k end,
             'apres', to_jsonb(p_apres) -> k))
      from unnest(array['prix_centimes', 'mode_vente', 'delai_jours', 'stock', 'etat', 'titre', 'langue_origine',
                        'origine_texte', 'longueur_mm', 'largeur_mm', 'hauteur_mm', 'poids_g', 'matieres',
                        'fragile', 'contact_alimentaire']) k
     where p_avant.id is null or to_jsonb(p_apres) -> k is distinct from to_jsonb(p_avant) -> k
  ), '{}'::jsonb)
  || case when p_avant.id is null or p_avant.categorie_id is distinct from p_apres.categorie_id then
       jsonb_build_object('categorie', jsonb_build_object(
         'avant', (select code from public.categories where id = p_avant.categorie_id),
         'apres', (select code from public.categories where id = p_apres.categorie_id)))
     else '{}'::jsonb end
$$;

-- Ce qui est en vitrine : en plus, l'atelier propose toujours la façon de
-- vendre de la pièce (une pièce « sur commande » d'un atelier qui ne prend
-- plus de commandes sort aussitôt, sans changer de statut).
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
     and p.mode_vente = any (v.modes_vente)
     and (v.type in ('artisan', 'commercant') or (v.type = 'particulier' and p.etat = 'occasion' and c.ouverte_particuliers))
$$;

-- Recherche : le souk aussi en arabe.
create or replace function public.texte_recherche_piece(p public.pieces)
returns text
language sql
stable
as $$
  select ' ' || coalesce(public.cle_nom_categorie(concat_ws(' ',
    p.titre, p.description, v.nom_atelier, v.metier, v.souk, public.souk_ar(v.souk),
    (select pa.nom_maalem from public.presentations_ateliers pa where pa.vendeur_id = v.id and pa.accord_nom_le is not null),
    (select string_agg(x.value, ' ') from jsonb_each_text(c.noms) x),
    (select string_agg(t.titre || ' ' || t.description, ' ') from public.traductions t where t.piece_id = p.id and t.validee),
    (select string_agg(x.value, ' ') from public.matieres m cross join lateral jsonb_each_text(m.noms) x
      where m.code = any (p.matieres))
  )), '') || ' '
  from public.vendeurs v, public.categories c
  where v.id = p.vendeur_id and c.id = p.categorie_id
$$;

-- Vrai si l'atelier a déjà une pièce passée en vitrine et pas retirée
-- ensuite après un signalement (relecture_exigee) : ses pièces suivantes se
-- publient sans relecture. Sinon, la prochaine passe par les quatre yeux,
-- comme une première pièce (R1).
create or replace function public.atelier_deja_relu(p_vendeur_id uuid)
returns boolean
language sql
stable
as $$
  select exists (select 1 from public.pieces o
                  where o.vendeur_id = p_vendeur_id and o.publiee_le is not null and not o.relecture_exigee)
$$;

-- Longueur et largeur vont ensemble ; la hauteur ne vient qu'avec elles (un
-- tapis : longueur × largeur). Une seule mesure se lirait mal sur la fiche
-- (« 22,5 × 15 cm » : longueur et hauteur ?) et ne sert pas à l'expédition.
create or replace function public.exiger_dimensions_completes(p public.pieces)
returns void
language plpgsql
immutable
as $$
begin
  if (p.longueur_mm is null) <> (p.largeur_mm is null) or (p.hauteur_mm is not null and p.longueur_mm is null) then
    raise exception 'dimensions_incompletes';
  end if;
end $$;

-- La pièce dans la console : ce que l'écran doit dire et proposer.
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
    'accord_atelier_par_nom', public.nom_profil(p.accord_atelier_par),
    'premiere_piece', not public.atelier_deja_relu(p.vendeur_id),
    -- La (re)mettre en vitrine passe par la relecture.
    'relecture_requise', p.relecture_exigee or not public.atelier_deja_relu(p.vendeur_id),
    'peut_relire', auth.uid() is distinct from p.cree_par and auth.uid() is distinct from p.soumise_par
                   and not coalesce(auth.uid() = any (p.modifiee_par_depuis_envoi), false),
    'peut_renvoyer', auth.uid() is distinct from p.cree_par and auth.uid() is distinct from p.soumise_par,
    'accord_valide', p.accord_atelier_le is not null and p.accord_atelier_le >= p.contenu_modifie_le,
    'visible', exists (select 1 from public.pieces_visibles() x where x.id = p.id),
    'epuisee', p.mode_vente = 'en_stock' and coalesce(p.stock, 0) = 0,
    'raison_cachee', case
       when p.statut <> 'publiee' or exists (select 1 from public.pieces_visibles() x where x.id = p.id) then null
       when v.statut <> 'verifie' or not exists (select 1 from public.profils pr where pr.id = v.profil_id and 'vendeur' = any (pr.roles))
         then 'atelier'
       when not (p.mode_vente = any (v.modes_vente)) then 'mode_vente'
       else 'categorie' end,
    'vitrine_allumee', coalesce((select i.allume from public.interrupteurs i where i.nom = 'vitrine'), false),
    'photo_min_px', public.reglage_entier('photo_principale_min_px'),
    'photo_principale_petite', coalesce((select least(ph.largeur_px, ph.hauteur_px) < public.reglage_entier('photo_principale_min_px')
                                           from public.photo_principale(p.id) ph where ph.id is not null), false)
  )
  from public.vendeurs v, public.categories c
  where v.id = p.vendeur_id and c.id = p.categorie_id
$$;

-- Publie une pièce verrouillée, ou l'envoie en relecture (première pièce de
-- son atelier ou d'un atelier dont la seule pièce relue a été retirée après
-- un signalement, pièce renvoyée ou retirée après un signalement). Exige une
-- photo, un atelier actif et l'accord de l'atelier sur cette version (R1).
-- Ne dépend plus de l'interrupteur : la vitrine éteinte ne montre rien, la
-- console prépare le catalogue avant l'ouverture.
create or replace function public.piece_mettre_en_vitrine(p public.pieces, p_relue boolean)
returns public.pieces
language plpgsql
as $$
declare
  v_premiere boolean;
begin
  perform public.exiger_vendeur_actif(p.vendeur_id);
  if not exists (select 1 from public.photos ph where ph.piece_id = p.id and ph.retiree_le is null) then
    raise exception 'piece_sans_photo';
  end if;
  if p.accord_atelier_le is null or p.accord_atelier_le < p.contenu_modifie_le then
    raise exception 'accord_atelier_requis';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('basmarket.vendeur_pieces:' || p.vendeur_id::text, 0));
  v_premiere := not public.atelier_deja_relu(p.vendeur_id);
  if p_relue or not (v_premiere or p.relecture_exigee) then
    -- Une pièce remise en vitrine repart en tête de la Médina.
    update public.pieces
       set statut = 'publiee', publiee_le = now(), retiree_le = null, motif_statut = null,
           relue_le = case when p_relue then now() else relue_le end,
           relue_par = case when p_relue then auth.uid() else relue_par end,
           relecture_exigee = case when p_relue then false else relecture_exigee end,
           modifiee_par_depuis_envoi = case when p_relue then '{}' else modifiee_par_depuis_envoi end,
           soumise_le = case when p_relue then soumise_le else now() end,
           soumise_par = case when p_relue then soumise_par else auth.uid() end
     where id = p.id
     returning * into p;
  else
    -- L'envoi repart de zéro : qui la change ensuite ne la publiera pas.
    update public.pieces
       set statut = 'a_relire', soumise_le = now(), soumise_par = auth.uid(), motif_statut = null,
           modifiee_par_depuis_envoi = '{}'
     where id = p.id
     returning * into p;
  end if;
  return p;
end $$;

-- Retrait : après un signalement, la pièce repassera par la relecture.
create or replace function public.piece_retirer(p public.pieces, p_motif text, p_source text)
returns public.pieces
language plpgsql
as $$
declare
  v_avant text := p.statut;
begin
  if p.statut not in ('publiee', 'a_relire') then raise exception 'statut_piece_invalide'; end if;
  update public.pieces set statut = 'retiree', motif_statut = p_motif, retiree_le = now(),
                           relecture_exigee = relecture_exigee or p_source = 'signalement'
   where id = p.id returning * into p;
  perform public.journal_ecrire('piece.retiree', 'piece', p.id::text, p.titre,
    jsonb_build_object('avant', v_avant, 'apres', 'retiree', 'motif', p_motif, 'source', p_source, 'vendeur_id', p.vendeur_id));
  return p;
end $$;

-- ---------------------------------------------------------------------------
-- 4. Vitrine
-- ---------------------------------------------------------------------------

-- Liste de la Médina : la limite est bornée avant d'être convertie (1e308
-- donnait une erreur inconnue).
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
    v_limite := least(greatest(floor((f ->> 'limite')::numeric), 1), 60)::integer;
  end if;
  if nullif(f ->> 'apres', '') is not null then
    begin
      v_apres_le := split_part(f ->> 'apres', '|', 1)::timestamptz;
      v_apres_id := split_part(f ->> 'apres', '|', 2)::uuid;
    exception when others then
      raise exception 'filtre_invalide';
    end;
  end if;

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

-- Fiche d'une pièce : la photo « d'origine » montrée est la copie sans
-- métadonnées (mêmes pixels) quand elle existe.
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
                          'origine', coalesce(ph.chemin_origine_publique, ph.chemin_origine), 'optimisee', ph.chemin_optimisee,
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

-- En vitrine : la vitrine est allumée (pour cette personne : interrupteur
-- d'essai compris) et la pièce est visible.
create or replace function public.piece_publique(p_piece_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.interrupteur_allume('vitrine')
     and exists (select 1 from public.pieces_visibles() p where p.id = p_piece_id)
$$;

-- Lecture d'un fichier du bucket « pieces » : l'équipe lit tout (y compris
-- un fichier juste déposé, avant sa ligne dans photos : le dépôt le relit) ;
-- le vendeur, les photos de ses pièces ; le public, les photos montrées
-- d'une pièce en vitrine, mais pas l'original avec ses métadonnées quand
-- une copie publique existe.
create or replace function public.photo_lisible(p_chemin text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.est_equipe() or exists (
    select 1 from public.photos ph
     where p_chemin in (ph.chemin_origine, ph.chemin_origine_publique, ph.chemin_optimisee, ph.chemin_vignette)
       and (public.piece_est_a_moi(ph.piece_id)
            or (ph.retiree_le is null and public.piece_publique(ph.piece_id)
                and (ph.chemin_origine_publique is null or p_chemin <> ph.chemin_origine))))
$$;

-- Chemin permis pour un dépôt : l'équipe seulement (une autre personne
-- n'apprend pas si une pièce existe), copie publique de l'original comprise.
create or replace function public.chemin_photo_permis(p_chemin text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.est_equipe()
     and coalesce(p_chemin ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/(origine\.(jpg|png|webp)|origine-publique\.(jpg|png|webp)|optimisee\.(webp|jpg)|vignette\.(webp|jpg))$', false)
     and exists (select 1 from public.pieces p where p.id = public.uuid_ou_null(split_part(p_chemin, '/', 1)))
$$;

-- ---------------------------------------------------------------------------
-- 5. Console
-- ---------------------------------------------------------------------------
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
                   'epuisee', p.mode_vente = 'en_stock' and coalesce(p.stock, 0) = 0,
                   'categorie', jsonb_build_object('code', c.code, 'noms', c.noms),
                   'vendeur', jsonb_build_object('id', v.id, 'nom_atelier', v.nom_atelier, 'type', v.type, 'statut', v.statut),
                   'photo', (select jsonb_build_object('vignette', coalesce(ph.chemin_vignette, ph.chemin_optimisee),
                                                       'largeur_px', ph.largeur_px, 'hauteur_px', ph.hauteur_px)
                               from public.photo_principale(p.id) ph where ph.id is not null),
                   'photos', (select count(*) from public.photos ph where ph.piece_id = p.id and ph.retiree_le is null),
                   'cree_par_nom', public.nom_profil(p.cree_par),
                   'soumise_par_nom', public.nom_profil(p.soumise_par),
                   'peut_relire', auth.uid() is distinct from p.cree_par and auth.uid() is distinct from p.soumise_par
                                  and not coalesce(auth.uid() = any (p.modifiee_par_depuis_envoi), false),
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

-- Création : l'accord de l'atelier peut être noté tout de suite ; le journal
-- garde les valeurs de départ des champs sensibles.
create or replace function public.console_creer_piece(p_vendeur_id uuid, p_piece jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v public.vendeurs;
  r public.pieces;
  v_accord text;
begin
  perform public.exiger_equipe();
  select * into v from public.vendeurs where id = p_vendeur_id;
  if v.id is null then raise exception 'vendeur_inconnu'; end if;
  if p_piece is null or jsonb_typeof(p_piece) <> 'object' then raise exception 'modification_invalide'; end if;
  v_accord := public.accord_atelier_saisi(p_piece);
  r := public.piece_depuis_saisie(v, null, p_piece - 'accord_atelier');
  perform public.exiger_dimensions_completes(r);
  r.id := gen_random_uuid();
  r.cree_le := now();
  r.modifie_le := now();
  r.contenu_modifie_le := now();
  r.cree_par := auth.uid();
  r.modifiee_par_depuis_envoi := array[auth.uid()];
  if v_accord is not null then
    r.accord_atelier_le := now();
    r.accord_atelier_note := v_accord;
    r.accord_atelier_par := auth.uid();
  end if;
  insert into public.pieces select r.*;
  select * into r from public.pieces where id = r.id;
  perform public.journal_ecrire('piece.creee', 'piece', r.id::text, r.titre,
    jsonb_build_object('vendeur_id', v.id, 'vendeur', v.nom_atelier,
                       'valeurs', public.valeurs_changees(null, r),
                       'accord', case when v_accord is not null then jsonb_build_object('note', v_accord, 'le', r.accord_atelier_le) end));
  return public.piece_console(r);
end $$;

-- Correction (tous statuts). Changer le prix ou la fiche d'une pièce en
-- vitrine ou à relire exige l'accord de l'atelier sur cette version (R1),
-- noté dans le même geste (clé « accord_atelier ») ; un brouillon se corrige
-- librement, l'accord sera demandé pour le publier. Le journal garde les
-- valeurs avant et après. Une correction qui ne change rien n'écrit rien.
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
  v_accord text;
  v_sans_accord boolean;
  v_internes constant text[] := array['modifie_le', 'contenu_modifie_le', 'modifiee_par_depuis_envoi',
                                      'accord_atelier_le', 'accord_atelier_note', 'accord_atelier_par'];
  v_couverts constant text[] := array['categorie_id', 'titre', 'description', 'langue_origine', 'origine_texte',
                                      'prix_centimes', 'etat', 'mode_vente', 'delai_jours', 'longueur_mm',
                                      'largeur_mm', 'hauteur_mm', 'poids_g', 'matieres', 'fragile',
                                      'contact_alimentaire'];
begin
  perform public.exiger_equipe();
  if p_piece is null or jsonb_typeof(p_piece) <> 'object' then raise exception 'modification_invalide'; end if;
  avant := public.piece_a_modifier(p_piece_id, p_modifiee_le);
  v_accord := public.accord_atelier_saisi(p_piece);
  select * into v from public.vendeurs where id = avant.vendeur_id;
  r := public.piece_depuis_saisie(v, avant, p_piece - 'accord_atelier');
  if (r.longueur_mm, r.largeur_mm, r.hauteur_mm) is distinct from (avant.longueur_mm, avant.largeur_mm, avant.hauteur_mm) then
    perform public.exiger_dimensions_completes(r);
  end if;
  if r.langue_origine <> avant.langue_origine
     and exists (select 1 from public.traductions t where t.piece_id = r.id and t.langue = r.langue_origine) then
    raise exception 'traduction_langue_origine';
  end if;
  v_champs := array(select e.key from jsonb_each(to_jsonb(r)) e
                     where e.key <> all (v_internes) and e.value is distinct from to_jsonb(avant) -> e.key);
  if cardinality(v_champs) = 0 and v_accord is null then
    return public.piece_console(avant);
  end if;
  v_sans_accord := avant.statut in ('publiee', 'a_relire') and v_accord is null
     and exists (select 1 from unnest(v_couverts) k where to_jsonb(r) -> k is distinct from to_jsonb(avant) -> k);
  update public.pieces set
    categorie_id = r.categorie_id, titre = r.titre, description = r.description, langue_origine = r.langue_origine,
    origine_texte = r.origine_texte, prix_centimes = r.prix_centimes, etat = r.etat, mode_vente = r.mode_vente,
    delai_jours = r.delai_jours, stock = r.stock, longueur_mm = r.longueur_mm, largeur_mm = r.largeur_mm,
    hauteur_mm = r.hauteur_mm, poids_g = r.poids_g, matieres = r.matieres, fragile = r.fragile,
    contact_alimentaire = r.contact_alimentaire,
    accord_atelier_le = case when v_accord is not null then now() else accord_atelier_le end,
    accord_atelier_note = coalesce(v_accord, accord_atelier_note),
    accord_atelier_par = case when v_accord is not null then auth.uid() else accord_atelier_par end
   where id = r.id
   returning * into r;
  -- Après l'écriture : une saisie impossible (R6, façon de vendre) répond
  -- d'abord par sa propre erreur.
  if v_sans_accord then raise exception 'accord_atelier_requis'; end if;
  if r.titre <> avant.titre or r.description <> avant.description or r.langue_origine <> avant.langue_origine then
    update public.traductions set validee = false, validee_le = null, validee_par = null
     where piece_id = r.id and validee;
  end if;
  perform public.journal_ecrire('piece.modifiee', 'piece', r.id::text, r.titre,
    jsonb_build_object('champs', to_jsonb(v_champs), 'statut', r.statut,
                       'valeurs', public.valeurs_changees(avant, r),
                       'accord', case when v_accord is not null then jsonb_build_object('note', v_accord, 'le', r.accord_atelier_le) end));
  return public.piece_console(r);
end $$;

-- Relecture : publier est refusé à qui a préparé, envoyé ou changé la pièce
-- depuis son envoi en relecture ; renvoyer, à qui l'a préparée ou envoyée.
-- Une pièce renvoyée repassera par la relecture.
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
  if auth.uid() = p.cree_par or auth.uid() = p.soumise_par
     or (p_decision = 'publier' and auth.uid() = any (p.modifiee_par_depuis_envoi)) then
    raise exception 'relecture_par_soi_interdite';
  end if;
  if p_decision = 'publier' then
    p := public.piece_mettre_en_vitrine(p, true);
    perform public.journal_ecrire('piece.relue_publiee', 'piece', p.id::text, p.titre,
      jsonb_build_object('avant', 'a_relire', 'apres', 'publiee', 'vendeur_id', p.vendeur_id));
  else
    update public.pieces set statut = 'brouillon', motif_statut = v_motif, relue_le = now(), relue_par = auth.uid(),
                             relecture_exigee = true
     where id = p.id returning * into p;
    perform public.journal_ecrire('piece.relue_renvoyee', 'piece', p.id::text, p.titre,
      jsonb_build_object('avant', 'a_relire', 'apres', 'brouillon', 'motif', v_motif, 'vendeur_id', p.vendeur_id));
  end if;
  return public.piece_console(p);
end $$;

-- Ajout d'une photo : l'original (gardé intact, lu par l'équipe et le
-- vendeur) et sa copie publique sans métadonnées (chemin_origine_publique,
-- obligatoire), la copie optimisée et la vignette.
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
  v_publique text;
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
    if k not in ('id', 'vue', 'chemin_origine', 'chemin_origine_publique', 'chemin_optimisee', 'chemin_vignette',
                 'type_mime', 'largeur_px', 'hauteur_px', 'poids_octets') then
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
  v_publique := p_photo ->> 'chemin_origine_publique';
  v_optimisee := p_photo ->> 'chemin_optimisee';
  v_vignette := nullif(p_photo ->> 'chemin_vignette', '');
  if v_origine is distinct from v_base || 'origine.' || v_ext
     or v_publique is distinct from v_base || 'origine-publique.' || v_ext
     or coalesce(v_optimisee, '') not in (v_base || 'optimisee.webp', v_base || 'optimisee.jpg')
     or (v_vignette is not null and v_vignette not in (v_base || 'vignette.webp', v_base || 'vignette.jpg')) then
    raise exception 'photo_invalide';
  end if;
  v_largeur := public.entier_json(p_photo, 'largeur_px', 1, 20000, 'photo_invalide');
  v_hauteur := public.entier_json(p_photo, 'hauteur_px', 1, 20000, 'photo_invalide');
  v_poids := public.entier_json(p_photo, 'poids_octets', 1, 9223372036854775807, 'photo_invalide');
  if v_largeur is null or v_hauteur is null then raise exception 'photo_invalide'; end if;
  if v_poids > 20000000 then raise exception 'photo_trop_lourde'; end if;
  if not public.fichier_existe('pieces', v_origine) or not public.fichier_existe('pieces', v_publique)
     or not public.fichier_existe('pieces', v_optimisee)
     or (v_vignette is not null and not public.fichier_existe('pieces', v_vignette)) then
    raise exception 'fichier_introuvable';
  end if;
  if exists (select 1 from public.photos where id = v_id or chemin_origine = v_origine) then raise exception 'photo_invalide'; end if;
  select count(*) into v_n from public.photos where piece_id = p.id and retiree_le is null;
  if v_n >= 4 then raise exception 'trop_de_photos'; end if;

  insert into public.photos (id, piece_id, ordre, vue, chemin_origine, chemin_origine_publique, chemin_optimisee,
                             chemin_vignette, type_mime, largeur_px, hauteur_px, poids_octets, cree_par)
  values (v_id, p.id, v_n + 1, v_vue, v_origine, v_publique, v_optimisee, v_vignette, v_type, v_largeur, v_hauteur,
          v_poids, auth.uid());
  update public.pieces set modifie_le = now() where id = p.id returning * into p;
  perform public.journal_ecrire('piece.photo_ajoutee', 'piece', p.id::text, p.titre,
    jsonb_build_object('photo_id', v_id, 'vue', v_vue, 'largeur_px', v_largeur, 'hauteur_px', v_hauteur, 'ordre', v_n + 1));
  return public.piece_console(p);
end $$;

-- Tableau de bord de la console (BM-03, même signature) : en plus, la file
-- des pièces « à relire ». Accord du gardien de BM-03 noté dans
-- docs/decisions.md.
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
    'administrateur', public.a_le_role('administrateur'),
    'pieces', (select jsonb_build_object(
        'a_relire', count(*),
        'a_relire_depuis', min(soumise_le)) from public.pieces where statut = 'a_relire')
  );
end $$;

-- ---------------------------------------------------------------------------
-- 6. Stockage Supabase : plus de SVG dans le bucket (le seed le rouvre en
--    préproduction pour les illustrations fictives).
-- ---------------------------------------------------------------------------
do $$
begin
  if to_regclass('storage.buckets') is not null then
    execute $q$
      update storage.buckets set allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
       where id = 'pieces'
    $q$;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 7. Droits d'exécution des nouvelles aides (internes)
-- ---------------------------------------------------------------------------
revoke execute on function public.souk_ar(text) from public, anon, authenticated;
revoke execute on function public.accord_atelier_saisi(jsonb) from public, anon, authenticated;
revoke execute on function public.valeurs_changees(public.pieces, public.pieces) from public, anon, authenticated;
revoke execute on function public.atelier_deja_relu(uuid) from public, anon, authenticated;
revoke execute on function public.exiger_dimensions_completes(public.pieces) from public, anon, authenticated;
