import { createHash } from "node:crypto";
import { protokolPdf } from "@/lib/pdf/protokol-document";
import { nameriFirma } from "@/lib/protokol/firmi";
import { imeNaFail, izgradiIzgled, kanonichenTekst, type ProtokolZapis } from "@/lib/protokol/logika";
import { protokolShema } from "@/lib/protokol/shema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

/** Vercel приема до 4,5 MB тяло — оставяме въздух. */
const MAX_BAYTA = 4_200_000;

function greshka(status: number, poruka: string) {
  return Response.json({ ok: false, greshka: poruka }, { status, headers: { "Cache-Control": "no-store" } });
}

/**
 * POST /api/demo/protokol/pdf — подписаният протокол (JSON) → PDF.
 *
 * Демото пази протоколите само на телефона на техника. Маршрутът не записва
 * нищо и не логва данни: прави PDF-а и го връща. Преди това пресмята SHA-256
 * на съдържанието — ако не е същият като подписания, PDF не се прави.
 */
export async function POST(request: Request) {
  if (Number(request.headers.get("content-length") ?? "0") > MAX_BAYTA) {
    return greshka(413, "Протоколът е твърде голям. Пробвайте с по-малка снимка.");
  }
  const tyalo = await request.text().catch(() => "");
  if (!tyalo || tyalo.length > MAX_BAYTA) return greshka(413, "Протоколът е твърде голям. Пробвайте с по-малка снимка.");

  let json: unknown;
  try {
    json = JSON.parse(tyalo);
  } catch {
    return greshka(400, "Невалидни данни.");
  }
  const parsed = protokolShema.safeParse(json);
  if (!parsed.success) return greshka(400, "Невалидни данни в протокола.");
  const zapis: ProtokolZapis = parsed.data;

  const firma = nameriFirma(zapis.sadarzhanie.firma);
  if (!firma) return greshka(404, "Непозната фирма.");
  const tehnik = firma.tehnitsi.find((t) => t.id === zapis.sadarzhanie.tehnik.id);
  if (!tehnik || tehnik.ime !== zapis.sadarzhanie.tehnik.ime.trim()) return greshka(400, "Непознат техник.");

  const hash = createHash("sha256").update(kanonichenTekst(zapis.sadarzhanie), "utf8").digest("hex");
  if (hash !== zapis.odit.hash) return greshka(409, "Протоколът е променян след подписа. Подпишете го отново.");

  try {
    const buffer = await protokolPdf(izgradiIzgled(zapis, firma));
    return new Response(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${imeNaFail(zapis.sadarzhanie.nomer, zapis.sadarzhanie.obekt.ime)}"`,
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex",
      },
    });
  } catch {
    // Без данни в лога — само че е имало грешка.
    console.error("demo/protokol/pdf: грешка при създаването на PDF");
    return greshka(500, "PDF-ът не се създаде. Опитайте пак.");
  }
}
