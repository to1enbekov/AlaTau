-- Run once as the database owner after configuring Vault and deploying notify.
create extension if not exists pg_cron;
create extension if not exists pg_net;
do $$
begin
  if (select count(*) from vault.decrypted_secrets where name in ('alatau_notify_url','alatau_cron_secret'))<>2
    then raise exception 'Configure alatau_notify_url and alatau_cron_secret in Vault first';
  end if;
end $$;
select cron.schedule('alatau-safety-minute','* * * * *',$job$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name='alatau_notify_url'),
    headers := jsonb_build_object('Content-Type','application/json','x-cron-secret',
      (select decrypted_secret from vault.decrypted_secrets where name='alatau_cron_secret')),
    body := '{}'::jsonb, timeout_milliseconds := 35000
  );
$job$);
