import { admin, caller, env, json } from "../_shared/api.ts";
const enc = new TextEncoder();
async function hmac(secret: BufferSource, body: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    secret,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return crypto.subtle.sign("HMAC", key, enc.encode(body));
}
async function verify(data: string, widget: boolean) {
  const params = new URLSearchParams(data),
    hash = params.get("hash"),
    time = Number(params.get("auth_date"));
  if (
    !hash || !Number.isFinite(time) ||
    Math.abs(Date.now() / 1000 - time) > 300 || !env("TELEGRAM_BOT_TOKEN")
  ) throw Error();
  params.delete("hash");
  if (new Set(params.keys()).size !== Array.from(params).length) throw Error();
  params.sort();
  const body = Array.from(params, ([k, v]) => k + "=" + v).join("\n"),
    token = env("TELEGRAM_BOT_TOKEN");
  const secret = widget
    ? await crypto.subtle.digest("SHA-256", enc.encode(token))
    : await hmac(enc.encode("WebAppData"), token);
  const sig = new Uint8Array(await hmac(secret, body));
  if (
    !/^[a-f0-9]{64}$/.test(hash) ||
    sig.reduce(
      (m, v, i) => m | (v ^ parseInt(hash.slice(i * 2, i * 2 + 2), 16)),
      0,
    )
  ) throw Error();
  const identity = widget
    ? Object.fromEntries(params)
    : JSON.parse(params.get("user") || "{}");
  if (!Number.isSafeInteger(+identity.id) || +identity.id <= 0) throw Error();
  return identity;
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return json({});
  try {
    const input = await req.json();
    if (input.vapid) return json({ key: env("VAPID_PUBLIC_KEY") });
    const t = await verify(
      input.widget
        ? new URLSearchParams(input.widget).toString()
        : input.initData,
      !!input.widget,
    );
    const db = admin(), tgid = Number(t.id);
    const { data: link, error } = await db.from("telegram_links").select(
      "user_id",
    ).eq("telegram_id", tgid).maybeSingle();
    if (error) throw error;
    let account = link?.user_id;
    if (input.link) {
      const user = await caller(req);
      if (!user || (account && account !== user.id)) {
        return json({ error: "Account conflict" }, 409);
      }
      account = user.id;
    } else if (!account) {
      const legacy = await db.from("users").select("id").eq("telegram_id", tgid)
        .maybeSingle();
      if (legacy.data) {
        const old = await db.auth.admin.getUserById(legacy.data.id);
        if (old.data.user?.email !== "tg_" + tgid + "@alatau.app") {
          throw Error();
        }
        account = legacy.data.id;
      } else {
        const created = await db.auth.admin.createUser({
          email: crypto.randomUUID() + "@telegram.invalid",
          email_confirm: true,
          app_metadata: { telegram: tgid },
        });
        if (!created.data.user) throw Error();
        account = created.data.user.id;
        await db.from("users").update({
          first_name: t.first_name,
          last_name: t.last_name,
          username: t.username,
          avatar_url: t.photo_url,
        }).eq("id", account);
      }
    }
    const bound = await db.rpc("telegram_binding", { tgid, account });
    if (bound.error) throw bound.error;
    if (input.link) return json({ linked: true });
    const user = (await db.auth.admin.getUserById(account)).data.user;
    if (!user?.email) throw Error();
    const { data, error: err } = await db.auth.admin.generateLink({
      type: "magiclink",
      email: user.email,
    });
    if (err || data.user.id !== account) throw Error();
    const auth = await admin().auth.verifyOtp({
      token_hash: data.properties.hashed_token,
      type: "email",
    });
    if (!auth.data.session || auth.data.user?.id !== account) throw Error();
    return json({ session: auth.data.session });
  } catch {
    return json({ error: "Telegram authentication failed" }, 401);
  }
});
