import { protokolPdf } from "@/lib/pdf/protokol-document";
import { relayFromAddress } from "@/lib/email/relay-from";
import { sendRelayEmail } from "@/lib/email/resend";
import { imeilKonfig, nadLimita, nameriAdresat, poslednitePratki, veche, zapishiPratka } from "@/lib/protokol/imeil-server";
import { imeNaFail, izgradiIzgled } from "@/lib/protokol/logika";
import { izgradiPismo } from "@/lib/protokol/pismo";
import { chetiJson, otgovorGreshka, proveriProtokol } from "@/lib/protokol/proverka";
import { TISOFT_ZNAK_PNG } from "@/lib/protokol/znak-png";
import { createServiceClient } from "@/lib/supabase/service";
import { ownerEmail } from "@/lib/team/notify";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const greshka = (status: number, poruka: string) => otgovorGreshka({ ok: false, status, greshka: poruka });

/**
 * POST /api/demo/protokol/email — { zapis, do } → подписаният PDF по имейл.
 *
 * Същата проверка като PDF маршрута (zod, фирма, техник, SHA-256). Адресът е
 * само от белия списък на фирмата (`do` е ключ, не адрес). Собственикът е
 * Reply-To и скрито копие. Таван: 10 на час и 30 на ден за фирма, по CRM
 * записите. Всяко пращане влиза в картона като email_sent.
 */
export async function POST(request: Request) {
  const t = await chetiJson(request);
  if (!t.ok) return otgovorGreshka(t);
  const tyalo = (t.json ?? {}) as { zapis?: unknown; do?: unknown };
  const p = proveriProtokol(tyalo.zapis);
  if (!p.ok) return otgovorGreshka(p);

  const konf = imeilKonfig(p.firma.slug);
  if (!konf) return greshka(404, "В това демо писмото не се праща.");
  const adresat = nameriAdresat(p.firma.slug, typeof tyalo.do === "string" ? tyalo.do : "");
  if (!adresat) return greshka(400, "Този адрес не е в списъка.");

  const sega = new Date();
  const sb = createServiceClient();
  const pratki = await poslednitePratki(sb, konf.contactId, sega);
  const vreme = sega.toISOString();
  const sobstvenik = ownerEmail();
  const kopie = adresat.email.toLowerCase() !== sobstvenik.toLowerCase();
  if (veche(pratki, p.zapis.odit.hash, adresat.email, sega)) {
    return Response.json({ ok: true, do: adresat.etiket, vreme, kopie, povtorno: true }, { headers: { "Cache-Control": "no-store" } });
  }
  if (nadLimita(pratki, sega)) return greshka(429, "Таванът на демото е достигнат: до 10 писма на час и 30 на ден.");

  const ot = relayFromAddress();
  if (!ot) return greshka(500, "Липсва подател за писмата. Писмото не тръгна.");

  let pdf: Buffer;
  try {
    pdf = await protokolPdf(izgradiIzgled(p.zapis, p.firma));
  } catch {
    console.error("demo/protokol/email: грешка при създаването на PDF");
    return greshka(500, "PDF-ът не се създаде. Писмото не тръгна.");
  }

  const pismo = izgradiPismo(p.zapis, p.firma);
  const r = await sendRelayEmail({
    from: `${p.firma.kratko} · Протоколи <${ot}>`,
    to: adresat.email,
    ...(kopie ? { bcc: sobstvenik } : {}),
    replyTo: sobstvenik,
    subject: pismo.tema,
    html: pismo.html,
    text: pismo.tekst,
    attachments: [
      { filename: imeNaFail(p.zapis.sadarzhanie.nomer, p.zapis.sadarzhanie.obekt.ime), content: pdf.toString("base64"), contentType: "application/pdf" },
      ...(p.firma.logo === "tisoft" ? [{ filename: "znak.png", content: TISOFT_ZNAK_PNG, contentType: "image/png", contentId: "znak" }] : []),
    ],
    tags: [{ name: "demo", value: "protokol" }],
  });
  if (r.error) {
    console.error(`demo/protokol/email: Resend отказа (${r.statusCode ?? "?"})`);
    return greshka(502, r.statusCode === 429 ? "Пощата е заета. Опитайте пак след минута." : "Писмото не тръгна. Опитайте пак след минута.");
  }

  const zapisano = await zapishiPratka(sb, { contactId: konf.contactId, zapis: p.zapis, email: adresat.email, proba: adresat.proba, resendId: r.id, sega });
  if (!zapisano) console.error("demo/protokol/email: писмото тръгна, но записът в CRM-а не стана");

  return Response.json({ ok: true, do: adresat.etiket, vreme, kopie }, { headers: { "Cache-Control": "no-store" } });
}
