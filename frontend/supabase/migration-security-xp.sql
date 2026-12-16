-- ============================================================
-- Migration sécurité : empêcher la modification directe de l'XP, du niveau et de user_state
-- À exécuter UNE fois dans Supabase > SQL Editor. Sans danger si rejouée.
--
-- Prérequis sur le backend (Render) : SUPABASE_SERVICE_ROLE_KEY doit être définie.
-- ============================================================

-- 1) Bloquer toute écriture directe dans user_state depuis les clients (anon / authenticated).
--    Seul le backend (service_role) et le trigger handle_new_user (postgres) peuvent écrire.
drop policy if exists "state_insert_own" on public.user_state;
drop policy if exists "state_update_own" on public.user_state;
revoke insert, update, delete on public.user_state from anon, authenticated;

-- 2) Protéger les colonnes de progression dans public.profiles contre toute modification client.
--    Seul le backend (service_role) ou un script SQL admin (postgres) peut modifier xp, level, streak,
--    character_id ou badge_tier.
create or replace function public.protect_profile_progression()
returns trigger
language plpgsql
as $$
begin
  if current_user in ('anon', 'authenticated') then
    if tg_op = 'INSERT' then
      new.xp := 0;
      new.level := 1;
      new.streak := 0;
    elsif tg_op = 'UPDATE' then
      if new.xp is distinct from old.xp
         or new.level is distinct from old.level
         or new.streak is distinct from old.streak
         or (to_jsonb(new)->>'character_id') is distinct from (to_jsonb(old)->>'character_id')
         or (to_jsonb(new)->>'badge_tier') is distinct from (to_jsonb(old)->>'badge_tier') then
        raise exception 'Modification directe de la progression interdite.';
      end if;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists tr_profiles_protect_progression on public.profiles;
create trigger tr_profiles_protect_progression
  before insert or update on public.profiles
  for each row execute function public.protect_profile_progression();

-- 3) Empêcher aussi les clients de créer/modifier les champs d'XP directement via REST sur profiles
--    (l'inscription passe par auth.users + handle_new_user, les modifications par le backend).
drop policy if exists "profiles_insert_own" on public.profiles;
drop policy if exists "profiles_update_own" on public.profiles;
revoke insert, update, delete on public.profiles from anon, authenticated;

-- 4) Requête de diagnostic (lecture seule) : affiche les 20 comptes avec le plus d'XP
--    pour repérer et nettoyer un compte tricheur depuis le Centre de contrôle (/admin).
select id, username, programme, annee, filiere, xp, level, streak, updated_at
from public.profiles
order by xp desc
limit 20;
