// Edge Function: gumroad-ping  (انشرها بـ --no-verify-jwt)
// في Gumroad → Settings → Advanced → Ping ضع:  https://<ref>.supabase.co/functions/v1/gumroad-ping?key=<GUMROAD_PING_KEY>
// الأسرار: GUMROAD_PING_KEY (سر عشوائي طويل)، GUMROAD_SELLER_ID، GUMROAD_TOKEN (اختياري للتحقق من البيع عبر API)،
//          GUMROAD_PACKS = {"gryyly":"g1","rcviqt":"g2","opkjaj":"gem1","rtedbw":"gem2","rlymj":"sh8","jxzxt":"starter"}
// ملاحظة: ping في Gumroad لا يحمل توقيعاً، لذا نعتمد على سر الرابط + seller_id + (إن وُجد) التحقق من البيع عبر API.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const sha256 = async (s: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, "0")).join("");

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("method", { status: 405 });
  const key = new URL(req.url).searchParams.get("key") ?? "";
  if (!Deno.env.get("GUMROAD_PING_KEY") || key !== Deno.env.get("GUMROAD_PING_KEY")) return new Response("forbidden", { status: 401 });

  const f = new URLSearchParams(await req.text());
  const gotSeller = (f.get("seller_id") ?? "").trim();
  const wantSeller = (Deno.env.get("GUMROAD_SELLER_ID") ?? "").trim();
  if (!wantSeller || gotSeller !== wantSeller) {
    return new Response("seller", { status: 403 });
  }
  if (f.get("refunded") === "true" || f.get("test") === "true" && Deno.env.get("ALLOW_TEST") !== "1") return new Response("ignored", { status: 200 });

  const saleId = f.get("sale_id") ?? "";
  const playerId = f.get("url_params[player_id]") ?? "";
  const packs = JSON.parse(Deno.env.get("GUMROAD_PACKS") ?? "{}");
  // Gumroad قد يرسل الرابط كاملاً أو الاسم المختصر: نأخذ آخر جزء من المسار (مثل gryyly)
  const slug = (f.get("product_permalink") ?? f.get("permalink") ?? "").split("?")[0].replace(/\/+$/, "").split("/").pop() ?? "";
  const pack = packs[slug];                                          // الحزمة من المنتج، لا من العميل
  if (!saleId || !pack || !/^ID-\d{4}-[A-Z]{3}-[0-9A-F]{12}$/.test(playerId)) return new Response("bad request", { status: 400 });

  const token = Deno.env.get("GUMROAD_TOKEN");
  if (token) {                                                       // تحقق من وجود البيع فعلاً
    const r = await fetch(`https://api.gumroad.com/v2/sales/${encodeURIComponent(saleId)}?access_token=${token}`);
    const j = await r.json().catch(() => null);
    if (!r.ok || !j?.success || j.sale?.refunded) return new Response("sale not verified", { status: 200 });
  }
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data, error } = await sb.rpc("credit_gumroad", { p_event: "gumroad:" + saleId, p_hash: await sha256(playerId), p_pack: pack });
  if (error) { console.error(error.message); return new Response("retry", { status: 500 }); }
  return new Response(String(data), { status: 200 });
});
