// E-mailverzending. Twee aanbieders, gekozen via EMAIL_PROVIDER:
// - "resend"  (standaard, huidige situatie)
// - "ahasend" (nieuw; actief zodra EMAIL_PROVIDER=ahasend)
// Resend blijft werken tot de overstap is goedgekeurd.

export const PDF_FILENAME = "uitslag-budgetnoodpakket.pdf";

export function parseFrom(from) {
  const m = /^\s*(.*?)\s*<([^>]+)>\s*$/.exec(from || "");
  return m ? { name: m[1] || undefined, email: m[2] } : { email: String(from || "").trim() };
}

export class ProviderError extends Error {
  constructor(provider, status, detail) {
    super(`${provider} ${status}${detail ? `: ${detail}` : ""}`);
    this.provider = provider;
    this.status = status;
  }
}

export async function sendViaResend({ env, from, to, subject, html, text, pdf, idempotencyKey, fetchImpl = fetch }) {
  const res = await fetchImpl("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json", "Idempotency-Key": idempotencyKey },
    body: JSON.stringify({
      from, to: [to], subject, html, text,
      attachments: [{ filename: PDF_FILENAME, content: Buffer.from(pdf).toString("base64") }],
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.id) throw new ProviderError("Resend", res.status, `${data.name || ""} ${data.message || ""}`.trim());
  return data.id;
}

// AhaSend API v2: POST /v2/accounts/{account_id}/messages
export async function sendViaAhaSend({ env, from, to, subject, html, text, pdf, idempotencyKey, fetchImpl = fetch }) {
  const url = `https://api.ahasend.com/v2/accounts/${encodeURIComponent(env.AHASEND_ACCOUNT_ID)}/messages`;
  const body = {
    from: parseFrom(from),
    recipients: [{ email: to }],
    subject,
    html_content: html,
    text_content: text,
    attachments: [{ file_name: PDF_FILENAME, content_type: "application/pdf", base64: true, data: Buffer.from(pdf).toString("base64") }],
  };
  if (env.AHASEND_SANDBOX === "true") body.sandbox = true;
  const res = await fetchImpl(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${env.AHASEND_API_KEY}`, "Content-Type": "application/json", "Idempotency-Key": idempotencyKey },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  // 202 kan toch een geweigerde ontvanger bevatten: status per bericht controleren.
  const msg = Array.isArray(data?.data) ? data.data[0] : null;
  if (res.status !== 202 && res.status !== 200) throw new ProviderError("AhaSend", res.status, data?.message || "");
  if (!msg || !msg.id || !["queued", "scheduled"].includes(msg.status)) {
    throw new ProviderError("AhaSend", res.status, `status ${msg?.status || "onbekend"}`);
  }
  return msg.id;
}

export function activeProvider(env = process.env) {
  const p = (env.EMAIL_PROVIDER || "resend").toLowerCase();
  if (p === "ahasend") {
    return env.AHASEND_API_KEY && env.AHASEND_ACCOUNT_ID ? { name: "ahasend", send: sendViaAhaSend } : null;
  }
  return env.RESEND_API_KEY ? { name: "resend", send: sendViaResend } : null;
}
