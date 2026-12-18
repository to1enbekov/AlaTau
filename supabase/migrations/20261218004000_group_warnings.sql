-- Use the member's own stated experience as the initial hike value.
create function trail_private.member_experience() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  new.experience := coalesce((select experience from public.hiking_preferences
                              where user_id=new.user_id), new.experience);
  return new;
end $$;
revoke all on function trail_private.member_experience() from public, anon, authenticated;
create trigger initial_experience before insert on public.group_members
for each row execute function trail_private.member_experience();

-- Recompute once per scheduler tick. Only distance is disclosed in the message.
create function trail_private.group_warnings() returns void
language sql security definer set search_path='' as $$
  with measurements as (
    select g.id, g.leader, g.threshold, m.name, d.*
    from public.groups g
    cross join lateral public.separation(g.id) d
    join public.group_members m on m.group_id=g.id and m.user_id=d.user_id
    where g.returned_at is null and now() between g.starts_at and g.deadline+interval '12 hours'
      and (d.from_leader>g.threshold or d.from_track>150)
  )
  insert into public.deliveries(recipient,event_key,body)
  select distinct dest.uid, id||':split:'||user_id||':'||floor(extract(epoch from now())/900),
    'AlaTau · '||name||case when from_leader>threshold then ' · Расстояние до лидера '
      ||round(from_leader)::text else ' · Отклонение от трека '||round(from_track)::text end||' м'
  from measurements cross join lateral (values (leader),(user_id)) as dest(uid)
  on conflict (recipient,event_key) do nothing
$$;
revoke all on function trail_private.group_warnings() from public, anon, authenticated;
grant execute on function trail_private.group_warnings() to service_role;
create or replace function public.run_safety_checks() returns void
language plpgsql set search_path='' as $$
begin
  perform trail_private.maintenance();
  perform trail_private.group_warnings();
end $$;
revoke all on function public.run_safety_checks() from public, anon, authenticated;
grant execute on function public.run_safety_checks() to service_role;

-- Discard undelivered location-derived notifications when a hike ends.
create or replace function trail_private.close_hike() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.returned_at is not null then
    delete from public.live_locations where group_id=new.id;
    delete from public.deliveries where sent_at is null and (
      event_key like new.id||':late:%' or event_key like new.id||':split:%'
      or event_key in (select id||':rally' from public.group_messages where group_id=new.id and rally));
    update public.group_messages set body='Сбор завершён' where group_id=new.id and rally;
  end if;
  return new;
end $$;
drop policy chat_add on public.group_messages;
create policy chat_add on public.group_messages for insert to authenticated with check (
  user_id=auth.uid() and trail_private.member(group_id)
  and (not rally or (trail_private.leads(group_id) and trail_private.member(group_id,true)))
);
