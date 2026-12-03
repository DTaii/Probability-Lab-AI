-- An organizer can be a teacher profile or an identity derived from a browser cookie.
begin;
alter table public.rooms drop constraint if exists rooms_owner_fkey;
alter table public.game_templates drop constraint if exists game_templates_owner_fkey;
create or replace function public.lab_cleanup_teacher() returns trigger language plpgsql
security definer set search_path = '' as $$
begin
  delete from public.rooms where owner = old.id;
  delete from public.game_templates where owner = old.id;
  return old;
end $$;
drop trigger if exists lab_cleanup_teacher on public.teacher_profiles;
create trigger lab_cleanup_teacher after delete on public.teacher_profiles
for each row execute function public.lab_cleanup_teacher();
commit;