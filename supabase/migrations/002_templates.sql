create table public.game_templates(
 id uuid primary key,
 owner uuid not null references public.teacher_profiles on delete cascade,
 game jsonb not null,
 created_at timestamptz not null default now()
);
create index game_templates_owner on public.game_templates(owner,created_at desc);
alter table public.game_templates enable row level security;
revoke all on public.game_templates from anon,authenticated;
grant all on public.game_templates to service_role;
