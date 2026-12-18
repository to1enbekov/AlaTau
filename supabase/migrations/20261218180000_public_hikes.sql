-- Only invite-free summaries are published. Queries never expose a member's GPS, medical card or contact.
create table public.hike_listings (
 group_id uuid primary key references public.groups on delete cascade,
 track text not null references public.route_tracks, starts_at timestamptz not null,
 closes_at timestamptz not null
);
create table public.hike_requests (
 id uuid primary key default gen_random_uuid(),
 group_id uuid not null references public.groups on delete cascade,
 applicant uuid not null default auth.uid() references auth.users on delete cascade,
 name text not null check(char_length(btrim(name)) between 1 and 70),
 experience integer not null check(experience between 0 and 2),
 score integer not null check(score between 0 and 100),
 status text not null default 'pending' check(status in ('pending','accepted','declined')),
 unique(group_id,applicant)
);
create table public.hike_returns (
 group_id uuid primary key references public.groups on delete cascade,
 track text not null references public.route_tracks, returned_at timestamptz not null,
 photo text check(length(photo)<=350000 and photo like 'data:image/jpeg;base64,%')
);
create index hike_requests_user on public.hike_requests(applicant);
create index listed_track on public.hike_listings(track);
create index listed_dates on public.hike_listings(starts_at);
create index return_track on public.hike_returns(track);
create index return_dates on public.hike_returns(returned_at desc);
alter table public.hike_listings enable row level security;
alter table public.hike_requests enable row level security;
alter table public.hike_returns enable row level security;
revoke all on public.hike_listings,public.hike_requests,public.hike_returns from public,anon,authenticated;
grant select on public.hike_listings,public.hike_returns to anon,authenticated;
grant select on public.hike_requests to authenticated;
create policy open_listings on public.hike_listings for select using (closes_at>now());
create policy open_returns on public.hike_returns for select using (true);
create policy applicant_leader on public.hike_requests for select to authenticated
 using(applicant=(select auth.uid()) or trail_private.leads(group_id));

create function trail_private.board(action text,gid uuid,detail text) returns void
language plpgsql security definer set search_path='' as $$
declare h public.groups%rowtype; r public.hike_requests%rowtype; u uuid:=auth.uid();
begin
 if u is null then raise exception 'Authentication required'; end if;
 select * into strict h from public.groups where id=gid for update;
 if action='apply' then
  if h.returned_at is not null or h.deadline<=now() or not exists(select 1 from public.hike_listings where group_id=gid and closes_at>now()) or
   exists(select 1 from public.group_members where group_id=gid and user_id=u) then raise exception 'Unavailable'; end if;
  insert into public.hike_requests(group_id,applicant,name,experience,score)
  values(gid,u,btrim(detail),coalesce((select experience from public.hiking_preferences where user_id=u),1),coalesce((select score from public.user_reputation where user_id=u),50));
  return;
 end if;
 if h.leader<>u then raise exception 'Leader required'; end if;
 case action
 when 'list' then
  if h.returned_at is not null or h.deadline<=now() then raise exception 'Closed'; end if;
  insert into public.hike_listings values(gid,h.track,h.starts_at,h.deadline) on conflict do nothing;
 when 'unlist' then delete from public.hike_listings where group_id=gid;
 when 'accepted','declined' then
  if h.returned_at is not null or h.deadline<=now() then raise exception 'Closed'; end if;
  update public.hike_requests set status=action where id=detail::uuid and group_id=gid and status='pending' returning * into strict r;
  if action='accepted' then
   insert into public.group_members(group_id,user_id,name,experience) values(gid,r.applicant,r.name,r.experience) on conflict do nothing;
  end if;
 when 'publish' then
  if h.returned_at is null then raise exception 'Hike is still active'; end if;
  insert into public.hike_returns values(gid,h.track,h.returned_at,nullif(detail,'')) on conflict(group_id) do update set photo=excluded.photo;
 when 'unpublish' then delete from public.hike_returns where group_id=gid;
 else raise exception 'Invalid action';
 end case;
end $$;
create function public.board(action text,gid uuid,detail text default '') returns void language sql security invoker set search_path='' as $$
 select trail_private.board(action,gid,detail)
$$;
revoke all on function public.board(text,uuid,text),trail_private.board(text,uuid,text) from public,anon;
grant execute on function public.board(text,uuid,text),trail_private.board(text,uuid,text) to authenticated;
create function trail_private.close_listing() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.returned_at is not null then delete from public.hike_listings where group_id=new.id;
 else update public.hike_listings set track=new.track, starts_at=new.starts_at, closes_at=new.deadline where group_id=new.id;
 end if;
 return new;
end $$;
revoke all on function trail_private.close_listing() from public,anon,authenticated;
create trigger close_listing after update of returned_at,track,starts_at,deadline on public.groups
 for each row execute function trail_private.close_listing();
alter publication supabase_realtime add table public.hike_requests,public.hike_listings,public.hike_returns;
