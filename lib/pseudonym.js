// Pseudonimisering met HMAC-SHA256 en een geheime sleutel die alleen op de
// server staat (PSEUDONYM_SECRET). De uitkomst is niet terug te rekenen
// zonder die sleutel, maar blijft juridisch een gepseudonimiseerd
// persoonsgegeven, geen anoniem gegeven.

import { createHmac } from "node:crypto";

export function pseudonym(secret, purpose, value) {
  if (!secret) throw new Error("PSEUDONYM_SECRET ontbreekt");
  return createHmac("sha256", secret).update(`${purpose}:${value}`).digest("hex");
}

// IP-adres van de bezoeker zoals Netlify het doorgeeft. Wordt nooit
// opgeslagen of gelogd; alleen gebruikt om een HMAC-sleutel te maken.
export function clientIp(headers) {
  const get = (k) => (typeof headers?.get === "function" ? headers.get(k) : headers?.[k]) || "";
  const ip = get("x-nf-client-connection-ip") || get("x-forwarded-for").split(",")[0].trim() || get("x-real-ip");
  return ip || "onbekend";
}
