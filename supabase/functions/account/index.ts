import { admin, caller, json } from "../_shared/api.ts";
// Deletes the caller's own account. The id always comes from the verified session, never from the body.
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return json({});
  if (req.method !== "POST") return json({}, 405);
  const user = await caller(req);
  if (!user) return json({}, 401);
  const db = admin();
  const refusal = (message: string) => {
    const reason = message.match(/blocked:(sos|hike)/)?.[1];
    return reason ? json({ reason }, 409) : json({}, 500);
  };
  const files = await db.rpc("account_files", { account: user.id });
  if (files.error) return refusal(files.error.message);
  for (let i = 0; i < files.data.length; i += 100) {
    const { error } = await db.storage.from("hazards").remove(
      files.data.slice(i, i + 100),
    );
    if (error) return json({}, 500);
  }
  const { error } = await db.rpc("erase_account", { account: user.id });
  return error ? refusal(error.message) : json({ deleted: true });
});
