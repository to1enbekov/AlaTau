create extension if not exists postgis with schema extensions;
set search_path=public,extensions;
create schema if not exists trail_private;
revoke all on schema trail_private from public;
grant usage on schema trail_private to authenticated,anon;

-- Limit the inherited marketplace policies. Telegram bindings are server-only.
alter table users alter column telegram_id drop not null;
drop policy public_users_view on users;
create policy own_profile on users for select to authenticated using (id=(select auth.uid()));
drop policy public_sellers_view on seller_profiles;
create policy own_seller on seller_profiles for select to authenticated using (user_id=(select auth.uid()));
revoke insert,update on users from anon,authenticated;
grant update(first_name,last_name,phone,username,avatar_url) on users to authenticated;
grant select on users,seller_profiles,trips,trip_items,payments,bookings,notifications,user_challenges,user_achievements to authenticated;
grant select on routes,guides,equipment,housing,transfers,achievements,challenges,reviews to authenticated,anon;
grant insert,update on trips,trip_items,reviews to authenticated;
grant insert on payments to authenticated;
grant update(is_read) on notifications to authenticated;
alter function recalc_rating() set search_path=public,pg_catalog;
create function trail_private.seller_trip(t uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.trip_items i join public.seller_profiles p on p.id=i.seller_id where i.trip_id=t and p.user_id=auth.uid())
$$;
drop policy trips_seller_view on trips;
create policy seller_trip on trips for select to authenticated using(trail_private.seller_trip(id));
create function trail_private.new_user() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.users(id) values(new.id) on conflict do nothing;
 return new;
end $$;
create trigger trail_user after insert on auth.users for each row execute function trail_private.new_user();
insert into users(id) select id from auth.users on conflict do nothing;

create table market_leads(id uuid primary key default gen_random_uuid(), user_id uuid references auth.users, created_at timestamptz default now());
create table moderators(user_id uuid primary key references auth.users on delete cascade);
create table hazard_types(id text primary key, ttl_hours int not null check(ttl_hours>0));
insert into hazard_types values ('avalanche',24),('rockfall',48),('water',18),('ice',36),('damage',504),('animals',12),('lost',12),('storm',3),('closed',168),('spring',720),('shelter',720),('signal',168),('offline',168);
create table user_reputation(user_id uuid primary key references auth.users on delete cascade, score int not null default 50 check(score between 0 and 100));
create table route_tracks(id text primary key,title text not null,geom geometry(LineString,4326) not null,source text not null);
create index track_gist on route_tracks using gist((geom::geography));
create table hazard_reports(
 id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users,
 kind text not null references hazard_types,severity int not null check(severity between 1 and 4),
 description text not null default '' check(length(description)<=600),photo text,altitude real,
 lon float8 not null check(abs(lon)<=180),lat float8 not null check(abs(lat)<=90),
 point geography(point,4326) generated always as (st_setsrid(st_makepoint(lon,lat),4326)::geography) stored,
 created_at timestamptz not null default now(), expires_at timestamptz not null,
 status text not null default 'new' check(status in ('new','confirmed','closed','hidden','expired','review')),
 confirmed_at timestamptz, trust int not null default 50,moderated boolean not null default false);
create index hazard_gist on hazard_reports using gist(point);
create index hazard_recent on hazard_reports(user_id,created_at);
create index hazard_expiry on hazard_reports(expires_at);
create table hazard_votes(report_id uuid references hazard_reports on delete cascade,user_id uuid references auth.users,present boolean not null,weight float not null,primary key(report_id,user_id));
create table official_alerts(id uuid primary key default gen_random_uuid(),message text not null check(length(message) between 1 and 300), expires_at timestamptz not null,created_at timestamptz default now());
create table groups(id uuid primary key default gen_random_uuid(),leader uuid not null default auth.uid() references auth.users,title text not null check(length(title) between 1 and 100),track text not null references route_tracks, starts_at timestamptz not null,deadline timestamptz not null,buffer_minutes int not null default 15 check(buffer_minutes between 0 and 180),threshold int not null default 300 check(threshold between 50 and 5000),returned_at timestamptz,stage int not null default 0,check(deadline>starts_at and deadline-starts_at<=interval '14 days'));
create table group_members(group_id uuid references groups on delete cascade,user_id uuid references auth.users on delete cascade, name text not null check(length(name) between 1 and 70),gear text[] not null default '{}',experience int default 1 check(experience between 0 and 2),primary key(group_id,user_id));
create index membership_user on group_members(user_id);
create table group_invites(group_id uuid primary key references groups on delete cascade,token uuid unique not null default gen_random_uuid());
create table group_checkpoints(id uuid primary key default gen_random_uuid(),group_id uuid not null references groups on delete cascade,title text not null,lon float8 not null,lat float8 not null,unique(id,group_id));
create table checkins(id uuid primary key default gen_random_uuid(),group_id uuid not null,checkpoint_id uuid not null,user_id uuid not null default auth.uid(),created_at timestamptz not null default now(),foreign key(group_id,user_id) references group_members,foreign key(checkpoint_id,group_id) references group_checkpoints(id,group_id),unique(checkpoint_id,user_id));
create table live_locations(group_id uuid not null,user_id uuid not null default auth.uid(),lon float8 not null check(abs(lon)<=180),lat float8 not null check(abs(lat)<=90),accuracy real,battery real,heading real,updated_at timestamptz not null default now(),primary key(group_id,user_id),foreign key(group_id,user_id) references group_members on delete cascade);
create table group_messages(id uuid primary key default gen_random_uuid(),group_id uuid not null,user_id uuid not null default auth.uid(),body text not null check(length(body) between 1 and 800),rally boolean not null default false,created_at timestamptz not null default now(),foreign key(group_id,user_id) references group_members);
create table sos_events(id uuid primary key default gen_random_uuid(),group_id uuid references groups,user_id uuid not null default auth.uid() references auth.users,kind text not null check(kind in ('injury','lost','weather','other')),lon float8 check(abs(lon)<=180),lat float8 check(abs(lat)<=90),altitude real,accuracy real,created_at timestamptz not null default now(),cancelled_at timestamptz,check ((lon is null)=(lat is null)));
create index sos_active on sos_events(user_id,group_id) where cancelled_at is null;
create table medical_info(user_id uuid primary key default auth.uid() references auth.users on delete cascade,blood text,allergies text);
create table emergency_contacts(id uuid primary key default gen_random_uuid(),user_id uuid not null default auth.uid() references auth.users on delete cascade,name text not null,phone text not null,contact_id uuid references auth.users,unique(user_id,phone));
create table push_subscriptions(id uuid primary key default gen_random_uuid(),user_id uuid not null default auth.uid() references auth.users on delete cascade,subscription jsonb not null,endpoint text unique not null);
create table ai_requests(id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users on delete cascade,created_at timestamptz default now(),key text not null,answer text);
create index ai_limit on ai_requests(user_id,created_at);
create table offline_packages(user_id uuid default auth.uid() references auth.users on delete cascade,track text references route_tracks,updated_at timestamptz default now(),bytes int,primary key(user_id,track));
create table deliveries(id bigint generated always as identity primary key,recipient uuid not null references auth.users,event_key text not null,body text not null,created_at timestamptz default now(),sent_at timestamptz,attempts int not null default 0,unique(recipient,event_key));
create table telegram_links(user_id uuid primary key references auth.users on delete cascade,telegram_id bigint unique not null);
create table contact_invites(id uuid primary key default gen_random_uuid(),contact uuid unique not null references emergency_contacts on delete cascade,expires_at timestamptz not null default now()+interval '24 hours');
create table hiking_preferences(user_id uuid primary key default auth.uid() references auth.users on delete cascade,experience int not null default 1 check(experience between 0 and 2),track text references route_tracks,telegram boolean default false);

do $$ declare t text;
begin
 foreach t in array string_to_array('moderators market_leads hazard_types user_reputation route_tracks hazard_reports hazard_votes official_alerts groups group_members group_invites group_checkpoints checkins live_locations group_messages sos_events medical_info emergency_contacts push_subscriptions ai_requests offline_packages deliveries telegram_links contact_invites hiking_preferences',' ') loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant all on public.%I to service_role',t);
 end loop;
 foreach t in array string_to_array('groups group_members group_checkpoints checkins live_locations group_messages sos_events hazard_reports official_alerts',' ') loop
 execute format('alter publication supabase_realtime add table public.%I',t);
 end loop;
end $$;
create function trail_private.is_mod() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.moderators where user_id=auth.uid())
$$;
create function trail_private.member(g uuid,active boolean default false) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.group_members m join public.groups h on h.id=m.group_id where m.group_id=g and m.user_id=auth.uid() and (not active or (h.returned_at is null and now() between h.starts_at and h.deadline+interval '12 hours')))
$$;
create function trail_private.leads(g uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.groups where id=g and leader=auth.uid() and returned_at is null)
$$;
grant select on hazard_types,route_tracks,hazard_reports,official_alerts to anon,authenticated;
create policy types on hazard_types for select using(true);
create policy tracks on route_tracks for select using(true);
create policy alerts on official_alerts for select using(expires_at>now());
create policy visible on hazard_reports for select using((status in ('new','confirmed') and expires_at>now()) or trail_private.is_mod());
grant select on moderators,user_reputation,groups,group_members,group_invites,group_checkpoints,checkins,live_locations,group_messages,sos_events,medical_info,emergency_contacts,push_subscriptions,offline_packages,hiking_preferences,contact_invites to authenticated;
create policy moderator on moderators for select to authenticated using(user_id=auth.uid());
create policy reputation on user_reputation for select to authenticated using(user_id=auth.uid());
create policy trips on groups for select to authenticated using(trail_private.member(id) or trail_private.is_mod());
create policy invites on group_invites for select to authenticated using(trail_private.leads(group_id));
create policy members on group_members for select to authenticated using(trail_private.member(group_id));
create policy checkpoints on group_checkpoints for select to authenticated using(trail_private.member(group_id));
create policy arrivals on checkins for select to authenticated using(trail_private.member(group_id));
create policy chat on group_messages for select to authenticated using(trail_private.member(group_id));
create policy locations on live_locations for select to authenticated using(trail_private.member(group_id,true) and updated_at>now()-interval '15 min');
create policy sos on sos_events for select to authenticated using(user_id=auth.uid() or trail_private.member(group_id,true) or (trail_private.is_mod() and cancelled_at is null));
create policy medical on medical_info for select to authenticated using(user_id=auth.uid() or exists(select 1 from sos_events s where s.user_id=medical_info.user_id and s.cancelled_at is null and s.created_at>now()-interval '12 hours' and trail_private.member(s.group_id,true)));
create policy contacts on emergency_contacts for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy invite_contact on contact_invites for all to authenticated using(exists(select 1 from emergency_contacts where id=contact and user_id=auth.uid())) with check(exists(select 1 from emergency_contacts where id=contact and user_id=auth.uid()));
create policy private_med on medical_info for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy private_push on push_subscriptions for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy packages on offline_packages for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy prefs on hiking_preferences for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
grant insert,update,delete on medical_info,push_subscriptions,offline_packages,hiking_preferences to authenticated;
grant insert(name,phone),delete on emergency_contacts to authenticated;
grant insert(contact),delete on contact_invites to authenticated;
grant insert on market_leads,official_alerts,group_checkpoints,checkins,group_messages,sos_events,live_locations to authenticated;
grant update on live_locations to authenticated;
grant delete on live_locations to authenticated;
grant update(gear,experience) on group_members to authenticated;
grant update(threshold,returned_at) on groups to authenticated;
grant update(cancelled_at) on sos_events to authenticated;
create policy lead on market_leads for insert to authenticated with check(user_id=auth.uid());
create policy broadcast on official_alerts for insert to authenticated with check(trail_private.is_mod());
create policy finish on groups for update to authenticated using(leader=auth.uid() and returned_at is null) with check(leader=auth.uid());
create policy gear on group_members for update to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy checkpoint on group_checkpoints for insert to authenticated with check(trail_private.leads(group_id));
create policy arrive on checkins for insert to authenticated with check(user_id=auth.uid() and trail_private.member(group_id,true));
create policy chat_add on group_messages for insert to authenticated with check(user_id=auth.uid() and trail_private.member(group_id) and (not rally or trail_private.leads(group_id)));
create policy gps_send on live_locations for insert to authenticated with check(user_id=auth.uid() and trail_private.member(group_id,true) and updated_at between now()-interval '2 minutes' and now()+interval '1 minute');
create policy gps_refresh on live_locations for update to authenticated using(user_id=auth.uid() and trail_private.member(group_id,true)) with check(user_id=auth.uid() and trail_private.member(group_id,true) and updated_at between now()-interval '2 minutes' and now()+interval '1 minute');
create policy gps_stop on live_locations for delete to authenticated using(user_id=auth.uid());
create policy sos_add on sos_events for insert to authenticated with check(user_id=auth.uid() and cancelled_at is null and (group_id is null or trail_private.member(group_id,true)));
create policy sos_stop on sos_events for update to authenticated using(user_id=auth.uid() and cancelled_at is null) with check(user_id=auth.uid() and cancelled_at is not null);

-- Privileged transactions live in a non-exposed schema. Public RPCs use the caller's permissions.
create function trail_private.start_hike(title text,track text,starts timestamptz,deadline timestamptz,threshold int,buffer int,display_name text) returns uuid language plpgsql security definer set search_path=public,extensions,pg_temp as $$
declare gid uuid;
begin
 if auth.uid() is null or deadline<now() then raise exception 'invalid session or return time'; end if;
 insert into groups(title,track,starts_at,deadline,threshold,buffer_minutes) values($1,$2,$3,$4,$5,$6) returning id into gid;
 insert into group_members(group_id,user_id,name) values(gid,auth.uid(),display_name);
 insert into group_invites(group_id) values(gid);
 insert into group_checkpoints(group_id,title,lon,lat)
 select gid,c.label,st_x(p),st_y(p) from route_tracks t cross join (values(0.5,'½'),(1.0,'Финиш')) c(frac,label) cross join lateral st_lineinterpolatepoint(t.geom,c.frac::float8) p where t.id=$2;
 return gid;
end $$;
create function trail_private.join_hike(code uuid,display_name text) returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare gid uuid;
begin
 select h.id into strict gid from group_invites i join groups h on h.id=i.group_id where i.token=code and h.returned_at is null and h.deadline>now();
 if auth.uid() is null then raise exception 'login required'; end if;
 insert into group_members(group_id,user_id,name) values(gid,auth.uid(),display_name) on conflict do nothing;
 return gid;
end $$;
create function trail_private.accept_contact(code uuid) returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
declare cid uuid;
begin
 if auth.uid() is null then return false; end if;
 delete from contact_invites where id=code and expires_at>now() returning contact into cid;
 update emergency_contacts set contact_id=auth.uid() where id=cid and user_id<>auth.uid() and contact_id is null;
 return found;
end $$;
create function trail_private.report(payload jsonb) returns uuid language plpgsql security definer set search_path=public,extensions,pg_temp as $$
declare uid uuid:=auth.uid(); rid uuid:=(payload->>'id')::uuid; k text:=payload->>'kind'; x float8:=(payload->>'lon')::float8; y float8:=(payload->>'lat')::float8; captured timestamptz:=(payload->>'created_at')::timestamptz; expiry timestamptz; other uuid; pic text:=payload->>'photo';
begin
 if uid is null then raise exception 'login';end if;
 perform pg_advisory_xact_lock(hashtext(uid::text));
 if exists(select 1 from hazard_reports where id=rid and user_id=uid) then return rid;end if;
 if (select count(*) from hazard_reports where user_id=uid and created_at>now()-interval '10 minutes')>=5 then raise exception 'rate limit';end if;
 if not coalesce(st_dwithin(st_point(x,y,4326)::geography,st_point((payload->>'gpsLon')::float8,(payload->>'gpsLat')::float8,4326)::geography,500),false) then raise exception 'outside radius';end if;
 if pic is not null and pic<>uid::text||'/'||rid::text||'.jpg' then raise exception 'invalid photo';end if;
 select captured+ttl_hours*interval '1 hour' into expiry from hazard_types where id=k;
 if captured>now()+interval '2 minutes' or expiry<=now() then raise exception 'invalid time';end if;
 select id into other from hazard_reports where kind=k and expires_at>now() and status in('new','confirmed') and st_dwithin(point,st_point(x,y,4326)::geography,60) and created_at>now()-interval '1 hour' and severity >= (payload->>'severity')::int order by created_at desc limit 1;
 if other is not null then return other; end if;
 insert into hazard_reports(id,kind,severity,description,lon,lat,altitude,photo,created_at,expires_at,trust,status)
 values(rid,k,(payload->>'severity')::int,coalesce(payload->>'description',''),x,y,(payload->>'altitude')::real,pic,captured,expiry,coalesce((select score from user_reputation where user_id=uid),50),
 case when pic is not null or (payload->>'description')~*'https?://|t\.me/|казино|casino|спам' then 'review' else 'new' end);
 return rid;
end $$;
create function trail_private.vote(rid uuid,yes boolean,x float8,y float8) returns text language plpgsql security definer set search_path=public,extensions,pg_temp as $$
declare r hazard_reports;v float;target text;
begin
 select * into strict r from hazard_reports where id=rid and expires_at>now() and status in ('new','confirmed') and not moderated for update;
 if auth.uid() is null or r.user_id=auth.uid() or not coalesce(st_dwithin(r.point,st_point(x,y,4326)::geography,500),false) then raise exception 'invalid voter'; end if;
 insert into hazard_votes values(rid,auth.uid(),yes,0.5+coalesce((select score from user_reputation where user_id=auth.uid()),50)/100.0);
 select sum(case when present then weight else -weight end) into v from hazard_votes where report_id=rid;
 target:=case when v>=2 then 'confirmed' when v<=-2 then 'closed' else r.status end;
 if target<>r.status then
 update hazard_reports set status=target,confirmed_at=case when target='confirmed' then now() else confirmed_at end where id=rid;
 insert into user_reputation values(r.user_id,50) on conflict do nothing;
 update user_reputation set score=greatest(0,least(100,score+case when target='confirmed' then 3 else -5 end)) where user_id=r.user_id;
 end if;
 return target;
end $$;
create function trail_private.moderate(rid uuid,verdict text) returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if not trail_private.is_mod() or verdict not in ('hidden','confirmed') then raise exception 'forbidden';end if;
 update hazard_reports set status=verdict,moderated=true,confirmed_at=case when verdict='confirmed' then coalesce(confirmed_at,now()) else confirmed_at end where id=rid;
end $$;
create function public.reports_near(x float8,y float8,meters int default 5000) returns setof hazard_reports language sql stable set search_path=public,extensions as $$
 select * from hazard_reports where st_dwithin(point,st_point(x,y,4326)::geography,least(meters,100000)) order by created_at desc limit 250
$$;
create function public.reports_along(track text) returns setof hazard_reports language sql stable set search_path=public,extensions as $$
 select h.* from hazard_reports h join route_tracks r on r.id=track where st_dwithin(h.point,r.geom::geography,300)
$$;
create function public.separation(gid uuid) returns table(user_id uuid,from_leader float8,from_track float8) language sql stable set search_path=public,extensions as $$
 select l.user_id, st_distance(st_point(l.lon,l.lat,4326)::geography,st_point(a.lon,a.lat,4326)::geography),
 st_distance(st_point(l.lon,l.lat,4326)::geography,r.geom::geography) from live_locations l join groups g on g.id=l.group_id
 join route_tracks r on r.id=g.track left join live_locations a on a.group_id=g.id and a.user_id=g.leader where g.id=gid
$$;

create function trail_private.maintenance() returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare h groups;next_stage int;info text;
begin
 update hazard_reports set status='expired' where expires_at<=now() and status in ('new','confirmed','review');
 delete from live_locations l using groups g where l.group_id=g.id and (l.updated_at<now()-interval '15 minutes' or g.returned_at is not null or g.deadline+interval '12 hours'<now());
 delete from deliveries where created_at<now()-interval '24 hours';
 delete from ai_requests where created_at<now()-interval '1 day';
 for h in select * from groups where returned_at is null and stage<2 and now()>deadline+(buffer_minutes+stage*15)*interval '1 minute' and now()<deadline+interval '12 hours' for update skip locked loop
 next_stage:=h.stage+1;
 info:='AlaTau · Нет отметки о возвращении. '||h.title||' · '||h.track||coalesce((select ' · '||lat||', '||lon||' ('||updated_at||')' from live_locations where group_id=h.id order by updated_at desc limit 1),' · GPS нет');
 insert into deliveries(recipient,event_key,body)
 select distinct case when next_stage=1 then m.user_id else e.contact_id end,h.id||':late:'||next_stage,info from group_members m left join emergency_contacts e on e.user_id=m.user_id where m.group_id=h.id and (next_stage=1 or e.contact_id is not null) on conflict do nothing;
 update groups set stage=next_stage where id=h.id;
 end loop;
end $$;
create function trail_private.close_hike() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if new.returned_at is not null then
 delete from live_locations where group_id=new.id;
 delete from deliveries where event_key like new.id||':late:%' and sent_at is null;
 end if;return new;
end $$;
create trigger close_hike after update of returned_at on groups for each row execute function trail_private.close_hike();
create function public.run_safety_checks() returns void language sql set search_path='' as $$select trail_private.maintenance()$$;
revoke all on function public.run_safety_checks() from public,anon,authenticated;
grant usage on schema trail_private to service_role;
grant execute on function public.run_safety_checks() to service_role;
revoke execute on all functions in schema trail_private from public,anon,authenticated;
grant execute on function trail_private.maintenance() to service_role;
grant execute on function trail_private.is_mod() to anon,authenticated;
grant execute on function trail_private.member(uuid,boolean),trail_private.leads(uuid),trail_private.seller_trip(uuid) to authenticated;
do $$ declare f record;
begin
 for f in select p.proname n,pg_get_function_arguments(p.oid) args,pg_get_function_identity_arguments(p.oid) signature,pg_get_function_result(p.oid) res,(select string_agg('$'||i,',') from generate_series(1,p.pronargs)i) params from pg_proc p where p.pronamespace='trail_private'::regnamespace and p.proname in ('start_hike','join_hike','accept_contact','report','vote','moderate') loop
 execute format('create function public.%I(%s) returns %s language sql set search_path='''' as %L',f.n,f.args,f.res,format('select trail_private.%I(%s)',f.n,f.params));
 execute format('revoke all on function public.%I(%s) from public,anon',f.n,f.signature);
 execute format('grant execute on function public.%I(%s),trail_private.%I(%s) to authenticated',f.n,f.signature,f.n,f.signature);
 end loop;
end $$;
reset search_path;
