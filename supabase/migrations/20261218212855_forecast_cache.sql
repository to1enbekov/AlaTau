-- Coordinates and elevation are generated from the bundled routes. No device locations.
create table public.weather_cache(
 point text primary key,
 data jsonb,
 saved timestamptz,
 retry_at timestamptz
);
alter table public.weather_cache enable row level security;
revoke all on public.weather_cache from public,anon,authenticated;
grant all on public.weather_cache to service_role;

-- Request a short lease before fetching. Concurrent calls see the last snapshot.
create function public.forecast_lease(points text[]) returns boolean
language plpgsql set search_path=public,pg_temp as $$
begin
 perform pg_advisory_xact_lock(hashtext('alatau:weather'));
 if exists(select 1 from weather_cache where point=any(points) and retry_at>now()) then return false; end if;
 if (select count(*) from weather_cache where point=any(points) and saved>now()-interval '1 hour')=cardinality(points) then return false; end if;
 insert into weather_cache(point,retry_at) select distinct unnest(points),now()+interval '30 seconds'
 on conflict(point) do update set retry_at=excluded.retry_at;
 return true;
end $$;
revoke all on function public.forecast_lease(text[]) from public,anon,authenticated;
grant execute on function public.forecast_lease(text[]) to service_role;
