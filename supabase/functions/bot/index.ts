import { admin, bot, env, json } from "../_shared/api.ts";
Deno.serve(async (req) => {
  if (
    req.method !== "POST" || !env("TELEGRAM_WEBHOOK_SECRET") ||
    req.headers.get("x-telegram-bot-api-secret-token") !==
      env("TELEGRAM_WEBHOOK_SECRET")
  ) return json({}, 403);
  const { message: m } = await req.json();
  if (
    m?.chat?.type === "private" && m.from?.id === m.chat.id &&
    m.text?.startsWith("/start")
  ) {
    await admin().from("bot_chats").upsert({ telegram_id: m.from.id });
    await bot("sendMessage", {
      chat_id: m.chat.id,
      text:
        "AlaTau · Для уведомлений свяжите Telegram с профилем. При ЧС звоните 112.",
      reply_markup: {
        inline_keyboard: [[{
          text: "Открыть AlaTau",
          web_app: { url: env("APP_URL") + "/app" },
        }], [{ text: "Установить PWA", url: env("APP_URL") + "/#install" }]],
      },
    });
  }
  return json({ ok: true });
});
