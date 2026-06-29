-- Allow server-side service role actions to bypass RLS and perform mission state transitions.
-- Required for S3 claim/cancel flows that update missions.status from server actions.

grant usage on schema public to service_role;

grant select, insert, update, delete on public.users to service_role;
grant select, insert, update, delete on public.seasons to service_role;
grant select, insert, update, delete on public.mission_templates to service_role;
grant select, insert, update, delete on public.missions to service_role;
grant select, insert, update, delete on public.mission_participants to service_role;
grant select, insert, update, delete on public.submissions to service_role;
grant select, insert, update, delete on public.point_logs to service_role;

grant select on public.leaderboard_view to service_role;

grant execute on function public.is_admin() to service_role;
grant execute on function public.is_mission_participant(uuid) to service_role;
