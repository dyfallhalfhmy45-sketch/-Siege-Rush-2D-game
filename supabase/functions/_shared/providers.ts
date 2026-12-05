// طبقة بوابات الدفع. بوابة واحدة تُختار بالمتغير PAY_PROVIDER = moyasar | tap
// مبدأ الأمان: الـ webhook مجرد "إشعار"؛ الحقيقة تُجلب دائماً من API البوابة بالمفتاح السري (fetchPayment).
// فلا يمكن لأحد تزوير دفعة بإرسال JSON مصطنع.

export type PayStatus = "paid" | "pending" | "failed";
export interface Payment { id: string; status: PayStatus; amount: number; currency: string; orderRef: string | null; invoiceId: string | null }
export interface CheckoutIn { orderId: string; pack: string; amount: number; description: string; successUrl: string; backUrl: string }

const env = (k: string) => Deno.env.get(k) ?? "";
export const PROVIDER = (env("PAY_PROVIDER") || "moyasar").toLowerCase();

export function safeEq(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

/* ---------------- Moyasar ---------------- */
const moyasarAuth = () => "Basic " + btoa(env("MOYASAR_SECRET_KEY") + ":");
const moyasar = {
  async createCheckout(c: CheckoutIn) {
    const r = await fetch("https://api.moyasar.com/v1/invoices", {
      method: "POST", headers: { Authorization: moyasarAuth(), "Content-Type": "application/json" },
      body: JSON.stringify({ amount: c.amount, currency: "SAR", description: c.description, success_url: c.successUrl, back_url: c.backUrl, metadata: { order_id: c.orderId, pack: c.pack } }),
    });
    const j = await r.json();
    if (!r.ok || !j.id || !j.url) throw new Error("moyasar invoice failed: " + r.status);
    return { ref: String(j.id), url: String(j.url) };
  },
  // يرجع معرّف الدفعة إن كان الإشعار "دفعة مدفوعة" وسره صحيح
  parseWebhook(body: any): { paymentId: string | null; ignore?: boolean; reject?: boolean } {
    const secret = env("MOYASAR_WEBHOOK_SECRET");
    if (!secret || typeof body?.secret_token !== "string" || !safeEq(body.secret_token, secret)) return { paymentId: null, reject: true };
    // PAY_ENV=test|live: يمنع أن تُحتسب دفعة اختبار في الإنتاج (أو العكس). Moyasar ترسل الحقل live في الإشعار
    const pe = env("PAY_ENV");
    if (pe && typeof body.live === "boolean" && body.live !== (pe === "live")) return { paymentId: null, ignore: true };
    if (body.type !== "payment_paid" || !body?.data?.id) return { paymentId: null, ignore: true };
    return { paymentId: String(body.data.id) };
  },
  async fetchPayment(id: string): Promise<Payment> {
    const r = await fetch("https://api.moyasar.com/v1/payments/" + encodeURIComponent(id), { headers: { Authorization: moyasarAuth() } });
    if (!r.ok) throw new Error("moyasar fetch " + r.status);
    const p = await r.json();
    let orderRef: string | null = p.metadata?.order_id ? String(p.metadata.order_id) : null;
    const invoiceId: string | null = p.invoice_id ? String(p.invoice_id) : null;
    // metadata للفاتورة قد لا تنتقل للدفعة: نقرأها من الفاتورة نفسها ونتأكد أنها مدفوعة بنفس المبلغ
    if (invoiceId) {
      const ri = await fetch("https://api.moyasar.com/v1/invoices/" + encodeURIComponent(invoiceId), { headers: { Authorization: moyasarAuth() } });
      if (ri.ok) {
        const inv = await ri.json();
        if (inv.status !== "paid" || Number(inv.amount) !== Number(p.amount)) return { id: String(p.id), status: "pending", amount: Number(p.amount), currency: String(p.currency ?? ""), orderRef: null, invoiceId };
        if (!orderRef && inv.metadata?.order_id) orderRef = String(inv.metadata.order_id);
      }
    }
    return {
      id: String(p.id), status: p.status === "paid" ? "paid" : p.status === "failed" ? "failed" : "pending",
      amount: Number(p.amount), currency: String(p.currency ?? ""), orderRef, invoiceId,
    };
  },
};

/* ---------------- Tap Payments (لم أختبره مع حساب حقيقي: راجع أسماء الحقول في وثائق Tap) ---------------- */
const tap = {
  async createCheckout(c: CheckoutIn) {
    const r = await fetch("https://api.tap.company/v2/charges", {
      method: "POST", headers: { Authorization: "Bearer " + env("TAP_SECRET_KEY"), "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: c.amount / 100, currency: "SAR", description: c.description, threeDSecure: true,
        customer: { first_name: "Player" }, source: { id: "src_all" },
        reference: { order: c.orderId }, metadata: { order_id: c.orderId, pack: c.pack },
        redirect: { url: c.successUrl }, post: { url: env("SUPABASE_URL") + "/functions/v1/payment-webhook" },
      }),
    });
    const j = await r.json();
    if (!r.ok || !j.id || !j.transaction?.url) throw new Error("tap charge failed: " + r.status);
    return { ref: String(j.id), url: String(j.transaction.url) };
  },
  parseWebhook(body: any) {
    if (!body?.id || typeof body.id !== "string" || !body.id.startsWith("chg_")) return { paymentId: null, ignore: true };
    return { paymentId: body.id as string }; // لا يُوثَق بالمحتوى؛ fetchPayment هو الفيصل
  },
  async fetchPayment(id: string): Promise<Payment> {
    const r = await fetch("https://api.tap.company/v2/charges/" + encodeURIComponent(id), { headers: { Authorization: "Bearer " + env("TAP_SECRET_KEY") } });
    if (!r.ok) throw new Error("tap fetch " + r.status);
    const p = await r.json();
    return {
      id: String(p.id), status: p.status === "CAPTURED" ? "paid" : ["FAILED", "DECLINED", "CANCELLED", "ABANDONED", "VOID"].includes(p.status) ? "failed" : "pending",
      amount: Math.round(Number(p.amount) * 100), currency: String(p.currency ?? ""), orderRef: p.reference?.order ?? p.metadata?.order_id ?? null, invoiceId: String(p.id),
    };
  },
};

const table: Record<string, typeof moyasar> = { moyasar, tap: tap as unknown as typeof moyasar };
export const provider = () => { const p = table[PROVIDER]; if (!p) throw new Error("unknown PAY_PROVIDER " + PROVIDER); return p; };
