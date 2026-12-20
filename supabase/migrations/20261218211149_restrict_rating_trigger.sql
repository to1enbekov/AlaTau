-- The reviews trigger is the only caller. PostgREST clients never call it directly.
revoke execute on function public.recalc_rating() from public, anon, authenticated;
