-- BM-01 · Relecture (sécurité) : la table des interrupteurs se ferme (R8, R10).
-- R12 : on ajoute, on ne supprime ni ne renomme rien. Les fonctions gardent
-- leur signature (create or replace) ; la politique de lecture est resserrée
-- par « alter policy ».
--
-- Avant : tout le monde lisait la table (anon compris, avec pour_profils, les
-- identifiants des profils en essai) ; l'équipe y écrivait directement, donc
-- un modérateur pouvait créer un interrupteur déjà allumé pour une brique à
-- venir ou renommer un interrupteur ; les droits par défaut de Supabase
-- laissaient même TRUNCATE à anon (que la RLS ne couvre pas).
-- Après :
--   - personne n'écrit directement dans la table (ni anon ni authenticated) :
--     seules les fonctions de l'équipe écrivent (basculer_interrupteur,
--     ajouter_profil_interrupteur, retirer_profil_interrupteur), et les migrations ;
--   - seule l'équipe lit la table directement (la console) ;
--   - tout le monde lit l'état par lister_interrupteurs() et interrupteur_allume(),
--     security definer, qui ne renvoient que des booléens « allumé pour moi ».

revoke all on public.interrupteurs from anon, authenticated;
grant select on public.interrupteurs to authenticated;

alter policy interrupteurs_lecture on public.interrupteurs
  to authenticated
  using (public.est_equipe());

-- Les politiques d'écriture de BM-01 restent (R12) mais n'ont plus d'effet :
-- sans droit insert ni update, aucune requête directe n'arrive jusqu'à elles.

-- Lecture pour l'application : un booléen par interrupteur, « allumé pour moi ».
create or replace function public.lister_interrupteurs()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(jsonb_object_agg(nom, allume or (auth.uid() is not null and auth.uid() = any (pour_profils))), '{}'::jsonb)
  from public.interrupteurs
$$;

create or replace function public.interrupteur_allume(p_nom text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select i.allume or (auth.uid() is not null and auth.uid() = any (i.pour_profils))
       from public.interrupteurs i
      where i.nom = p_nom),
    false
  )
$$;

-- Bascule (équipe). security definer : la table n'a plus de droit d'écriture
-- direct. Le déclencheur interrupteurs_journaliser (BM-03) journalise toujours
-- la bascule au nom de la personne connectée.
create or replace function public.basculer_interrupteur(p_nom text, p_allume boolean)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare r public.interrupteurs;
begin
  if not public.est_equipe() then
    raise exception 'acces_refuse' using errcode = '42501';
  end if;
  if p_allume is null then raise exception 'modification_invalide'; end if;
  update public.interrupteurs set allume = p_allume, modifie_le = now()
   where nom = p_nom returning * into r;
  if r.nom is null then raise exception 'interrupteur_inconnu'; end if;
  return to_jsonb(r);
end $$;

-- BM-03 (adaptation minimale, même corps) : l'allumage progressif écrit dans
-- la table ; il passe en security definer pour la même raison.
create or replace function public.ajouter_profil_interrupteur(p_nom text, p_profil_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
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
security definer
set search_path = public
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

-- Les fonctions d'écriture de l'équipe ne sont pas appelables sans connexion
-- (elles refusent déjà hors équipe ; ceci retire l'accès dès la porte).
revoke execute on function public.basculer_interrupteur(text, boolean) from public, anon;
revoke execute on function public.ajouter_profil_interrupteur(text, uuid) from public, anon;
revoke execute on function public.retirer_profil_interrupteur(text, uuid) from public, anon;
grant execute on function public.basculer_interrupteur(text, boolean) to authenticated;
grant execute on function public.ajouter_profil_interrupteur(text, uuid) to authenticated;
grant execute on function public.retirer_profil_interrupteur(text, uuid) to authenticated;
