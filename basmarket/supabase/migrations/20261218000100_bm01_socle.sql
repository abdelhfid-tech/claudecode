-- BM-01 · Le socle
-- Table interrupteurs (R10) : chaque fonction visible naît derrière un interrupteur.
-- Règle : lecture pour tous, écriture pour l'équipe seulement.
-- Règle R12 : les migrations ajoutent, elles ne suppriment ni ne renomment jamais.

-- Fonction de rôle. BM-01 ne connaît pas encore les profils : personne n'est
-- de l'équipe. BM-02 la remplace par une version qui lit profils.roles.
create or replace function public.a_le_role(p_role text)
returns boolean
language sql
stable
as $$ select false $$;

create or replace function public.est_equipe()
returns boolean
language sql
stable
as $$ select public.a_le_role('administrateur') or public.a_le_role('moderateur') $$;

create table public.interrupteurs (
  nom text primary key check (nom ~ '^[a-z][a-z0-9_]*$'),
  allume boolean not null default false,
  commentaire text not null default '',
  -- Allumage progressif (V1.1) : allumé pour ces profils même si éteint pour tous.
  pour_profils uuid[] not null default '{}',
  modifie_le timestamptz not null default now()
);

alter table public.interrupteurs enable row level security;

create policy interrupteurs_lecture on public.interrupteurs
  for select to anon, authenticated using (true);

create policy interrupteurs_ecriture_equipe on public.interrupteurs
  for update to authenticated using (public.est_equipe()) with check (public.est_equipe());

create policy interrupteurs_creation_equipe on public.interrupteurs
  for insert to authenticated with check (public.est_equipe());

-- Lecture des interrupteurs vue par l'utilisateur courant.
create or replace function public.lister_interrupteurs()
returns jsonb
language sql
stable
as $$
  select coalesce(jsonb_object_agg(nom, allume or (auth.uid() is not null and auth.uid() = any(pour_profils))), '{}'::jsonb)
  from public.interrupteurs
$$;

create or replace function public.basculer_interrupteur(p_nom text, p_allume boolean)
returns jsonb
language plpgsql
as $$
declare r public.interrupteurs;
begin
  if not public.est_equipe() then
    raise exception 'acces_refuse' using errcode = '42501';
  end if;
  update public.interrupteurs set allume = p_allume, modifie_le = now()
   where nom = p_nom returning * into r;
  if r.nom is null then raise exception 'interrupteur_inconnu'; end if;
  return to_jsonb(r);
end $$;

-- Interrupteurs connus dès le socle. Éteints par défaut (R10) ;
-- la préproduction les allume via seed.sql.
insert into public.interrupteurs (nom, commentaire) values
  ('demo', 'Écran de démonstration du socle');
