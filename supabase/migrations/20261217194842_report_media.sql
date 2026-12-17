insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('hazards','hazards',false,2097152,array['image/jpeg']) on conflict(id) do nothing;
create policy trail_upload on storage.objects for insert to authenticated with check(bucket_id='hazards' and split_part(name,'/',1)=auth.uid()::text);
create policy trail_read on storage.objects for select using(bucket_id='hazards' and (split_part(name,'/',1)=auth.uid()::text or exists (select 1 from public.hazard_reports r where r.photo=objects.name)));
create function trail_private.warn_route() returns trigger language plpgsql security definer set search_path=public,extensions,pg_temp as $$
begin
 if new.severity>=3 and new.status in ('new','confirmed') and new.expires_at>now() then
 insert into deliveries(recipient,event_key,body)
 select distinct p.user_id,new.id||':danger','AlaTau · '||r.title||' · '||new.kind||' · '||new.lat||', '||new.lon
 from (select user_id,track from hiking_preferences union select m.user_id,g.track from group_members m join groups g on m.group_id=g.id where g.returned_at is null and g.deadline>now()) p
 join route_tracks r on r.id=p.track where st_dwithin(new.point,r.geom::geography,300) and p.user_id<>new.user_id on conflict do nothing;
 end if;
 return new;
end $$;
create trigger warn_route after insert or update of status on hazard_reports for each row execute function trail_private.warn_route();
