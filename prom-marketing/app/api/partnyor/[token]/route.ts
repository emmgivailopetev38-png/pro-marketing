import { NextResponse } from "next/server";
import { z } from "zod";
import { addLead, createShowcase, logIshod, partnerByToken, postPartnerMessage, requestIvailo, requestPayment } from "@/lib/partnyor/repository";
import { ISHODI, LIMITI, chist, isEik, isIshod, isValidToken } from "@/lib/partnyor/rules";
import { tgIskane, tgPlashtane, tgSaobshtenie } from "@/lib/partnyor/notify";
import { dobaviPartnerZayavka, sazdaiPartnerZayavka } from "@/lib/partnyor/demo-zayavki";
import { pratiPartnerDemoImeil, zapaziPartnerSaobshtenie } from "@/lib/partnyor/demo-imeil";
import { validirajZadanie } from "@/lib/demo/zayavki-rules";
import { showcaseUrl } from "@/lib/partnyor/rules";
import { showcaseText } from "@/lib/partnyor/tekstove";
import { MIN_CENA, USLUGI, evro } from "@/lib/site/targovci";

export const dynamic = "force-dynamic";

/**
 * POST /api/partnyor/<token> — действията на партньора от портала му.
 * Токенът се проверява при всяка заявка; всичко е вързано с неговия partner_id.
 * Известията отиват САМО при Ивайло (lib/partnyor/notify.ts).
 */

const s = (max: number) => z.string().max(max).optional().default("");
const uuid = z.string().uuid();
const kogaShema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional();

const schema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("add_lead"),
    company: z.string().min(1).max(LIMITI.kratko),
    person: s(LIMITI.kratko),
    phone: s(40),
    email: s(LIMITI.kratko),
    city: s(60),
    industry: s(LIMITI.kratko),
    need: s(LIMITI.belezhka),
    note: s(LIMITI.belezhka),
  }),
  z.object({ action: z.literal("ishod"), lead_id: uuid, ishod: z.string().max(20), note: s(LIMITI.belezhka), next: kogaShema }),
  // 17.12.2026: „🎁 Поръчай демо страница“ — заданието (zadanie) + по желание записът; note остава за старите клиенти.
  z.object({ action: z.literal("demo"), lead_id: uuid, note: s(LIMITI.belezhka), zadanie: s(6000), zapis_url: s(1000) }),
  z.object({ action: z.literal("demo_dobavi"), zayavka_id: uuid, tekst: z.string().min(1).max(2000) }),
  z.object({ action: z.literal("demo_saobshtenie"), zayavka_id: uuid, tekst: z.string().max(2000) }),
  z.object({ action: z.literal("demo_imeil"), zayavka_id: uuid, tema: z.string().max(200), tekst: z.string().max(2000) }),
  z.object({
    action: z.literal("payment"),
    lead_id: uuid,
    firma: z.string().min(1).max(LIMITI.kratko),
    eik: s(13),
    mol: s(LIMITI.kratko),
    adres: s(LIMITI.sredno),
    email: s(LIMITI.kratko),
    usluga: z.string().max(40),
    suma: z.number().positive().max(1_000_000),
    vid: z.enum(["proforma", "stripe"]),
    note: s(LIMITI.belezhka),
  }),
  z.object({ action: z.literal("showcase"), lead_id: uuid.optional(), title: z.string().min(1).max(LIMITI.kratko), videos: z.array(z.string().max(40)).max(20) }),
  z.object({ action: z.literal("message"), text: z.string().min(1).max(LIMITI.saobshtenie) }),
]);

const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });

/** „2026-12-18“ → 09:00 софийско време (UTC+2 през зимата; достатъчно точно за напомняне). */
function kogaIso(d: string | undefined): string | undefined {
  if (!d) return undefined;
  const t = new Date(`${d}T07:00:00Z`);
  return Number.isNaN(t.getTime()) ? undefined : t.toISOString();
}

export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!isValidToken(token)) return bad("Not found", 404);
  const partner = await partnerByToken(token);
  if (!partner) return bad("Not found", 404);
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return bad("Невалидни данни");
  const d = parsed.data;

  switch (d.action) {
    case "add_lead": {
      const r = await addLead(partner, d);
      if (!r.ok) return bad(r.error);
      return NextResponse.json({ ok: true, message: `„${r.data.company}“ е в списъка ти.` });
    }
    case "ishod": {
      if (!isIshod(d.ishod)) return bad("Невалиден избор");
      const r = await logIshod(partner, d.lead_id, d.ishod, d.note, kogaIso(d.next));
      if (!r.ok) return bad(r.error);
      if (ISHODI[d.ishod].kamIvailo) await tgIskane(partner, r.data.lead, "meeting_request", chist(d.note)).catch(() => false);
      return NextResponse.json({
        ok: true,
        message: ISHODI[d.ishod].kamIvailo ? "Записано. Ивайло вече знае и ще ти се обади за час." : "Записано 👍",
      });
    }
    case "demo": {
      const zadanie = d.zadanie || d.note;
      const v = validirajZadanie(zadanie);
      if (!v.ok) return bad(v.greshka);
      // Поръчката първо: ако не мине (вече има отворена), не пишем нищо друго.
      const z = await sazdaiPartnerZayavka(partner, d.lead_id, zadanie, d.zapis_url);
      if (!z.ok) return bad(z.error);
      // Досегашният запис „🎬 Поиска демо“ остава (Telegram вече тръгна от поръчката).
      await requestIvailo(partner, d.lead_id, "demo_request", v.text.slice(0, LIMITI.belezhka));
      return NextResponse.json({ ok: true, message: "Поръчано. Демото ще се появи тук под фирмата, щом е готово. Ще ти пиша в чата." });
    }
    case "demo_dobavi": {
      const r = await dobaviPartnerZayavka(partner, d.zayavka_id, d.tekst);
      if (!r.ok) return bad(r.error);
      return NextResponse.json({ ok: true, message: "Добавено към поръчката." });
    }
    case "demo_saobshtenie": {
      const r = await zapaziPartnerSaobshtenie(partner, d.zayavka_id, d.tekst);
      if (!r.ok) return bad(r.error);
      return NextResponse.json({ ok: true, message: "Запазено." });
    }
    case "demo_imeil": {
      const r = await pratiPartnerDemoImeil(partner, d.zayavka_id, d.tema, d.tekst);
      if (!r.ok) return bad(r.error);
      return NextResponse.json({ ok: true, message: `Пратено на ${r.data.to}. Отговорите идват при теб.` });
    }
    case "payment": {
      if (!USLUGI.some((u) => u.id === d.usluga)) return bad("Избери услуга");
      if (d.suma < MIN_CENA) return bad(`Цената е от ${evro(MIN_CENA)} без ДДС нагоре. За уговорка отпреди 24.12.2026 пиши на Ивайло.`);
      if (d.vid === "proforma" && !isEik(d.eik)) return bad("За проформа трябва ЕИК (9 или 13 цифри)");
      const data = {
        firma: chist(d.firma, LIMITI.kratko),
        eik: chist(d.eik, 13),
        mol: chist(d.mol, LIMITI.kratko),
        adres: chist(d.adres, LIMITI.sredno),
        email: chist(d.email, LIMITI.kratko),
        usluga: d.usluga,
        suma: Math.round(d.suma * 100) / 100,
        vid: d.vid,
        note: chist(d.note),
      };
      const r = await requestPayment(partner, d.lead_id, data);
      if (!r.ok) return bad(r.error);
      await tgPlashtane(partner, r.data, data).catch(() => false);
      return NextResponse.json({ ok: true, message: "Изпратено на Ивайло. Той издава документа и ти пише." });
    }
    case "showcase": {
      const r = await createShowcase(partner, d.lead_id ?? null, d.title, d.videos);
      if (!r.ok) return bad(r.error);
      return NextResponse.json({
        ok: true,
        message: "Линкът е готов 🎬",
        url: showcaseUrl(partner.slug, r.data.code),
        text: showcaseText(partner.slug, r.data.code),
      });
    }
    case "message": {
      const r = await postPartnerMessage(partner.id, d.text, false);
      if (!r.ok) return bad(r.error);
      await tgSaobshtenie(partner, chist(d.text)).catch(() => false);
      return NextResponse.json({ ok: true, message: "Изпратено на Ивайло." });
    }
  }
}
