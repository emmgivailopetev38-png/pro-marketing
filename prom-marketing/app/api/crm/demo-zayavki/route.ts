import { NextResponse } from "next/server";
import { checkHermesAuth } from "@/lib/crm/auth";
import { zayavkiZaStroitel } from "@/lib/demo/zayavki";
import { ekipKontekst } from "@/lib/demo/zayavki-kontekst";
import { isZayavkaStatus, type ZayavkaStatus } from "@/lib/demo/zayavki-rules";
import { partnerKontekst, partnerZayavkiZaStroitel } from "@/lib/partnyor/demo-zayavki";

export const dynamic = "force-dynamic";

/**
 * GET /api/crm/demo-zayavki — поръчките за лично демо за задачата на Мака (17.12.2026).
 *   ?status=nova,problem,v_rabota   (по подразбиране: nova + заседналите v_rabota)
 *   ?izvor=ekip|partnyor|vsichki    (по подразбиране: vsichki)
 *
 * ⛔ Мост само за Ивайло (Bearer): чете и поръчките на партньора, но никога не ги
 * смесва с CRM-а на екипа — всеки ред носи izvor и своя контекст.
 */
export async function GET(request: Request) {
  if (!checkHermesAuth(request)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const p = new URL(request.url).searchParams;
  const surov = (p.get("status") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const statusi: ZayavkaStatus[] = surov.filter(isZayavkaStatus);
  if (surov.length > 0 && statusi.length !== surov.length) return NextResponse.json({ ok: false, error: "status: nova, v_rabota, gotovo, problem, otkazana" }, { status: 400 });
  const poPodrazbirane = statusi.length === 0;
  const st: ZayavkaStatus[] = poPodrazbirane ? ["nova", "v_rabota"] : statusi;
  const izvor = p.get("izvor") ?? "vsichki";
  if (!["ekip", "partnyor", "vsichki"].includes(izvor)) return NextResponse.json({ ok: false, error: "izvor: ekip | partnyor | vsichki" }, { status: 400 });

  const items: unknown[] = [];
  if (izvor !== "partnyor") {
    for (const r of await zayavkiZaStroitel(st, poPodrazbirane)) {
      items.push({ izvor: "ekip", ...r, kontekst: await ekipKontekst(r) });
    }
  }
  if (izvor !== "ekip") {
    for (const r of await partnerZayavkiZaStroitel(st, poPodrazbirane)) {
      items.push({ izvor: "partnyor", ...r, kontekst: await partnerKontekst(r) });
    }
  }
  return NextResponse.json({ ok: true, count: items.length, items });
}
