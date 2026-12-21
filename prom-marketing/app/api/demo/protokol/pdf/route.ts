import { protokolPdf } from "@/lib/pdf/protokol-document";
import { imeNaFail, izgradiIzgled } from "@/lib/protokol/logika";
import { chetiJson, otgovorGreshka, proveriProtokol } from "@/lib/protokol/proverka";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

/**
 * POST /api/demo/protokol/pdf — подписаният протокол (JSON) → PDF.
 *
 * Демото пази протоколите само на телефона на техника. Маршрутът не записва
 * нищо и не логва данни. Проверката (zod, фирма, техник, SHA-256) е обща с
 * имейла — lib/protokol/proverka.ts.
 */
export async function POST(request: Request) {
  const t = await chetiJson(request);
  if (!t.ok) return otgovorGreshka(t);
  const p = proveriProtokol(t.json);
  if (!p.ok) return otgovorGreshka(p);
  try {
    const buffer = await protokolPdf(izgradiIzgled(p.zapis, p.firma));
    return new Response(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${imeNaFail(p.zapis.sadarzhanie.nomer, p.zapis.sadarzhanie.obekt.ime)}"`,
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex",
      },
    });
  } catch {
    // Без данни в лога — само че е имало грешка.
    console.error("demo/protokol/pdf: грешка при създаването на PDF");
    return otgovorGreshka({ ok: false, status: 500, greshka: "PDF-ът не се създаде. Опитайте пак." });
  }
}
