-- Koraku Art Mission Board S0 schema
-- Source of truth: Task Reservation/PROJECT_BIBLE.md sections 9 and 10.

create extension if not exists "pgcrypto";

create type public.user_role as enum ('admin', 'volunteer');
create type public.mission_category as enum ('ktv', 'boardgame', 'chore');
create type public.mission_status as enum ('draft', 'open', 'claimed', 'submitted', 'approved', 'archived');
create type public.mission_participant_role as enum ('owner', 'deputy', 'participant');

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  role public.user_role not null default 'volunteer',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.seasons (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  started_at date not null,
  ended_at date,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint seasons_name_unique unique (name),
  constraint seasons_dates_valid check (ended_at is null or ended_at >= started_at)
);

create unique index seasons_one_active_idx
  on public.seasons (is_active)
  where is_active;

create table public.mission_templates (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category public.mission_category not null,
  default_location text,
  default_points integer not null,
  checklist jsonb not null default '[]'::jsonb,
  created_by uuid not null references public.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint mission_templates_points_nonnegative check (default_points >= 0),
  constraint mission_templates_checklist_is_array check (jsonb_typeof(checklist) = 'array')
);

create table public.missions (
  id uuid primary key default gen_random_uuid(),
  template_id uuid references public.mission_templates(id) on delete set null,
  title text not null,
  category public.mission_category not null,
  event_time timestamptz,
  location text,
  points integer not null,
  checklist jsonb not null default '[]'::jsonb,
  status public.mission_status not null default 'draft',
  cancelled boolean not null default false,
  season_id uuid references public.seasons(id) on delete set null,
  created_by uuid not null references public.users(id) on delete restrict,
  review_note text,
  reviewed_by uuid references public.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint missions_points_nonnegative check (points >= 0),
  constraint missions_checklist_is_array check (jsonb_typeof(checklist) = 'array'),
  constraint missions_cancelled_are_archived check (cancelled = false or status = 'archived'),
  constraint missions_review_fields_together check (
    (reviewed_by is null and reviewed_at is null)
    or (reviewed_by is not null and reviewed_at is not null)
  )
);

create table public.mission_participants (
  id uuid primary key default gen_random_uuid(),
  mission_id uuid not null references public.missions(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  role public.mission_participant_role not null,
  joined_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint mission_participants_one_role_per_user unique (mission_id, user_id)
);

create unique index mission_participants_one_owner_idx
  on public.mission_participants (mission_id)
  where role = 'owner';

create unique index mission_participants_one_deputy_idx
  on public.mission_participants (mission_id)
  where role = 'deputy';

create table public.submissions (
  id uuid primary key default gen_random_uuid(),
  mission_id uuid not null references public.missions(id) on delete cascade,
  submitted_by uuid not null references public.users(id) on delete restrict,
  checklist_done jsonb not null default '[]'::jsonb,
  photo_urls jsonb not null default '[]'::jsonb,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint submissions_checklist_done_is_array check (jsonb_typeof(checklist_done) = 'array'),
  constraint submissions_photo_urls_is_array check (jsonb_typeof(photo_urls) = 'array')
);

create table public.point_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  mission_id uuid not null references public.missions(id) on delete cascade,
  role public.mission_participant_role not null,
  points integer not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint point_logs_points_nonnegative check (points >= 0),
  constraint point_logs_one_award_per_user_per_mission unique (user_id, mission_id)
);

create index mission_templates_created_by_idx on public.mission_templates (created_by);
create index missions_status_idx on public.missions (status);
create index missions_season_id_idx on public.missions (season_id);
create index missions_created_by_idx on public.missions (created_by);
create index mission_participants_mission_id_idx on public.mission_participants (mission_id);
create index mission_participants_user_id_idx on public.mission_participants (user_id);
create index submissions_mission_id_idx on public.submissions (mission_id);
create index submissions_submitted_by_idx on public.submissions (submitted_by);
create index point_logs_user_id_idx on public.point_logs (user_id);
create index point_logs_mission_id_idx on public.point_logs (mission_id);

create trigger users_set_updated_at
  before update on public.users
  for each row execute function public.set_updated_at();

create trigger seasons_set_updated_at
  before update on public.seasons
  for each row execute function public.set_updated_at();

create trigger mission_templates_set_updated_at
  before update on public.mission_templates
  for each row execute function public.set_updated_at();

create trigger missions_set_updated_at
  before update on public.missions
  for each row execute function public.set_updated_at();

create trigger mission_participants_set_updated_at
  before update on public.mission_participants
  for each row execute function public.set_updated_at();

create trigger submissions_set_updated_at
  before update on public.submissions
  for each row execute function public.set_updated_at();

create trigger point_logs_set_updated_at
  before update on public.point_logs
  for each row execute function public.set_updated_at();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.users
    where id = auth.uid()
      and role = 'admin'
  );
$$;

create or replace function public.is_mission_participant(target_mission_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.mission_participants
    where mission_id = target_mission_id
      and user_id = auth.uid()
  );
$$;

alter table public.users enable row level security;
alter table public.seasons enable row level security;
alter table public.mission_templates enable row level security;
alter table public.missions enable row level security;
alter table public.mission_participants enable row level security;
alter table public.submissions enable row level security;
alter table public.point_logs enable row level security;

create policy "authenticated users can read profiles"
  on public.users
  for select
  to authenticated
  using (true);

create policy "admins can manage users"
  on public.users
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "published seasons are readable"
  on public.seasons
  for select
  to authenticated
  using (true);

create policy "admins can manage seasons"
  on public.seasons
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "mission templates are readable"
  on public.mission_templates
  for select
  to authenticated
  using (true);

create policy "admins can manage mission templates"
  on public.mission_templates
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "volunteers can read published missions"
  on public.missions
  for select
  to authenticated
  using (status <> 'draft' or public.is_admin());

create policy "admins can manage missions"
  on public.missions
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "participants are readable for published missions"
  on public.mission_participants
  for select
  to authenticated
  using (
    public.is_admin()
    or exists (
      select 1
      from public.missions
      where missions.id = mission_participants.mission_id
        and missions.status <> 'draft'
    )
  );

create policy "volunteers can claim published open or claimed missions"
  on public.mission_participants
  for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1
      from public.missions
      where missions.id = mission_participants.mission_id
        and missions.status in ('open', 'claimed')
        and missions.cancelled = false
    )
  );

create policy "volunteers can cancel own participation"
  on public.mission_participants
  for delete
  to authenticated
  using (
    user_id = auth.uid()
    and exists (
      select 1
      from public.missions
      where missions.id = mission_participants.mission_id
        and missions.status in ('open', 'claimed')
        and missions.cancelled = false
    )
  );

create policy "admins can manage mission participants"
  on public.mission_participants
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "participants can read submissions for their missions"
  on public.submissions
  for select
  to authenticated
  using (
    public.is_admin()
    or submitted_by = auth.uid()
    or public.is_mission_participant(mission_id)
  );

create policy "participants can submit proof"
  on public.submissions
  for insert
  to authenticated
  with check (
    submitted_by = auth.uid()
    and public.is_mission_participant(mission_id)
    and exists (
      select 1
      from public.missions
      where missions.id = submissions.mission_id
        and missions.status = 'claimed'
        and missions.cancelled = false
    )
  );

create policy "submitters can update own proof while mission is claimed"
  on public.submissions
  for update
  to authenticated
  using (submitted_by = auth.uid())
  with check (
    submitted_by = auth.uid()
    and exists (
      select 1
      from public.missions
      where missions.id = submissions.mission_id
        and missions.status = 'claimed'
        and missions.cancelled = false
    )
  );

create policy "admins can manage submissions"
  on public.submissions
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "point logs are readable"
  on public.point_logs
  for select
  to authenticated
  using (true);

create policy "admins can manage point logs"
  on public.point_logs
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select, insert, update, delete on public.users to authenticated;
grant select, insert, update, delete on public.seasons to authenticated;
grant select, insert, update, delete on public.mission_templates to authenticated;
grant select, insert, update, delete on public.missions to authenticated;
grant select, insert, update, delete on public.mission_participants to authenticated;
grant select, insert, update, delete on public.submissions to authenticated;
grant select, insert, update, delete on public.point_logs to authenticated;
grant select, insert, update, delete on public.users to service_role;
grant select, insert, update, delete on public.seasons to service_role;
grant select, insert, update, delete on public.mission_templates to service_role;
grant select, insert, update, delete on public.missions to service_role;
grant select, insert, update, delete on public.mission_participants to service_role;
grant select, insert, update, delete on public.submissions to service_role;
grant select, insert, update, delete on public.point_logs to service_role;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_mission_participant(uuid) to authenticated;
grant execute on function public.is_admin() to service_role;
grant execute on function public.is_mission_participant(uuid) to service_role;

create or replace view public.leaderboard_view
with (security_invoker = true)
as
select
  users.id as user_id,
  users.name,
  users.avatar_url,
  coalesce(sum(point_logs.points), 0)::integer as total_points,
  count(distinct point_logs.mission_id)::integer as completed_missions,
  count(*) filter (where point_logs.role = 'owner')::integer as owner_count,
  count(point_logs.id)::integer as participation_count
from public.users
left join public.point_logs
  on point_logs.user_id = users.id
group by users.id, users.name, users.avatar_url;

grant usage on schema public to anon, authenticated;
grant select on public.leaderboard_view to authenticated;
grant usage on schema public to service_role;
grant select on public.leaderboard_view to service_role;
