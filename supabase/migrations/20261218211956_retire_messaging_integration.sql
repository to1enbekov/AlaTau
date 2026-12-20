-- Old migrations remain immutable. Refuse to discard real bindings on another installation.
do $$ begin
 if exists(select 1 from public.telegram_links) or exists(select 1 from public.bot_chats)
 or exists(select 1 from public.users u join auth.users a using(id) where u.telegram_id is not null)
 then raise exception 'Export and retire existing integrations before migration'; end if;
end $$;
drop function public.telegram_binding(bigint, uuid);
drop table public.bot_chats, public.telegram_links;
alter table public.hiking_preferences drop column telegram;
alter table public.users drop column telegram_id;
alter table public.deliveries drop column telegram_ok;
alter table public.payments drop constraint payments_method_check;
alter table public.payments add constraint payments_method_check check (method in ('mock','kaspi','card'));
