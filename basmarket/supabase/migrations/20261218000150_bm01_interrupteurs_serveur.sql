-- BM-01 (complément) · Les interrupteurs contrôlés aussi côté serveur (R10).
-- Un interrupteur éteint ne cache pas seulement l'écran : les fonctions qui
-- ouvrent la fonctionnalité (création d'une demande, d'une pièce, d'une
-- commande, d'un avis, d'un paiement...) refusent l'appel avec 'fonction_eteinte'.
-- Convention (AGENTS.md) : une fonction d'écriture qui ouvre une fonctionnalité
-- derrière un interrupteur commence par perform public.exiger_interrupteur('<nom>').
-- Les fonctions de suivi d'un objet existant et celles de la console n'en
-- dépendent pas, sauf mention contraire dans la fiche de la brique.

create or replace function public.interrupteur_allume(p_nom text)
returns boolean
language sql
stable
as $$
  select coalesce(
    (select i.allume or (auth.uid() is not null and auth.uid() = any (i.pour_profils))
       from public.interrupteurs i
      where i.nom = p_nom),
    false
  )
$$;

create or replace function public.exiger_interrupteur(p_nom text)
returns void
language plpgsql
stable
as $$
begin
  if not public.interrupteur_allume(p_nom) then
    raise exception 'fonction_eteinte' using detail = p_nom;
  end if;
end
$$;
