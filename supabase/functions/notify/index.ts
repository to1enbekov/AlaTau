import webpush from "npm:web-push@3.6.7";
import { admin, env, json } from "../_shared/api.ts";
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return json({});
  if (req.method === "GET") return json({ key: env("VAPID_PUBLIC_KEY") });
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
        },
      ) => {
        const user = job.recipient;
        const subs = await db.from("push_subscriptions").select("*").eq("user_id", user);
        if (subs.error) return;
        let push = job.push_ok;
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
        const sent = push;
        await db.from("deliveries").update({
          push_ok: push,
          sent_at: sent ? new Date().toISOString() : null,
        }).eq("id", job.id);
      },
    ),
  );
  return json({ processed: rows.length });
});
