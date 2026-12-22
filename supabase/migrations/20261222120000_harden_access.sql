-- Audit of 22 December 2026. Clients may only write what the interface needs.
-- Prices, statuses, ratings and verification marks are decided by the database.

-- 1 · Marketplace write access. Supabase grants every privilege on new public tables by default,
--     so the inherited tables allowed a user to verify themselves as a seller or award a challenge.
revoke insert, update, delete, truncate, references, trigger on
  public.users, public.seller_profiles, public.routes, public.guides, public.equipment,
  public.transfers, public.housing, public.trips, public.trip_items, public.bookings,
  public.payments, public.reviews, public.challenges, public.user_challenges,
  public.achievements, public.user_achievements, public.seller_availability, public.notifications
from anon, authenticated;

grant update (first_name, last_name, phone, username, avatar_url) on public.users to authenticated;
grant update (is_read) on public.notifications to authenticated;
grant insert (user_id, seller_type, bio), update (bio) on public.seller_profiles to authenticated;
-- status, totals and prices stay in the column list so that released APKs keep working. Triggers overwrite them.
grant insert (user_id, route_id, title, date_start, date_end, persons_count, status, total_price, notes),
  update (title, date_start, date_end, persons_count, status, notes) on public.trips to authenticated;
grant insert (trip_id, service_type, service_id, seller_id, quantity, unit_price, total_price, date_start, date_end, notes),
  update (status) on public.trip_items to authenticated;
grant insert (trip_id, user_id, amount, method, status, paid_at) on public.payments to authenticated;
grant insert (user_id, trip_id, reviewable_type, reviewable_id, rating, comment),
  update (rating, comment) on public.reviews to authenticated;

create function trail_private.is_client() returns boolean language sql stable set search_path = '' as $$
  select current_user in ('anon', 'authenticated')
$$;
grant execute on function trail_private.is_client() to anon, authenticated;

create function trail_private.guard_trip() returns trigger language plpgsql set search_path = '' as $$
begin
  if not trail_private.is_client() then return new; end if;
  if tg_op = 'INSERT' then
    new.status := 'draft';
    new.total_price := 0;
  elsif new.status <> old.status and not (
    (old.status = 'draft' and new.status in ('pending', 'cancelled'))
    or (old.status in ('pending', 'confirmed') and new.status = 'cancelled')
  ) then
    raise exception 'Trip status cannot change from % to %', old.status, new.status;
  end if;
  return new;
end $$;
create trigger guard_trip before insert or update on public.trips
  for each row execute function trail_private.guard_trip();

create function trail_private.guard_trip_item() returns trigger language plpgsql set search_path = '' as $$
declare price integer; seller uuid; owner boolean;
begin
  if not trail_private.is_client() then return new; end if;
  if tg_op = 'UPDATE' then
    if new.status = old.status then return new; end if;
    owner := exists (select 1 from public.trips where id = old.trip_id and user_id = (select auth.uid()));
    if owner and new.status = 'cancelled' then return new; end if;
    if old.status = 'pending' and new.status in ('confirmed', 'rejected') and exists (
      select 1 from public.seller_profiles where id = old.seller_id and user_id = (select auth.uid())
    ) then return new; end if;
    raise exception 'Order status cannot change from % to %', old.status, new.status;
  end if;
  if not exists (select 1 from public.trips where id = new.trip_id and status = 'draft') then
    raise exception 'Trip is no longer a draft';
  end if;
  case new.service_type
    when 'guide' then
      select price_per_person, seller_id into price, seller from public.guides where id = new.service_id and is_active;
    when 'equipment' then
      select price_per_day, seller_id into price, seller from public.equipment where id = new.service_id and is_active;
    when 'transfer' then
      select price_per_vehicle, seller_id into price, seller from public.transfers where id = new.service_id and is_active;
    when 'housing' then
      select price_per_night, seller_id into price, seller from public.housing where id = new.service_id and is_active;
    else raise exception 'Unknown service';
  end case;
  if price is null then raise exception 'Service unavailable'; end if;
  if coalesce(new.quantity, 1) not between 1 and 50 then raise exception 'Invalid quantity'; end if;
  new.quantity := coalesce(new.quantity, 1);
  new.unit_price := price;
  new.total_price := price * new.quantity;
  new.seller_id := seller;
  new.status := 'pending';
  return new;
end $$;
create trigger guard_trip_item before insert or update on public.trip_items
  for each row execute function trail_private.guard_trip_item();

create function trail_private.sum_trip() returns trigger language plpgsql security definer set search_path = '' as $$
declare target uuid := coalesce(new.trip_id, old.trip_id);
begin
  update public.trips set updated_at = now(), total_price = (
    select coalesce(sum(total_price), 0) from public.trip_items
    where trip_id = target and status not in ('rejected', 'cancelled')
  ) where id = target;
  return null;
end $$;
revoke all on function trail_private.sum_trip() from public, anon, authenticated;
create trigger sum_trip after insert or update or delete on public.trip_items
  for each row execute function trail_private.sum_trip();

-- The payment screen is a rehearsal. A client cannot create a record that looks like a real provider payment.
create function trail_private.guard_payment() returns trigger language plpgsql set search_path = '' as $$
declare due integer;
begin
  if not trail_private.is_client() then return new; end if;
  select total_price into due from public.trips
  where id = new.trip_id and user_id = (select auth.uid()) and status = 'draft';
  if not found then raise exception 'Trip cannot be paid'; end if;
  new.amount := due;
  new.method := 'mock';
  new.status := 'paid';
  new.paid_at := now();
  return new;
end $$;
create trigger guard_payment before insert on public.payments
  for each row execute function trail_private.guard_payment();

create function trail_private.guard_review() returns trigger language plpgsql set search_path = '' as $$
begin
  if not trail_private.is_client() then return new; end if;
  if not exists (
    select 1 from public.trips t where t.id = new.trip_id and (
      (new.reviewable_type = 'route' and t.route_id = new.reviewable_id)
      or exists (select 1 from public.trip_items i where i.trip_id = t.id and i.status = 'confirmed'
        and i.service_type = new.reviewable_type and i.service_id = new.reviewable_id))
  ) then raise exception 'Only a completed trip can be reviewed'; end if;
  if exists (
    select 1 from public.reviews where trip_id = new.trip_id and user_id = new.user_id
      and reviewable_type = new.reviewable_type and reviewable_id = new.reviewable_id
  ) then raise exception 'Already reviewed'; end if;
  return new;
end $$;
create trigger guard_review before insert on public.reviews
  for each row execute function trail_private.guard_review();

-- 2 · Leaving a hike. Messages remain readable for the group, positions and check-ins go with the member.
alter table public.group_messages drop constraint group_messages_group_id_user_id_fkey;
alter table public.group_messages
  add constraint group_messages_group_fkey foreign key (group_id) references public.groups on delete cascade,
  add constraint group_messages_author_fkey foreign key (user_id) references auth.users on delete cascade;
alter table public.checkins drop constraint checkins_group_id_user_id_fkey;
alter table public.checkins add constraint checkins_member_fkey
  foreign key (group_id, user_id) references public.group_members on delete cascade;

create function trail_private.remove_member(gid uuid, member uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare h public.groups%rowtype; me uuid := auth.uid();
begin
  select * into h from public.groups where id = gid for update;
  if me is null or not found or me not in (member, h.leader) then raise exception 'Not allowed'; end if;
  if h.returned_at is not null then raise exception 'Hike is closed'; end if;
  if member = h.leader then raise exception 'The leader finishes the hike instead of leaving'; end if;
  if exists (select 1 from public.sos_events where group_id = gid and user_id = member and cancelled_at is null)
    then raise exception 'Cancel the SOS first'; end if;
  delete from public.group_members where group_id = gid and user_id = member;
  if not found then raise exception 'Not a member'; end if;
  delete from public.deliveries where recipient = member and sent_at is null and event_key like gid || ':%';
  if me = member then
    delete from public.hike_requests where group_id = gid and applicant = member;
  else
    update public.hike_requests set status = 'declined' where group_id = gid and applicant = member;
    -- The removed person may still have the old link.
    update public.group_invites set token = gen_random_uuid() where group_id = gid;
  end if;
end $$;
create function public.remove_member(gid uuid, member uuid) returns void
language sql security invoker set search_path = '' as $$ select trail_private.remove_member(gid, member) $$;
revoke all on function public.remove_member(uuid, uuid), trail_private.remove_member(uuid, uuid) from public, anon;
grant execute on function public.remove_member(uuid, uuid), trail_private.remove_member(uuid, uuid) to authenticated;

-- 3 · A chat flood would delay SOS updates for everyone in the group.
create function trail_private.limit_chat() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.group_messages where group_id = new.group_id and user_id = new.user_id
      and created_at > now() - interval '1 minute') >= 40 then raise exception 'rate limit'; end if;
  return new;
end $$;
revoke all on function trail_private.limit_chat() from public, anon, authenticated;
create index group_messages_recent on public.group_messages (group_id, created_at desc);
create trigger limit_chat before insert on public.group_messages
  for each row execute function trail_private.limit_chat();

-- 4 · Indexes for the lookups used by policies and screens.
create index if not exists trips_owner on public.trips (user_id);
create index if not exists trip_items_trip on public.trip_items (trip_id);
create index if not exists trip_items_seller on public.trip_items (seller_id);
create index if not exists reviews_target on public.reviews (reviewable_type, reviewable_id);
create index if not exists notifications_owner on public.notifications (user_id, created_at desc);
