-- Privacy: anonymous hazard reports, account deletion, a status link for relatives.

-- 1 · The author of a public report is known to the database only. The column is moved out of the
--     table, not revoked, so that released APKs with `select *` keep loading reports.
create table public.report_authors (
  report_id uuid primary key references public.hazard_reports on delete cascade,
  user_id uuid not null references auth.users on delete cascade
);
create index report_authors_user on public.report_authors (user_id);
alter table public.report_authors enable row level security;
revoke all on public.report_authors from public, anon, authenticated;
grant all on public.report_authors to service_role;
insert into public.report_authors (report_id, user_id) select id, user_id from public.hazard_reports;

create function trail_private.owns_report(rid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.report_authors where report_id = rid and user_id = (select auth.uid()))
$$;
revoke all on function trail_private.owns_report(uuid) from public;
grant execute on function trail_private.owns_report(uuid) to anon, authenticated, service_role;

alter policy visible on public.hazard_reports to anon, authenticated using (
  (status in ('new', 'confirmed') and expires_at > now())
  or (status = 'review' and trail_private.owns_report(id))
  or (select trail_private.is_mod())
);
alter table public.hazard_reports drop column user_id;

-- Read by the client as a computed field: select=*,mine
create function public.mine(r public.hazard_reports) returns boolean
language sql stable set search_path = '' as $$ select trail_private.owns_report(r.id) $$;
revoke all on function public.mine(public.hazard_reports) from public;
grant execute on function public.mine(public.hazard_reports) to anon, authenticated, service_role;

create function trail_private.active_authors() returns integer
language sql stable security definer set search_path = '' as $$
  select case when trail_private.is_mod() then (
    select count(distinct a.user_id)::integer from public.report_authors a
    join public.hazard_reports r on r.id = a.report_id where r.created_at > now() - interval '30 days'
  ) end
$$;
create function public.active_authors() returns integer
language sql stable set search_path = '' as $$ select trail_private.active_authors() $$;
revoke all on function public.active_authors(), trail_private.active_authors() from public, anon;
grant execute on function public.active_authors(), trail_private.active_authors() to authenticated;

-- A photo path used to start with the author's id. New clients upload to r/<report>.jpg,
-- and storage remembers the owner. The old path stays valid for released APKs.
drop policy trail_upload on storage.objects;
create policy trail_upload on storage.objects for insert to authenticated with check (
  bucket_id = 'hazards' and (split_part(name, '/', 1) = (select auth.uid())::text
    or name ~ '^r/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.jpg$')
);
drop policy trail_read on storage.objects;
create policy trail_read on storage.objects for select using (
  bucket_id = 'hazards' and (split_part(name, '/', 1) = (select auth.uid())::text
    or owner_id = (select auth.uid())::text
    or exists (select 1 from public.hazard_reports r where r.photo = objects.name))
);

create or replace function trail_private.report(payload jsonb) returns uuid
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare
  uid uuid := auth.uid(); rid uuid := (payload->>'id')::uuid; k text := payload->>'kind';
  x float8 := (payload->>'lon')::float8; y float8 := (payload->>'lat')::float8;
  gx float8 := (payload->>'gpsLon')::float8; gy float8 := (payload->>'gpsLat')::float8;
  captured timestamptz := (payload->>'created_at')::timestamptz; pic text := payload->>'photo';
  distant boolean; expiry timestamptz; other uuid;
begin
  if uid is null then raise exception 'login'; end if;
  perform pg_advisory_xact_lock(hashtext(uid::text));
  if exists (select 1 from report_authors where report_id = rid and user_id = uid) then return rid; end if;
  if (select count(*) from report_authors a join hazard_reports r on r.id = a.report_id
      where a.user_id = uid and r.created_at > now() - interval '10 minutes') >= 5
    then raise exception 'rate limit'; end if;
  if not coalesce(x between -180 and 180 and y between -90 and 90
    and gx between -180 and 180 and gy between -90 and 90, false) then raise exception 'invalid location'; end if;
  distant := not st_dwithin(st_point(x, y, 4326)::geography, st_point(gx, gy, 4326)::geography, 500);
  if pic is not null and pic <> uid || '/' || rid || '.jpg' and not (
    pic = 'r/' || rid || '.jpg' and exists (select 1 from storage.objects
      where bucket_id = 'hazards' and name = pic and owner_id = uid::text)
  ) then raise exception 'invalid photo'; end if;
  select captured + ttl_hours * interval '1 hour' into expiry from hazard_types where id = k;
  if captured > now() + interval '2 minutes' or expiry <= now() then raise exception 'invalid time'; end if;
  select id into other from hazard_reports
  where kind = k and (distant or not is_remote) and expires_at > now() and status in ('new', 'confirmed')
    and st_dwithin(point, st_point(x, y, 4326)::geography, 60) and created_at > now() - interval '1 hour'
    and severity >= (payload->>'severity')::int
  order by created_at desc limit 1;
  if other is not null then return other; end if;
  insert into hazard_reports (id, kind, severity, description, lon, lat, altitude, photo, created_at, expires_at, trust, is_remote, status)
  values (rid, k, (payload->>'severity')::int, coalesce(payload->>'description', ''), x, y,
    (payload->>'altitude')::real, pic, captured, expiry,
    coalesce((select score from user_reputation where user_id = uid), 50), distant,
    case when pic is not null or (payload->>'description') ~* 'https?://|t\.me/|казино|casino|спам' then 'review' else 'new' end);
  insert into report_authors (report_id, user_id) values (rid, uid);
  return rid;
end $$;

create or replace function trail_private.vote(rid uuid, yes boolean, x float8, y float8) returns text
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare r hazard_reports; v float; target text; author uuid;
begin
  select * into strict r from hazard_reports
  where id = rid and expires_at > now() and status in ('new', 'confirmed') and not moderated for update;
  select user_id into author from report_authors where report_id = rid;
  if auth.uid() is null or author is not distinct from auth.uid()
    or not coalesce(st_dwithin(r.point, st_point(x, y, 4326)::geography, 500), false)
    then raise exception 'invalid voter'; end if;
  insert into hazard_votes values (rid, auth.uid(), yes,
    0.5 + coalesce((select score from user_reputation where user_id = auth.uid()), 50) / 100.0);
  select sum(case when present then weight else -weight end) into v from hazard_votes where report_id = rid;
  target := case when v >= 1 then 'confirmed' when v <= -2 then 'closed' else r.status end;
  if target <> r.status then
    update hazard_reports set status = target,
      confirmed_at = case when target = 'confirmed' then now() else confirmed_at end where id = rid;
    -- A report outlives a deleted account. There is no reputation to change then.
    if author is not null then
      insert into user_reputation values (author, 50) on conflict do nothing;
      update user_reputation set score = greatest(0, least(100, score + case
        when target = 'confirmed' then (case when r.is_remote then 1 else 3 end)
        else (case when r.is_remote then -2 else -5 end) end)) where user_id = author;
    end if;
  end if;
  return target;
end $$;

create or replace function trail_private.warn_route() returns trigger
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare author uuid;
begin
  if new.severity >= 3 and new.status in ('new', 'confirmed') and new.expires_at > now() then
    -- On insert the author row does not exist yet, but the author is the caller.
    if tg_op = 'INSERT' then author := auth.uid();
    else select user_id into author from report_authors where report_id = new.id; end if;
    insert into deliveries (recipient, event_key, body)
    select distinct p.user_id, new.id || ':danger',
      'AlaTau · ' || r.title || ' · ' || new.kind || ' · ' || new.lat || ', ' || new.lon
    from (
      select user_id, track from hiking_preferences
      union select m.user_id, g.track from group_members m join groups g on m.group_id = g.id
        where g.returned_at is null and g.deadline > now()
    ) p join route_tracks r on r.id = p.track
    where st_dwithin(new.point, r.geom::geography, 300) and p.user_id is distinct from author
    on conflict do nothing;
  end if;
  return new;
end $$;

-- 2 · Account deletion. Called only by the `account` Edge Function, which checks the session
--     and removes photos through the Storage API between the two steps.
create function trail_private.account_block(account uuid) returns text
language sql stable security definer set search_path = '' as $$
  select case
    when exists (select 1 from public.sos_events where user_id = account and cancelled_at is null) then 'sos'
    when exists (select 1 from public.groups where leader = account and returned_at is null) then 'hike'
  end
$$;
create function trail_private.account_files(account uuid) returns setof text
language plpgsql stable security definer set search_path = '' as $$
declare reason text := trail_private.account_block(account);
begin
  if reason is not null then raise exception 'blocked:%', reason; end if;
  return query select o.name::text from storage.objects o
    where o.bucket_id = 'hazards' and (o.owner_id = account::text or split_part(o.name, '/', 1) = account::text);
end $$;
create function trail_private.erase_account(account uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare reason text; solo uuid[];
begin
  perform pg_advisory_xact_lock(hashtext(account::text));
  reason := trail_private.account_block(account);
  if reason is not null then raise exception 'blocked:%', reason; end if;

  -- Reports stay for other hikers until they expire, without the photo and the author.
  update public.hazard_reports set photo = null
  where photo is not null and id in (select report_id from public.report_authors where user_id = account);
  delete from public.hazard_votes where user_id = account;

  -- A finished hike with other people stays in their history. Its closed record needs some leader.
  delete from public.hike_returns where group_id in (select id from public.groups where leader = account);
  solo := array(select g.id from public.groups g where g.leader = account and not exists (
    select 1 from public.group_members m where m.group_id = g.id and m.user_id <> account));
  update public.sos_events set group_id = null where group_id = any (solo);
  delete from public.groups where id = any (solo);
  update public.groups g set leader = (
    select m.user_id from public.group_members m
    where m.group_id = g.id and m.user_id <> account order by m.user_id limit 1
  ) where g.leader = account;
  delete from public.sos_events where user_id = account;

  update public.emergency_contacts set contact_id = null where contact_id = account;
  delete from public.deliveries where recipient = account;
  delete from public.market_leads where user_id = account;

  -- Training catalog.
  delete from public.payments where user_id = account
    or trip_id in (select id from public.trips where user_id = account);
  delete from public.bookings where user_id = account or trip_item_id in (
    select i.id from public.trip_items i join public.trips t on t.id = i.trip_id where t.user_id = account);
  delete from public.reviews where user_id = account
    or trip_id in (select id from public.trips where user_id = account);
  update public.bookings set seller_id = null
  where seller_id in (select id from public.seller_profiles where user_id = account);
  update public.trip_items set seller_id = null
  where seller_id in (select id from public.seller_profiles where user_id = account);
  delete from public.users where id = account;

  -- Medical card, contacts, memberships, positions, messages and subscriptions follow by foreign key.
  delete from auth.users where id = account;
end $$;
create function public.account_files(account uuid) returns setof text
language sql stable set search_path = '' as $$ select trail_private.account_files(account) $$;
create function public.erase_account(account uuid) returns void
language sql set search_path = '' as $$ select trail_private.erase_account(account) $$;
revoke all on function public.account_files(uuid), public.erase_account(uuid), trail_private.account_block(uuid),
  trail_private.account_files(uuid), trail_private.erase_account(uuid) from public, anon, authenticated;
grant execute on function public.account_files(uuid), public.erase_account(uuid),
  trail_private.account_files(uuid), trail_private.erase_account(uuid) to service_role;

-- 3 · A link for relatives. It shows the state of one member's hike and never a position.
create table public.hike_watch (
  group_id uuid not null,
  user_id uuid not null default auth.uid(),
  token uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now(),
  primary key (group_id, user_id),
  foreign key (group_id, user_id) references public.group_members on delete cascade
);
alter table public.hike_watch enable row level security;
revoke all on public.hike_watch from public, anon, authenticated;
grant select, insert (group_id), delete on public.hike_watch to authenticated;
grant all on public.hike_watch to service_role;
create policy own_link on public.hike_watch for select to authenticated using (user_id = (select auth.uid()));
create policy make_link on public.hike_watch for insert to authenticated with check (
  user_id = (select auth.uid()) and trail_private.member(group_id) and exists (
    select 1 from public.groups g where g.id = group_id and g.returned_at is null
      and g.deadline + interval '12 hours' > now())
);
create policy drop_link on public.hike_watch for delete to authenticated using (user_id = (select auth.uid()));

create function trail_private.hike_status(code uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'title', g.title, 'track', g.track, 'name', m.name,
    'starts_at', g.starts_at, 'deadline', g.deadline, 'returned_at', g.returned_at,
    'state', case
      when exists (select 1 from public.sos_events s where s.user_id = w.user_id and s.cancelled_at is null
        and s.created_at > now() - interval '3 days') then 'sos'
      when g.returned_at is not null then 'returned'
      when now() < g.starts_at then 'planned'
      when now() > g.deadline + g.buffer_minutes * interval '1 minute' then 'late'
      else 'active' end,
    'passed', (select count(*) from public.checkins c where c.group_id = g.id and c.user_id = w.user_id),
    'total', (select count(*) from public.group_checkpoints p where p.group_id = g.id),
    'seen', greatest(
      (select max(c.created_at) from public.checkins c where c.group_id = g.id and c.user_id = w.user_id),
      (select max(c.created_at) from public.group_messages c where c.group_id = g.id and c.user_id = w.user_id),
      (select l.updated_at from public.live_locations l where l.group_id = g.id and l.user_id = w.user_id))
  )
  from public.hike_watch w
  join public.groups g on g.id = w.group_id
  join public.group_members m on m.group_id = w.group_id and m.user_id = w.user_id
  where w.token = code and coalesce(g.returned_at + interval '24 hours', g.deadline + interval '3 days') > now()
$$;
create function public.hike_status(code uuid) returns jsonb
language sql stable set search_path = '' as $$ select trail_private.hike_status(code) $$;
revoke all on function public.hike_status(uuid), trail_private.hike_status(uuid) from public;
grant execute on function public.hike_status(uuid), trail_private.hike_status(uuid) to anon, authenticated;

create function trail_private.expire_links() returns void
language sql security definer set search_path = '' as $$
  delete from public.hike_watch w using public.groups g
  where g.id = w.group_id and coalesce(g.returned_at + interval '24 hours', g.deadline + interval '3 days') < now()
$$;
revoke all on function trail_private.expire_links() from public, anon, authenticated;
grant execute on function trail_private.expire_links() to service_role;
create or replace function public.run_safety_checks() returns void
language plpgsql set search_path = '' as $$
begin
  perform trail_private.maintenance();
  perform trail_private.group_warnings();
  perform trail_private.expire_links();
end $$;
revoke all on function public.run_safety_checks() from public, anon, authenticated;
grant execute on function public.run_safety_checks() to service_role;
