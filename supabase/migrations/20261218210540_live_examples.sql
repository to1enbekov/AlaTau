-- Examples do not use fake identities, participate in voting or generate alerts.
create table public.training_reports (
  track text primary key references public.route_tracks(id) on delete cascade,
  example boolean not null default true check (example),
  kind text not null references public.hazard_types(id),
  severity integer not null check(severity between 1 and 4),
  status text not null check(status in ('new','confirmed','review')),
  age_minutes integer not null check(age_minutes >= 0),
  fraction float8 not null check(fraction between 0 and 1),
  confirmations integer not null check(confirmations between 0 and 10)
);
alter table public.training_reports enable row level security;
revoke all on public.training_reports from public,anon,authenticated;
grant select on public.training_reports to anon,authenticated;
create policy read_examples on public.training_reports for select to anon,authenticated using (example);

-- A nearby independent witness with baseline reputation confirms the author's observation.
-- Closing an alert still needs a negative weight of at least two.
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
 update user_reputation set score=greatest(0,least(100,score+case when target='confirmed' then 3 else -5 end)) where user_id=r.user_id;
 end if;
 return target;
end $$;
