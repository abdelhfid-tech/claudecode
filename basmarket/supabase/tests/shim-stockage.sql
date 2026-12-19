-- ============================================================================
-- Doublure minimale du schéma storage de Supabase, pour TESTER les règles du
-- bucket « pieces » (BM-04) : appliquée après shim-supabase.sql et avant les
-- migrations, dans tests/db/bm04-stockage.test.ts seulement. NE JAMAIS
-- appliquer sur un vrai projet Supabase (ces objets y existent déjà), ni dans
-- la démo (sa doublure du stockage est demo.fichiers).
-- Reproduit : storage.buckets, storage.objects (RLS active, droits des rôles
-- anon et authenticated comme sur Supabase), le propriétaire d'un dépôt.
-- ============================================================================
create schema if not exists storage;

create table if not exists storage.buckets (
  id text primary key,
  name text not null unique,
  public boolean not null default false,
  file_size_limit bigint,
  allowed_mime_types text[],
  created_at timestamptz not null default now()
);

create table if not exists storage.objects (
  id uuid primary key default gen_random_uuid(),
  bucket_id text not null references storage.buckets (id),
  name text not null,
  owner uuid default auth.uid(),
  metadata jsonb,
  created_at timestamptz not null default now(),
  unique (bucket_id, name)
);

alter table storage.objects enable row level security;
alter table storage.buckets enable row level security;

grant usage on schema storage to anon, authenticated;
grant select, insert, update, delete on storage.objects to anon, authenticated;
grant select on storage.buckets to anon, authenticated;
