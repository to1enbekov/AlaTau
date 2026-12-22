-- R-13 / T-26. Run as postgres on a migrated test database, in one transaction.
-- Use the actual moderator RPC and anon policy. A visible control guards against
-- false passes caused by an empty guest feed. No policy changes are needed.
begin;
set local lock_timeout = '2s';
set local statement_timeout = '15s';

do $test$
declare
  author_id uuid := gen_random_uuid();
  moderator_id uuid := gen_random_uuid();
  target uuid := gen_random_uuid();
  control_id uuid := gen_random_uuid();
begin
  insert into auth.users(id) values (author_id), (moderator_id);
  insert into public.moderators(user_id) values (moderator_id);
  insert into public.hazard_reports(id, kind, severity, lon, lat, description, status, expires_at)
    values (target, 'ice', 1, 10, 20, 'T-26', 'review', now() + interval '1 hour'),
           (control_id, 'ice', 1, 10, 20, 'T-26', 'new', now() + interval '1 hour');
  insert into public.report_authors(report_id, user_id) values (target, author_id), (control_id, author_id);

  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  set local role anon;
  if auth.uid() is not null or not exists (select from public.hazard_reports where id = control_id)
     or exists (select from public.hazard_reports where id = target)
  then raise exception 'T-26: guest visibility for review / active control failed'; end if;
  begin
    perform public.moderate(target, 'hidden');
    raise exception 'T-26: guest was allowed to moderate';
  exception
    when insufficient_privilege then null;
    when raise_exception then
      if sqlerrm <> 'forbidden' then raise; end if;
  end;
  reset role;

  perform set_config('request.jwt.claim.sub', moderator_id::text, true);
  perform set_config('request.jwt.claims', json_build_object('role','authenticated','sub',moderator_id)::text, true);
  set local role authenticated;
  if not exists (select from public.hazard_reports where id = target and status = 'review')
  then raise exception 'T-26: moderator cannot see pending report'; end if;
  perform public.moderate(target, 'hidden');
  if not exists (select from public.hazard_reports where id = target and status = 'hidden' and moderated)
  then raise exception 'T-26: moderation did not hide the selected report'; end if;
  reset role;

  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  set local role anon;
  if auth.uid() is not null or not exists (select from public.hazard_reports where id = control_id)
     or exists (select from public.hazard_reports where id = target)
  then raise exception 'T-26: guest visibility for hidden / active control failed'; end if;
  reset role;
end
$test$;

select 'T-26' as test_id, 'pass' as result, clock_timestamp() at time zone 'UTC' as checked_utc,
       'guest moderation denied, moderator review to hidden, guest exclusion at both states, visible active control' as checks;
rollback;
