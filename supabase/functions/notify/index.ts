import webpush from "npm:web-push@3.6.7";
import { admin, bot, env, json } from "../_shared/api.ts";
Deno.serve(async (req) => {
  if (
    req.method !== "POST" || !env("CRON_SECRET") ||
    req.headers.get("x-cron-secret") !== env("CRON_SECRET")
  ) return json({}, 403);
  const db = admin(), pk = env("VAPID_PUBLIC_KEY");
  if (pk && env("VAPID_PRIVATE_KEY")) {
    webpush.setVapidDetails(env("VAPID_SUBJECT"), pk, env("VAPID_PRIVATE_KEY"));
  }
  const check = await db.rpc("run_safety_checks");
  if (check.error) return json({ error: "maintenance" }, 500);
  const { data: rows, error } = await db.rpc("claim_deliveries");
  if (error) return json({ error: "claim" }, 500);
  await Promise.all(
    rows.map(
      async (
        job: {
          id: number;
          body: string;
          recipient: string;
          push_ok: boolean;
          telegram_ok: boolean;
        },
      ) => {
        const user = job.recipient;
        const [prefs, link, subs] = await Promise.all([
          db.from("hiking_preferences").select("telegram").eq("user_id", user)
            .maybeSingle(),
          db.from("telegram_links").select("telegram_id").eq("user_id", user)
            .maybeSingle(),
          db.from("push_subscriptions").select("*").eq("user_id", user),
        ]);
        if (prefs.error || link.error || subs.error) return;
        const chat = link.data?.telegram_id;
        const enabled = chat && prefs.data?.telegram &&
          (await db.from("bot_chats").select("telegram_id").eq(
            "telegram_id",
            chat,
          ).maybeSingle()).data;
        let tg = job.telegram_ok, push = job.push_ok;
        if (enabled && !tg) {
          tg = await bot("sendMessage", { chat_id: chat, text: job.body })
            .catch(() => false);
        }
        if (!push && pk && subs.data.length) {
          const statuses = await Promise.all(subs.data.map(async (sub) => {
            try {
              const url = new URL(sub.endpoint);
              if (
                sub.subscription.endpoint !== sub.endpoint ||
                url.protocol !== "https:" || url.port ||
                !/(^|\.)(fcm\.googleapis\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/
                  .test(url.hostname)
              ) {
                return false;
              }
              await webpush.sendNotification(
                sub.subscription,
                JSON.stringify({ body: job.body }),
                { TTL: 600, timeout: 6000 },
              );
              return true;
            } catch (e) {
              if (
                [404, 410].includes((e as { statusCode: number }).statusCode)
              ) await db.from("push_subscriptions").delete().eq("id", sub.id);
              return false;
            }
          }));
          push = statuses.every(Boolean);
        }
        const sent = (tg || push) && (!enabled || tg) &&
          (!subs.data.length || push);
        await db.from("deliveries").update({
          push_ok: push,
          telegram_ok: tg,
          sent_at: sent ? new Date().toISOString() : null,
        }).eq("id", job.id);
      },
    ),
  );
  return json({ processed: rows.length });
});
