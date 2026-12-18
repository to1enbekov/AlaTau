begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002'),('00000000-0000-4000-8000-000000000003');
set local role authenticated;
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000001';
select start_hike('Example','furmanov',now()-interval '1 hour',now()+interval '1 hour',300,15,'Lead') as gid \gset
select board('list',:'gid');
insert into live_locations(group_id,lon,lat) values(:'gid',77,43);
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000002';
insert into hiking_preferences(user_id,experience) values(auth.uid(),2);
select board('apply',:'gid','Applicant');
select id as rid from hike_requests where applicant=auth.uid() \gset
do $$ begin assert (select count(*) from live_locations)=0; end $$;
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000003';
do $$ begin assert (select count(*) from hike_requests)=0;
 begin perform board('accepted',(select group_id from hike_listings limit 1),'');raise exception 'Not blocked';exception when others then assert sqlerrm='Leader required';end;
end $$;
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000001';
do $$ begin assert (select experience=2 and score=50 from hike_requests limit 1);end $$;
select board('accepted',:'gid',:'rid');
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000002';
do $$ begin assert (select count(*) from live_locations)=1; end $$;
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000001';
update groups set returned_at=now() where id=:'gid';
select board('publish',:'gid');
do $$ begin assert (select count(*) from hike_listings)=0;assert (select count(*) from hike_returns)=1;end $$;
select board('unpublish',:'gid');
rollback;
