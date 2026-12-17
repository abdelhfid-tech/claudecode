-- ============================================================================
-- Doublure de Supabase pour PGlite (tests et mode démo). NE JAMAIS appliquer
-- sur un vrai projet Supabase : ces objets y existent déjà.
-- Reproduit : les rôles anon et authenticated, le schéma auth,
-- auth.uid(), auth.jwt(), la table auth.users et les droits par défaut.
-- ============================================================================
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
end $$;


create schema if not exists auth;
create schema if not exists extensions;

create table if not exists auth.users (
  id uuid primary key default gen_random_uuid(),
  phone text unique,
  email text unique,
  raw_user_meta_data jsonb not null default '{}'::jsonb,
  -- Colonnes que GoTrue lit à la connexion ; le seed les remplit comme
  -- le ferait Supabase pour que les comptes fictifs marchent aussi en préproduction.
  instance_id uuid,
  aud varchar(255),
  role varchar(255),
  phone_confirmed_at timestamptz,
  email_confirmed_at timestamptz,
  confirmation_token varchar(255) default '',
  recovery_token varchar(255) default '',
  email_change_token_new varchar(255) default '',
  email_change varchar(255) default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz default now()
);

create or replace function auth.jwt() returns jsonb language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb
$$;

create or replace function auth.uid() returns uuid language sql stable as $$
  select nullif(auth.jwt() ->> 'sub', '')::uuid
$$;

create or replace function auth.role() returns text language sql stable as $$
  select coalesce(auth.jwt() ->> 'role', 'anon')
$$;

grant usage on schema public, auth, extensions to anon, authenticated;
grant execute on all functions in schema auth to anon, authenticated;

-- Droits par défaut identiques à Supabase : les tables sont accessibles,
-- ce sont les règles d'accès (RLS) qui protègent.
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on sequences to anon, authenticated;
alter default privileges in schema public grant execute on functions to anon, authenticated;

-- Stockage de la doublure (remplace Supabase Storage en mode démo).
create schema if not exists demo;
create table if not exists demo.fichiers (
  bucket text not null,
  chemin text not null,
  type_mime text not null,
  donnees text not null, -- data URL
  cree_le timestamptz not null default now(),
  primary key (bucket, chemin)
);
