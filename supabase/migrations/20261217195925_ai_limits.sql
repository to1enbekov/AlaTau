alter table hazard_reports add column review_hint text;
create function public.reserve_ai(account uuid, fingerprint text) returns uuid language plpgsql set search_path=public as $$
declare item uuid;
begin
 perform pg_advisory_xact_lock(hashtext(account::text));
 if (select count(*) from ai_requests where user_id=account and created_at>now()-interval '1 hour')>=20 then return null;end if;
 insert into ai_requests(user_id,key) values(account,fingerprint) returning id into item;
 return item;
end $$;
revoke all on function public.reserve_ai(uuid,text) from anon,authenticated,public;
grant execute on function public.reserve_ai(uuid,text) to service_role;
