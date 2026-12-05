// Edge Function: payment-webhook  (يُنشر بدون JWT لأن البوابة هي المتصل: supabase functions deploy payment-webhook --no-verify-jwt)
// في لوحة البوابة ضع الرابط:  https://<project>.supabase.co/functions/v1/payment-webhook
// Moyasar: Dashboard → Settings → Webhooks (الحدث payment_paid) وضع نفس السر في MOYASAR_WEBHOOK_SECRET.
// الأسرار: PAY_PROVIDER, MOYASAR_SECRET_KEY / MOYASAR_WEBHOOK_SECRET (أو TAP_SECRET_KEY)
//
// الخطوات: (1) التحقق من سر الإشعار (2) جلب الدفعة من API البوابة (المصدر الموثوق) (3) مطابقة الطلب
// (4) credit_purchase على الخادم تتحقق من السعر مقابل جدول packs وتمنع التكرار بـ event_id.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { provider, PROVIDER } from "../_shared/providers.ts";

const ok = (m: string) => new Response(m, { status: 200 });

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("method", { status: 405 });
  let body: unknown;
  try { body = await req.json(); } catch { return new Response("json", { status: 400 }); }

  const p = provider();
  const w = p.parseWebhook(body as never);
  if (w.reject) return new Response("forbidden", { status: 401 });
  if (w.ignore || !w.paymentId) return ok("ignored");        // أنواع أخرى (فشل/استرجاع/تحقق) تُتجاهل بنجاح

  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  let pay;
  try { pay = await p.fetchPayment(w.paymentId); }
  catch (e) { console.error("fetchPayment", String(e)); return new Response("retry", { status: 500 }); } // البوابة ستعيد المحاولة
  if (pay.status !== "paid") return ok("not paid");
  if (pay.currency.toUpperCase() !== "SAR") { console.error("currency", pay.currency); return ok("rejected"); }

  // مطابقة الطلب: بمعرّفه في metadata/reference، وإلا بمرجع الفاتورة المخزّن عند الإنشاء
  let orderId = pay.orderRef;
  if (!orderId && pay.invoiceId) {
    const { data } = await sb.from("orders").select("id").eq("provider_ref", pay.invoiceId).maybeSingle();
    orderId = data?.id ?? null;
  }
  if (!orderId) { console.error("no order for payment", pay.id); return ok("no_order"); }
  // تحقق إضافي: مرجع الفاتورة المخزّن عند إنشاء الطلب يجب أن يطابق فاتورة الدفعة
  if (pay.invoiceId) {
    const { data: o } = await sb.from("orders").select("provider_ref").eq("id", orderId).maybeSingle();
    if (o?.provider_ref && o.provider_ref !== pay.invoiceId) { console.error("invoice mismatch", orderId); return ok("rejected"); }
  }

  const { data: res, error } = await sb.rpc("credit_purchase", { p_event: `${PROVIDER}:${pay.id}`, p_order: orderId, p_amount: pay.amount, p_provider: PROVIDER });
  if (error) { console.error("rpc", error.message); return new Response("retry", { status: 500 }); }
  if (res === "price_mismatch") console.error("PRICE MISMATCH", { order: orderId, paid: pay.amount });
  return ok(String(res));                                    // credited | already_paid | duplicate_event | price_mismatch | no_order
});
