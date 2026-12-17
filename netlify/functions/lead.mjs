// Серверная функция Netlify: принимает заявку с сайта и пересылает её в Telegram.
// Токен бота и ID чата хранятся в настройках Netlify (переменные окружения),
// а не в коде — поэтому их не видно ни на сайте, ни на GitHub.
//   TELEGRAM_TOKEN   — токен бота от @BotFather
//   TELEGRAM_CHAT_ID — твой ID в Telegram (куда слать заявки)

const clean = (v, max) => String(v ?? "").trim().slice(0, max);

export default async (req) => {
  if (req.method !== "POST") return new Response("Method Not Allowed", { status: 405 });

  const { TELEGRAM_TOKEN: token, TELEGRAM_CHAT_ID: chat } = process.env;
  if (!token || !chat) return Response.json({ ok: false, error: "not_configured" }, { status: 500 });

  let data;
  try { data = await req.json(); } catch { return Response.json({ ok: false, error: "bad_json" }, { status: 400 }); }

  // Ловушка для спам-ботов: настоящий человек это скрытое поле не заполняет
  if (data.website) return Response.json({ ok: true });

  const name = clean(data.name, 80), contact = clean(data.contact, 80);
  const kind = clean(data.kind, 60), msg = clean(data.msg, 1500);
  if (name.length < 2 || contact.length < 4) return Response.json({ ok: false, error: "invalid" }, { status: 400 });

  const text = [
    "🟧 Новая заявка с сайта «Пиксель»",
    "",
    `Имя: ${name}`,
    `Контакт: ${contact}`,
    `Что нужно: ${kind || "—"}`,
    msg ? `\nО бизнесе:\n${msg}` : "",
  ].join("\n");

  const tg = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chat, text }),   // обычный текст, без разметки — нечего «взломать»
  });
  if (!tg.ok) return Response.json({ ok: false, error: "telegram" }, { status: 502 });
  return Response.json({ ok: true });
};

export const config = { path: "/api/lead" };
