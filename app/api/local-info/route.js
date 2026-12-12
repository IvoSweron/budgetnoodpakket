import { NextResponse } from "next/server";
import { lookupPostcode, PC4_RE } from "../../../lib/local-info/lookup";

// GET /api/local-info?pc=1234
// De postcode wordt niet opgeslagen en niet gelogd.
export async function GET(request) {
  const pc = (new URL(request.url).searchParams.get("pc") || "").trim();
  if (!PC4_RE.test(pc)) return NextResponse.json({ ok: false, reason: "ongeldige_postcode" }, { status: 400 });
  const info = await lookupPostcode(pc);
  return NextResponse.json(info, {
    status: info.ok ? 200 : info.reason === "postcode_niet_gevonden" ? 404 : 502,
    headers: { "Cache-Control": "public, max-age=86400" },
  });
}
