import { createClient } from "npm:@supabase/supabase-js@2.97.0";
export const env = (k: string) => Deno.env.get(k) || "";
export const admin = () =>
  createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
export const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-cron-secret",
  "Content-Type": "application/json",
};
export const json = (v: unknown, status = 200) =>
  new Response(JSON.stringify(v), { status, headers });
export async function caller(req: Request) {
  const token = req.headers.get("Authorization")?.replace(/^Bearer /, "");
  if (!token) return null;
  const { data, error } = await admin().auth.getUser(token);
  return error ? null : data.user;
}
export async function bot(method: string, payload: object) {
  if (!env("TELEGRAM_BOT_TOKEN")) return false;
  const r = await fetch(
    "https://api.telegram.org/bot" + env("TELEGRAM_BOT_TOKEN") + "/" + method,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(6000),
    },
  );
  return r.ok && (await r.json()).ok;
}
