begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002'),('00000000-0000-4000-8000-000000000003');
insert into route_tracks values('test','Synthetic',extensions.st_geomfromtext('LINESTRING(10 20,10.01 20.01)',4326),'synthetic');
set local role authenticated;
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000001';
select start_hike('Test','test',now()-interval '1 hour',now()+interval '1 hour',300,15,'Lead') as gid \gset
select token as code from group_invites where group_id=:'gid' \gset
insert into live_locations(group_id,lon,lat) values(:'gid',10,20);
insert into medical_info(blood) values('test');
select report(jsonb_build_object('id','00000000-0000-4000-8000-000000000004','kind','ice','severity',3,'lon',10,'lat',20,'gpsLon',10,'gpsLat',20,'created_at',now()));
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000002';
do $$ begin assert (select count(*) from live_locations)=0; assert (select count(*) from medical_info)=0; end $$;
select join_hike(:'code','Guest');
do $$ begin assert (select count(*) from live_locations)=1; assert (select count(*) from medical_info)=0; end $$;
select vote('00000000-0000-4000-8000-000000000004',true,10,20);
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000003';
select vote('00000000-0000-4000-8000-000000000004',true,10,20);
do $$ begin assert (select count(*) from live_locations)=0; assert (select count(*) from reports_near(10,20) where status='confirmed')=1;end $$;
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000001';
insert into sos_events(group_id,kind) values(:'gid','injury');
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000002';
do $$ begin assert (select count(*) from medical_info)=1; end $$;
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000001';
update groups set returned_at=now() where id=:'gid';
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000002';
do $$ begin assert (select count(*) from live_locations)=0; assert (select count(*) from medical_info)=0; end $$;
reset role;
select run_safety_checks();
rollback;
