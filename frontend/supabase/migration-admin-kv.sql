-- Stockage clé/valeur réservé au serveur (audience, campagnes partenaires).
-- Aucune politique RLS : seule la clé de service (backend) y a accès ; les élèves n'y ont aucun droit.
create table if not exists public.admin_kv (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.admin_kv enable row level security;
