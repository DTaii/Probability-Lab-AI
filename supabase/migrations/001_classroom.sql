create table public.teacher_profiles(id uuid primary key references auth.users on delete cascade);
create table public.rooms(id uuid primary key,owner uuid not null references public.teacher_profiles on delete cascade,code text unique not null,invite text unique not null,expires bigint not null,revision bigint not null default 0,body jsonb not null);
create index rooms_owner_expiry on public.rooms(owner,expires desc);
create table public.ai_usage(k text primary key,n integer not null default 1,expires bigint not null);
alter table public.teacher_profiles enable row level security;
alter table public.rooms enable row level security;
alter table public.ai_usage enable row level security;
revoke all on public.teacher_profiles,public.rooms,public.ai_usage from anon,authenticated;
grant all on public.teacher_profiles,public.rooms,public.ai_usage to service_role;
create function public.lab_take_quota(bucket text,until_ms bigint) returns integer language sql set search_path='' as $$
 insert into public.ai_usage(k,expires) values(bucket,until_ms) on conflict(k) do update set n=public.ai_usage.n+1 returning n;
$$;
revoke all on function public.lab_take_quota(text,bigint) from public,anon,authenticated;
grant execute on function public.lab_take_quota(text,bigint) to service_role;
-- Only the opaque invitation capability grants access to an invalidation signal.
create function public.lab_topic_allowed(topic text) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.rooms where invite=substr(topic,5) and topic='lab:'||invite and expires>extract(epoch from now())*1000);
$$;
revoke all on function public.lab_topic_allowed(text) from public;
grant execute on function public.lab_topic_allowed(text) to anon,authenticated;
create policy lab_receive on realtime.messages for select to anon,authenticated using (extension='broadcast' and public.lab_topic_allowed((select realtime.topic())));
create function public.lab_notify() returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform realtime.send(jsonb_build_object('revision',new.revision),'changed','lab:'||new.invite,true);
 return new;
end $$;
create trigger room_changed after update on public.rooms for each row execute function public.lab_notify();
create extension if not exists pg_cron;
select cron.schedule('lab-retention','11 * * * *',$job$delete from public.rooms where expires < extract(epoch from now())*1000; delete from public.ai_usage where expires < extract(epoch from now())*1000;$job$);
