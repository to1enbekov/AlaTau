-- Rolled back. Run: npm run db:test
begin;
insert into auth.users(id) values
 ('00000000-0000-4000-8000-0000000000a1'),('00000000-0000-4000-8000-0000000000a2'),('00000000-0000-4000-8000-0000000000a3');
insert into seller_profiles(id,user_id,seller_type) values ('00000000-0000-4000-8000-0000000000b2','00000000-0000-4000-8000-0000000000a2','guide');
insert into guides(id,seller_id,title,price_per_person) values ('00000000-0000-4000-8000-0000000000d1','00000000-0000-4000-8000-0000000000b2','Test',20000);
create function pg_temp.denied(command text) returns void language plpgsql as $$
begin
 begin execute command;
 exception when others then return; end;
 raise exception 'Expected refusal: %', command;
end $$;
set local role authenticated;
set local request.jwt.claim.sub='00000000-0000-4000-8000-0000000000a1';
-- Self-promotion is refused.
select pg_temp.denied($$insert into seller_profiles(user_id,seller_type,is_verified) values(auth.uid(),'guide',true)$$);
select pg_temp.denied($$insert into guides(title,price_per_person,rating) values('X',1,5)$$);
select pg_temp.denied($$insert into user_challenges(user_id,challenge_id,is_completed) select auth.uid(),id,true from challenges limit 1$$);
select pg_temp.denied($$insert into user_achievements(user_id,achievement_id) select auth.uid(),id from achievements limit 1$$);
select pg_temp.denied($$update users set total_eco_points=999$$);
select pg_temp.denied($$insert into notifications(user_id,title) values(auth.uid(),'x')$$);
-- Prices, totals and statuses come from the catalog.
insert into trips(user_id,title,status,total_price) values(auth.uid(),'T','completed',1) returning id trip \gset
select set_config('test.trip',:'trip',true) \g /dev/null
insert into trip_items(trip_id,service_type,service_id,quantity,unit_price,total_price)
 values(:'trip','guide','00000000-0000-4000-8000-0000000000d1',2,1,1);
do $$ begin
 assert (select status from trips)='draft'; assert (select total_price from trips)=40000, 'trip total';
 assert (select unit_price from trip_items)=20000; assert (select status from trip_items)='pending';
 assert (select seller_id from trip_items)='00000000-0000-4000-8000-0000000000b2';
end $$;
select pg_temp.denied($$update trips set status='completed'$$);
select pg_temp.denied($$update trip_items set status='confirmed'$$);
select pg_temp.denied($$update trip_items set unit_price=1$$);
select pg_temp.denied($$insert into reviews(user_id,trip_id,reviewable_type,reviewable_id,rating) values(auth.uid(),current_setting('test.trip')::uuid,'guide','00000000-0000-4000-8000-0000000000d1',1)$$);
insert into payments(trip_id,user_id,amount,method,status) values(:'trip',auth.uid(),1,'kaspi','paid');
do $$ begin assert (select amount=40000 and method='mock' from payments); end $$;
update trips set status='pending';
select pg_temp.denied($$insert into payments(trip_id,user_id,amount) values(current_setting('test.trip')::uuid,auth.uid(),1)$$);
-- The seller confirms an order but cannot reprice it.
set local request.jwt.claim.sub='00000000-0000-4000-8000-0000000000a2';
select pg_temp.denied($$update trip_items set total_price=1$$);
update trip_items set status='confirmed';
do $$ begin assert (select status from trip_items)='confirmed'; end $$;
-- The first person leads a hike, the others join.
set local request.jwt.claim.sub='00000000-0000-4000-8000-0000000000a1';
select start_hike('H','furmanov',now()-interval '1 hour',now()+interval '3 hours',300,15,'Lead') gid \gset
select token code from group_invites where group_id=:'gid' \gset
set local request.jwt.claim.sub='00000000-0000-4000-8000-0000000000a2'; select join_hike(:'code','Two') \g /dev/null
insert into live_locations(group_id,lon,lat) values(:'gid',77,43);
insert into group_messages(group_id,body) values(:'gid','hi');
insert into checkins(group_id,checkpoint_id) select group_id,id from group_checkpoints limit 1;
set local request.jwt.claim.sub='00000000-0000-4000-8000-0000000000a3'; select join_hike(:'code','Three') \g /dev/null
select set_config('test.gid',:'gid',true) \g /dev/null
select pg_temp.denied($$select remove_member(current_setting('test.gid')::uuid,'00000000-0000-4000-8000-0000000000a2')$$);
insert into sos_events(id,group_id,kind) values('00000000-0000-4000-8000-0000000000f1',:'gid','lost');
select pg_temp.denied($$select remove_member(current_setting('test.gid')::uuid,auth.uid())$$);
update sos_events set cancelled_at=now() where user_id=auth.uid();
select remove_member(:'gid',auth.uid());
do $$ begin assert (select count(*) from group_messages)=0, 'left member still reads the chat'; end $$;
set local request.jwt.claim.sub='00000000-0000-4000-8000-0000000000a1';
select pg_temp.denied($$select remove_member(current_setting('test.gid')::uuid,auth.uid())$$);
select remove_member(:'gid','00000000-0000-4000-8000-0000000000a2');
do $$ begin
 assert (select count(*) from group_members)=1; assert (select count(*) from live_locations)=0;
 assert (select count(*) from checkins)=0; assert (select count(*) from group_messages)=1, 'history was lost';
end $$;
select set_config('test.code',:'code',true) \g /dev/null
set local request.jwt.claim.sub='00000000-0000-4000-8000-0000000000a2';
select pg_temp.denied($$select join_hike(current_setting('test.code')::uuid,'Back')$$);
-- Chat flood.
set local request.jwt.claim.sub='00000000-0000-4000-8000-0000000000a1';
insert into group_messages(group_id,body) select :'gid','m' from generate_series(1,40);
select pg_temp.denied($$insert into group_messages(group_id,body) values(current_setting('test.gid')::uuid,'m')$$);
reset role;
-- Every public table keeps RLS and anonymous visitors cannot write anywhere.
do $$ begin
 assert not exists(select 1 from pg_tables where schemaname='public' and not rowsecurity), 'RLS disabled';
 assert not exists(select 1 from pg_class c where c.relnamespace='public'::regnamespace and c.relkind='r'
  and (has_table_privilege('anon',c.oid,'insert') or has_table_privilege('anon',c.oid,'update') or has_table_privilege('anon',c.oid,'delete'))), 'anonymous write';
end $$;
rollback;
