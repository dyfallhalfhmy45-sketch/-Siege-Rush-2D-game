// Edge Function: create-checkout
// يستقبل {pack} من العميل فقط. السعر والمكافأة يُقرآن من جدول packs على الخادم، ولا يملك العميل أي حقل للسعر.
// النشر (JWT مفعّل افتراضياً، لازم تسجيل الدخول المجهول):  supabase functions deploy create-checkout
// الأسرار: PAY_PROVIDER, MOYASAR_SECRET_KEY (أو TAP_SECRET_KEY), SITE_URL (مثل https://user.github.io/qantara), ALLOWED_ORIGIN
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { provider, PROVIDER } from "../_shared/providers.ts";

const ORIGIN = Deno.env.get("ALLOWED_ORIGIN") ?? "";
const cors = {
  "Access-Control-Allow-Origin": ORIGIN, "Vary": "Origin",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  if (ORIGIN && req.headers.get("origin") && req.headers.get("origin") !== ORIGIN) return json({ error: "origin" }, 403);

  const url = Deno.env.get("SUPABASE_URL")!;
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  // 1) هوية اللاعب من الـ JWT (لا من جسم الطلب)
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: u, error: ue } = await admin.auth.getUser(token);
  if (ue || !u?.user) return json({ error: "auth" }, 401);
  const userId = u.user.id;

  // 2) تحقق من الحزمة وجلب السعر من الخادم
  let body: { pack?: unknown };
  try { body = await req.json(); } catch { return json({ error: "json" }, 400); }
  const packId = typeof body.pack === "string" ? body.pack : "";
  const { data: pack } = await admin.from("packs").select("pack,price_halalas").eq("pack", packId).maybeSingle();
  if (!pack) return json({ error: "unknown pack" }, 400);

  // 3) حدّ بسيط ضد الإغراق: 5 طلبات معلّقة كحد أقصى خلال 10 دقائق
  const since = new Date(Date.now() - 10 * 60_000).toISOString();
  const { count } = await admin.from("orders").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("status", "pending").gte("created_at", since);
  if ((count ?? 0) >= 5) return json({ error: "too many pending orders" }, 429);

  // 4) إنشاء الطلب ثم جلسة الدفع
  const { data: order, error: oe } = await admin.from("orders").insert({ user_id: userId, pack: pack.pack, price_halalas: pack.price_halalas, provider: PROVIDER }).select("id").single();
  if (oe || !order) return json({ error: "order" }, 500);
  const site = (Deno.env.get("SITE_URL") ?? "").replace(/\/$/, "");
  try {
    const out = await provider().createCheckout({
      orderId: order.id, pack: pack.pack, amount: pack.price_halalas, description: `Qantara - ${pack.pack}`,
      successUrl: `${site}/?paid=1&order=${order.id}`, backUrl: site + "/",
    });
    await admin.from("orders").update({ provider_ref: out.ref }).eq("id", order.id);
    return json({ url: out.url, order: order.id });
  } catch (e) {
    console.error("checkout", String(e));
    await admin.from("orders").delete().eq("id", order.id);
    return json({ error: "provider" }, 502);
  }
});
