-- R-16 / T-31. Run the entire file as postgres on a migrated test database.
-- now() is fixed for the transaction. Move only these groups' deadlines.
-- No worker can see the uncommitted queue. The final rollback also undoes
-- maintenance housekeeping. A failed check aborts the transaction.
begin;
set local lock_timeout = '2s';
set local statement_timeout = '15s';

do $test$
declare
  lead_id uuid := gen_random_uuid();
  member_id uuid := gen_random_uuid();
  contact_a uuid := gen_random_uuid();
  contact_b uuid := gen_random_uuid();
  hike uuid := gen_random_uuid();
  early uuid := gen_random_uuid();
  midway uuid := gen_random_uuid();
  hikes uuid[] := array[hike, early, midway];
  track_id text := 'test-' || hike;
  first_key text := hike || ':late:1';
  second_key text := hike || ':late:2';
  reserve interval := interval '7 minutes';
begin
  insert into auth.users(id) values (lead_id), (member_id), (contact_a), (contact_b);
  insert into public.route_tracks(id, title, geom, source)
    values (track_id, 'T-31', extensions.st_geomfromtext('LINESTRING(10 20,10.01 20.01)',4326), 'synthetic');
  insert into public.groups(id, leader, title, track, starts_at, deadline, buffer_minutes)
    select gid, lead_id, 'T-31', track_id, now() - interval '2 hours', now() - reserve + interval '1 second', 7
    from unnest(hikes) gid;
  insert into public.group_members(group_id, user_id, name)
    select gid, uid, label from unnest(hikes) gid
    cross join (values (lead_id, 'Leader'), (member_id, 'Member')) m(uid, label);
  -- The shared contact must receive only one entry. An unlinked phone cannot receive push.
  insert into public.emergency_contacts(user_id, name, phone, contact_id) values
    (lead_id, 'Shared', 'test-a', contact_a), (member_id, 'Shared', 'test-a', contact_a),
    (member_id, 'Other', 'test-b', contact_b), (lead_id, 'Unlinked', 'test-c', null);

  perform set_config('request.jwt.claim.sub', lead_id::text, true);
  set local role authenticated;
  update public.groups set returned_at = now() where id = early;
  if not found then raise exception 'T-31: leader could not close before escalation'; end if;
  reset role;

  -- One second before and exactly at the first threshold, the strict comparison is still false.
  for i in 1..2 loop
    perform trail_private.maintenance();
    if exists (select from public.groups where id = any(hikes) and stage <> 0)
       or exists (select from public.deliveries where recipient in (lead_id, member_id, contact_a, contact_b))
    then raise exception 'T-31: premature member notification at check %', i; end if;
    update public.groups set deadline = now() - reserve where id = any(hikes);
  end loop;

  update public.groups set deadline = now() - reserve - interval '1 second' where id = any(hikes);
  perform trail_private.maintenance();
  perform trail_private.maintenance();
  if (select count(*) from public.groups where id in (hike, midway) and stage = 1) <> 2
     or (select count(*) from public.deliveries where event_key = first_key and sent_at is null
           and recipient in (lead_id, member_id)) <> 2
     or (select count(*) from public.deliveries where event_key = midway || ':late:1') <> 2
     or (select count(*) from public.deliveries where recipient in (lead_id, member_id, contact_a, contact_b)) <> 4
  then raise exception 'T-31: stage 1 recipient set, count or retry failed'; end if;

  set local role authenticated;
  update public.groups set returned_at = now() where id = midway;
  if not found then raise exception 'T-31: leader could not close after stage 1'; end if;
  reset role;

  -- Check 14:59 and exactly 15:00 after deadline + reserve.
  for i in 0..1 loop
    update public.groups set deadline = now() - reserve - interval '14 minutes 59 seconds'
      - i * interval '1 second' where id = any(hikes);
    perform trail_private.maintenance();
    if (select stage from public.groups where id = hike) is distinct from 1
       or (select count(*) from public.deliveries where event_key = first_key) <> 2
       or (select count(*) from public.deliveries where recipient in (lead_id, member_id, contact_a, contact_b)) <> 2
    then raise exception 'T-31: premature contact notification or incomplete cancellation'; end if;
  end loop;

  update public.groups set deadline = now() - reserve - interval '15 minutes 1 second' where id = any(hikes);
  perform trail_private.maintenance();
  perform trail_private.maintenance();
  if (select stage from public.groups where id = hike) is distinct from 2
     or (select stage from public.groups where id = early) is distinct from 0
     or (select stage from public.groups where id = midway) is distinct from 1
     or (select count(*) from public.deliveries where event_key = second_key and sent_at is null
           and recipient in (contact_a, contact_b)) <> 2
     or (select count(*) from public.deliveries where event_key = first_key) <> 2
     or (select count(*) from public.deliveries where recipient in (lead_id, member_id, contact_a, contact_b)) <> 4
  then raise exception 'T-31: stage 2 recipients, deduplication or return suppression failed'; end if;

  -- Mark a single row as sent locally. No dispatcher or external provider is called.
  update public.deliveries set sent_at = now() where event_key = first_key and recipient = lead_id;
  set local role authenticated;
  update public.groups set returned_at = now() where id = hike;
  if not found then raise exception 'T-31: leader could not close after stage 2'; end if;
  reset role;
  perform trail_private.maintenance();
  if (select count(*) from public.deliveries where recipient in (lead_id, member_id, contact_a, contact_b)) <> 1
     or not exists (select from public.deliveries where event_key = first_key and recipient = lead_id and sent_at is not null)
  then raise exception 'T-31: pending rows survived or sent history was lost'; end if;
end
$test$;

select 'T-31' as test_id, 'pass' as result, clock_timestamp() at time zone 'UTC' as checked_utc,
       'members, linked contacts, thresholds, retries, return before/between/after stages, sent history' as checks;
rollback;
