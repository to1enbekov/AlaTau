-- Only the report RPC determines the origin. Do not persist the reporter's GPS.
alter table public.hazard_reports add column is_remote boolean not null default false;
revoke insert,update,delete on public.hazard_reports from anon,authenticated;
alter policy visible on public.hazard_reports to anon,authenticated using (
  (status in ('new','confirmed') and expires_at>now())
  or (status='review' and user_id=(select auth.uid())) or (select trail_private.is_mod())
);
create or replace function trail_private.report(payload jsonb) returns uuid language plpgsql security definer set search_path=public,extensions,pg_temp as $$
declare distant boolean; gx float8:=(payload->>'gpsLon')::float8; gy float8:=(payload->>'gpsLat')::float8; uid uuid:=auth.uid(); rid uuid:=(payload->>'id')::uuid; k text:=payload->>'kind'; x float8:=(payload->>'lon')::float8; y float8:=(payload->>'lat')::float8; captured timestamptz:=(payload->>'created_at')::timestamptz; expiry timestamptz; other uuid; pic text:=payload->>'photo';
begin
 if uid is null then raise exception 'login';end if;
 perform pg_advisory_xact_lock(hashtext(uid::text));
 if exists(select 1 from hazard_reports where id=rid and user_id=uid) then return rid;end if;
 if (select count(*) from hazard_reports where user_id=uid and created_at>now()-interval '10 minutes')>=5 then raise exception 'rate limit';end if;
 if not coalesce(x between -180 and 180 and y between -90 and 90 and gx between -180 and 180 and gy between -90 and 90,false) then raise exception 'invalid location';end if;
 distant:=not st_dwithin(st_point(x,y,4326)::geography,st_point(gx,gy,4326)::geography,500);
 if pic is not null and pic<>uid::text||'/'||rid::text||'.jpg' then raise exception 'invalid photo';end if;
 select captured+ttl_hours*interval '1 hour' into expiry from hazard_types where id=k;
 if captured>now()+interval '2 minutes' or expiry<=now() then raise exception 'invalid time';end if;
 select id into other from hazard_reports where kind=k and (distant or not is_remote) and expires_at>now() and status in('new','confirmed') and st_dwithin(point,st_point(x,y,4326)::geography,60) and created_at>now()-interval '1 hour' and severity >= (payload->>'severity')::int order by created_at desc limit 1;
 if other is not null then return other; end if;
 insert into hazard_reports(id,kind,severity,description,lon,lat,altitude,photo,created_at,expires_at,trust,is_remote,status)
 values(rid,k,(payload->>'severity')::int,coalesce(payload->>'description',''),x,y,(payload->>'altitude')::real,pic,captured,expiry,coalesce((select score from user_reputation where user_id=uid),50),distant,
 case when pic is not null or (payload->>'description')~*'https?://|t\.me/|казино|casino|спам' then 'review' else 'new' end);
 return rid;
end $$;
create or replace function trail_private.vote(rid uuid,yes boolean,x float8,y float8) returns text language plpgsql security definer set search_path=public,extensions,pg_temp as $$
declare r hazard_reports;v float;target text;
begin
 select * into strict r from hazard_reports where id=rid and expires_at>now() and status in ('new','confirmed') and not moderated for update;
 if auth.uid() is null or r.user_id=auth.uid() or not coalesce(st_dwithin(r.point,st_point(x,y,4326)::geography,500),false) then raise exception 'invalid voter'; end if;
 insert into hazard_votes values(rid,auth.uid(),yes,0.5+coalesce((select score from user_reputation where user_id=auth.uid()),50)/100.0);
 select sum(case when present then weight else -weight end) into v from hazard_votes where report_id=rid;
 target:=case when v>=1 then 'confirmed' when v<=-2 then 'closed' else r.status end;
 if target<>r.status then
 update hazard_reports set status=target,confirmed_at=case when target='confirmed' then now() else confirmed_at end where id=rid;
 insert into user_reputation values(r.user_id,50) on conflict do nothing;
 update user_reputation set score=greatest(0,least(100,score+case when target='confirmed' then (case when r.is_remote then 1 else 3 end) else (case when r.is_remote then -2 else -5 end) end)) where user_id=r.user_id;
 end if;
 return target;
end $$;
