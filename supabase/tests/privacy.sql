-- Rolled back. Run: npm run db:test
begin;
insert into auth.users(id) values
 ('00000000-0000-4000-8000-0000000000a1'),('00000000-0000-4000-8000-0000000000a2'),('00000000-0000-4000-8000-0000000000a3');
create function pg_temp.denied(command text) returns void language plpgsql as $$
begin
 begin execute command;
 exception when others then return; end;
 raise exception 'Expected refusal: %', command;
end $$;
create function pg_temp.payload(id text, pic text default null) returns jsonb language sql as $$
 select jsonb_build_object('id',id,'kind','ice','severity',3,'lon',10,'lat',20,'gpsLon',10,'gpsLat',20,'created_at',now(),'photo',pic)
$$;
-- 1 · Author.
do $$ begin
 assert not exists(select 1 from information_schema.columns where table_schema='public' and table_name='hazard_reports' and column_name='user_id');
end $$;
insert into storage.objects(bucket_id,name,owner_id) values
 ('hazards','r/00000000-0000-4000-8000-0000000000e2.jpg','00000000-0000-4000-8000-0000000000a1'),
 ('hazards','r/00000000-0000-4000-8000-0000000000e3.jpg','00000000-0000-4000-8000-0000000000a2');
set local role authenticated;
set local request.jwt.claim.sub='00000000-0000-4000-8000-0000000000a1';
select report(pg_temp.payload('00000000-0000-4000-8000-0000000000e1')) \g /dev/null
select report(pg_temp.payload('00000000-0000-4000-8000-0000000000e2','r/00000000-0000-4000-8000-0000000000e2.jpg')||'{"kind":"water"}') \g /dev/null
-- Someone else's photo cannot be attached, neither can a missing one.
select pg_temp.denied($$select report(pg_temp.payload('00000000-0000-4000-8000-0000000000e3','r/00000000-0000-4000-8000-0000000000e3.jpg')||'{"kind":"storm"}')$$);
select pg_temp.denied($$select report(pg_temp.payload('00000000-0000-4000-8000-0000000000e4','r/00000000-0000-4000-8000-0000000000e4.jpg')||'{"kind":"storm"}')$$);
select pg_temp.denied($$select * from report_authors$$);
do $$ begin
 assert (select count(*) from hazard_reports r where mine(r))=2, 'author does not see own reports';
 assert active_authors() is null, 'statistics leaked';
end $$;
select pg_temp.denied($$select vote('00000000-0000-4000-8000-0000000000e1',true,10,20)$$);
insert into storage.objects(bucket_id,name) values('hazards','r/00000000-0000-4000-8000-0000000000e5.jpg');
select pg_temp.denied($$insert into storage.objects(bucket_id,name) values('hazards','00000000-0000-4000-8000-0000000000a2/x.jpg')$$);
select pg_temp.denied($$insert into storage.objects(bucket_id,name) values('hazards','r/../x.jpg')$$);
set local request.jwt.claim.sub='00000000-0000-4000-8000-0000000000a2';
do $$ begin
 assert (select count(*) from hazard_reports)=1, 'pending report is visible to others';
 assert not (select mine(r) from hazard_reports r);
end $$;
select vote('00000000-0000-4000-8000-0000000000e1',true,10,20) \g /dev/null
set local role anon; set local request.jwt.claim.sub='';
do $$ begin assert (select status from hazard_reports)='confirmed'; end $$;
select pg_temp.denied($$select * from report_authors$$);
select pg_temp.denied($$select * from hike_watch$$);
reset role;
do $$ begin assert (select score from user_reputation where user_id='00000000-0000-4000-8000-0000000000a1')=53, 'reputation'; end $$;

-- 2 · Link for relatives.
set local role authenticated;
set local request.jwt.claim.sub='00000000-0000-4000-8000-0000000000a1';
select start_hike('H','furmanov',now()-interval '1 hour',now()+interval '3 hours',300,15,'Lead') gid \gset
select set_config('test.gid',:'gid',true) \g /dev/null
select token code from group_invites \gset
set local request.jwt.claim.sub='00000000-0000-4000-8000-0000000000a3';
select pg_temp.denied($$insert into hike_watch(group_id) values(current_setting('test.gid')::uuid)$$);
set local request.jwt.claim.sub='00000000-0000-4000-8000-0000000000a2';
select join_hike(:'code','Two') \g /dev/null
select pg_temp.denied($$insert into hike_watch(group_id,user_id) values(current_setting('test.gid')::uuid,'00000000-0000-4000-8000-0000000000a1')$$);
select pg_temp.denied($$insert into hike_watch(group_id,token) values(current_setting('test.gid')::uuid,gen_random_uuid())$$);
insert into hike_watch(group_id) values(:'gid') returning token watch \gset
select set_config('test.watch',:'watch',true) \g /dev/null
insert into live_locations(group_id,lon,lat) values(:'gid',77.123,43.123);
insert into checkins(group_id,checkpoint_id) select group_id,id from group_checkpoints limit 1;
set local request.jwt.claim.sub='00000000-0000-4000-8000-0000000000a1';
do $$ begin assert (select count(*) from hike_watch)=0, 'another member reads the link'; end $$;
set local role anon; set local request.jwt.claim.sub='';
do $$ declare v jsonb:=hike_status(current_setting('test.watch')::uuid); begin
 assert v->>'state'='active' and v->>'name'='Two' and v->>'passed'='1' and v->>'total'='2' and v->>'seen' is not null, v::text;
 assert v::text !~ '77\.123|43\.123|"(lat|lon|user_id|group_id)"' and v::text not like '%Lead%', 'link leaks';
 assert hike_status(gen_random_uuid()) is null;
end $$;
set local role authenticated; set local request.jwt.claim.sub='00000000-0000-4000-8000-0000000000a2';
insert into sos_events(id,group_id,kind,lon,lat) values('00000000-0000-4000-8000-0000000000f1',:'gid','lost',77.123,43.123);
do $$ begin
 assert hike_status(current_setting('test.watch')::uuid)->>'state'='sos';
 assert hike_status(current_setting('test.watch')::uuid)::text !~ '77\.123';
end $$;
select pg_temp.denied($$select erase_account(auth.uid())$$);
select pg_temp.denied($$select account_files(auth.uid())$$);
-- 3 · Account deletion. An active SOS and an unfinished hike of the leader block it.
set local role service_role;
do $$ begin
 begin perform erase_account('00000000-0000-4000-8000-0000000000a2'); assert false;
 exception when raise_exception then assert sqlerrm='blocked:sos', sqlerrm; end;
 begin perform account_files('00000000-0000-4000-8000-0000000000a1'); assert false;
 exception when raise_exception then assert sqlerrm='blocked:hike', sqlerrm; end;
end $$;
reset role;
update groups set starts_at=now()-interval '5 hours', deadline=now()-interval '1 hour' where id=:'gid';
update sos_events set cancelled_at=now();
do $$ begin assert hike_status(current_setting('test.watch')::uuid)->>'state'='late'; end $$;
update groups set returned_at=now() where id=:'gid';
do $$ begin assert hike_status(current_setting('test.watch')::uuid)->>'state'='returned'; end $$;
update groups set returned_at=now()-interval '25 hours' where id=:'gid';
do $$ begin assert hike_status(current_setting('test.watch')::uuid) is null, 'expired link works'; end $$;
select run_safety_checks();
do $$ begin assert (select count(*) from hike_watch)=0; end $$;
-- The leader is also a seller with an order, a trip, a payment and a review.
insert into seller_profiles(id,user_id,seller_type) values('00000000-0000-4000-8000-0000000000b1','00000000-0000-4000-8000-0000000000a1','guide');
insert into guides(id,seller_id,title,price_per_person) values('00000000-0000-4000-8000-0000000000d1','00000000-0000-4000-8000-0000000000b1','T',1);
insert into trips(id,user_id) values('00000000-0000-4000-8000-0000000000c1','00000000-0000-4000-8000-0000000000a1'),('00000000-0000-4000-8000-0000000000c2','00000000-0000-4000-8000-0000000000a2');
insert into trip_items(id,trip_id,service_type,service_id,seller_id,unit_price,total_price) select gen_random_uuid(),id,'guide','00000000-0000-4000-8000-0000000000d1','00000000-0000-4000-8000-0000000000b1',1,1 from trips where id::text like '%c1' or id::text like '%c2';
insert into bookings(trip_item_id,seller_id,user_id) select i.id,i.seller_id,t.user_id from trip_items i join trips t on t.id=i.trip_id where i.seller_id='00000000-0000-4000-8000-0000000000b1';
insert into payments(trip_id,user_id,amount) values('00000000-0000-4000-8000-0000000000c1','00000000-0000-4000-8000-0000000000a1',1);
insert into reviews(user_id,trip_id,reviewable_type,reviewable_id,rating) values('00000000-0000-4000-8000-0000000000a1','00000000-0000-4000-8000-0000000000c1','guide','00000000-0000-4000-8000-0000000000d1',5);
insert into medical_info(user_id,blood) values('00000000-0000-4000-8000-0000000000a1','A');
insert into market_leads(user_id) values('00000000-0000-4000-8000-0000000000a1');
insert into emergency_contacts(user_id,name,phone,contact_id) values('00000000-0000-4000-8000-0000000000a2','L','1','00000000-0000-4000-8000-0000000000a1');
insert into group_messages(group_id,user_id,body) values(:'gid','00000000-0000-4000-8000-0000000000a1','m'),(:'gid','00000000-0000-4000-8000-0000000000a2','keep');
insert into hike_returns values(:'gid','furmanov',now(),null);
insert into groups(id,leader,title,track,starts_at,deadline,returned_at) values('00000000-0000-4000-8000-0000000000ff','00000000-0000-4000-8000-0000000000a1','Solo','furmanov',now()-interval '3 hours',now(),now());
insert into group_members(group_id,user_id,name) values('00000000-0000-4000-8000-0000000000ff','00000000-0000-4000-8000-0000000000a1','x');
insert into group_checkpoints(id,group_id,title,lon,lat) values('00000000-0000-4000-8000-0000000000fe','00000000-0000-4000-8000-0000000000ff','x',1,1);
insert into checkins(group_id,checkpoint_id,user_id) values('00000000-0000-4000-8000-0000000000ff','00000000-0000-4000-8000-0000000000fe','00000000-0000-4000-8000-0000000000a1');
insert into sos_events(group_id,user_id,kind,cancelled_at) values('00000000-0000-4000-8000-0000000000ff','00000000-0000-4000-8000-0000000000a2','lost',now());
set local role service_role;
do $$ begin
 assert (select count(*) from account_files('00000000-0000-4000-8000-0000000000a1'))=1, 'files';
 perform erase_account('00000000-0000-4000-8000-0000000000a1');
end $$;
reset role;
do $$ declare t record; n int; begin
 assert not exists(select 1 from auth.users where id='00000000-0000-4000-8000-0000000000a1');
 -- No table of the application still refers to the account.
 for t in select c.table_name, c.column_name from information_schema.columns c join pg_tables p on p.schemaname=c.table_schema and p.tablename=c.table_name
  where c.table_schema='public' and c.data_type='uuid' loop
  execute format('select count(*) from public.%I where %I=%L',t.table_name,t.column_name,'00000000-0000-4000-8000-0000000000a1') into n;
  assert n=0, t.table_name||'.'||t.column_name;
 end loop;
 assert (select count(*) from hazard_reports where id in('00000000-0000-4000-8000-0000000000e1','00000000-0000-4000-8000-0000000000e2') and photo is null)=2, 'reports must stay';
 assert (select leader from groups where title='H')='00000000-0000-4000-8000-0000000000a2', 'shared history';
 assert (select body from group_messages)='keep';
 assert not exists(select 1 from groups where title='Solo');
 assert exists(select 1 from trips where id='00000000-0000-4000-8000-0000000000c2'), 'customer trip';
end $$;
-- A report without an author can still be voted on.
set local role authenticated; set local request.jwt.claim.sub='00000000-0000-4000-8000-0000000000a3';
select vote('00000000-0000-4000-8000-0000000000e1',false,10,20) \g /dev/null
rollback;
