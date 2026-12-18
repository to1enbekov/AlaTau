create function trail_private.sos_delivery() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare msg text; k text;
begin
 if tg_op='UPDATE' and old.cancelled_at is not null then return new;end if;
 k:=new.id||case when new.cancelled_at is null then ':sos' else ':cancel' end;
 msg:=case when new.cancelled_at is null then 'SOS · Позвоните 112 · ' else 'Отмена SOS · ' end||coalesce((select title||' · '||track from groups where id=new.group_id),'AlaTau')||' · '||new.kind||' · '||coalesce(new.lat||', '||new.lon||' ±'||coalesce(new.accuracy::text,'?')||' m','GPS недоступен')||' · '||new.created_at;
 if new.cancelled_at is not null then delete from deliveries where event_key=new.id||':sos' and sent_at is null;end if;
 insert into deliveries(recipient,event_key,body)
 select recipient,k,msg from (select user_id recipient from group_members where group_id=new.group_id union select contact_id from emergency_contacts where user_id=new.user_id union select user_id from moderators) a where recipient is not null and recipient<>new.user_id on conflict do nothing;
 return new;
end $$;
create trigger sos_delivery after insert or update of cancelled_at on sos_events for each row execute function trail_private.sos_delivery();
create function trail_private.rally_delivery() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if new.rally then
 insert into deliveries(recipient,event_key,body) select user_id,new.id||':rally','AlaTau · '||new.body from group_members where group_id=new.group_id and user_id<>new.user_id;
 end if; return new;
end $$;
create trigger rally_delivery after insert on group_messages for each row execute function trail_private.rally_delivery();
alter table deliveries add column locked_until timestamptz,add column telegram_ok boolean default false,add column push_ok boolean default false;
create function public.claim_deliveries() returns setof deliveries language sql set search_path=public as $$
 update deliveries set locked_until=now()+interval '2 minutes',attempts=attempts+1 where id in (
 select id from deliveries where sent_at is null and attempts<8 and created_at>now()-interval '2 hours' and (locked_until is null or locked_until<now()) order by event_key like '%:sos' desc,created_at for update skip locked limit 25) returning *
$$;
revoke all on function claim_deliveries() from public,authenticated,anon;
grant execute on function claim_deliveries() to service_role;
grant select,update,insert on users to service_role;
create table bot_chats(telegram_id bigint primary key,started_at timestamptz default now());
alter table bot_chats enable row level security;
revoke all on bot_chats from anon,authenticated,public;
grant all on bot_chats to service_role;
-- Bind only Telegram identities proven by the Edge Function.
create function public.telegram_binding(tgid bigint,account uuid) returns void language plpgsql set search_path=public as $$
begin
 insert into telegram_links(user_id,telegram_id) values(account,tgid) on conflict(user_id) do nothing;
 if not exists(select 1 from telegram_links where user_id=account and telegram_id=tgid) then raise exception 'already linked';end if;
 update users set telegram_id=tgid where id=account;
 insert into hiking_preferences(user_id,telegram) values(account,true) on conflict(user_id) do update set telegram=true;
end $$;
revoke all on function telegram_binding(bigint,uuid) from public,anon,authenticated;
grant execute on function telegram_binding(bigint,uuid) to service_role;
-- Medical information remains inaccessible to moderators without active common membership.
revoke insert on sos_events from authenticated;
grant insert(id,group_id,kind,lon,lat,altitude,accuracy,created_at) on sos_events to authenticated;
create function trail_private.limit_sos() returns trigger language plpgsql set search_path=public,pg_temp as $$
begin
 if new.created_at>now()+interval '2 minutes' or new.created_at<now()-interval '2 hours' then raise exception 'stale event';end if;
 if (select count(*) from sos_events where user_id=new.user_id and created_at>now()-interval '5 minutes')>=4 then raise exception 'rate limit';end if;
 return new;
end $$;
create trigger limit_sos before insert on sos_events for each row execute function trail_private.limit_sos();
