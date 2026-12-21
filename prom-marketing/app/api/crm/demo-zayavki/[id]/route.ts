import { NextResponse } from "next/server";
import { z } from "zod";
import { checkHermesAuth } from "@/lib/crm/auth";
import { gotovoZayavka, otkazhiZayavka, problemZayavka, vzemiZayavka } from "@/lib/demo/zayavki";
import { gotovoPartnerZayavka, otkazhiPartnerZayavka, problemPartnerZayavka, vzemiPartnerZayavka } from "@/lib/partnyor/demo-zayavki";

export const dynamic = "force-dynamic";

/**
 * POST /api/crm/demo-zayavki/<id> — задачата на Мака движи една поръчка (17.12.2026).
 *   { izvor: "ekip" | "partnyor", action: "vzemi" | "gotovo" | "problem" | "otkazhi",
 *     demo_path?, tema?, saobshtenie_klient?, belezhka? }
 * vzemi → 200 с реда или 409 „вече се строи“; gotovo → { ok, url, saobshtenie_klient }
 * ({LINK} в съобщението става личният линк); problem → belezhka задължителна.
 */

const schema = z.object({
  izvor: z.enum(["ekip", "partnyor"]),
  action: z.enum(["vzemi", "gotovo", "problem", "otkazhi"]),
  demo_path: z.string().max(200).optional(),
  tema: z.string().max(500).optional(),
  saobshtenie_klient: z.string().max(4000).optional(),
  belezhka: z.string().max(4000).optional(),
});

const err = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!checkHermesAuth(request)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return err("Невалиден id", 404);
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: "Invalid payload", issues: parsed.error.issues }, { status: 400 });
  const d = parsed.data;
  const ekip = d.izvor === "ekip";

  switch (d.action) {
    case "vzemi": {
      const red = ekip ? await vzemiZayavka(id) : await vzemiPartnerZayavka(id);
      if (!red) return err("вече се строи или не е нова", 409);
      return NextResponse.json({ ok: true, item: red });
    }
    case "gotovo": {
      const v = { demo_path: d.demo_path, tema: d.tema, saobshtenie_klient: d.saobshtenie_klient, belezhka: d.belezhka };
      if (ekip) {
        const r = await gotovoZayavka(id, v);
        if (!r.ok) return err(r.greshka);
        return NextResponse.json({ ok: true, url: r.data.url, saobshtenie_klient: r.data.saobshtenie_klient, item: r.data.red });
      }
      const r = await gotovoPartnerZayavka(id, v);
      if (!r.ok) return err(r.error);
      return NextResponse.json({ ok: true, url: r.data.url, saobshtenie_klient: r.data.saobshtenie_klient, item: r.data.red });
    }
    case "problem": {
      if (ekip) {
        const r = await problemZayavka(id, d.belezhka);
        return r.ok ? NextResponse.json({ ok: true, item: r.data }) : err(r.greshka);
      }
      const r = await problemPartnerZayavka(id, d.belezhka);
      return r.ok ? NextResponse.json({ ok: true, item: r.data }) : err(r.error);
    }
    case "otkazhi": {
      if (ekip) {
        const r = await otkazhiZayavka({ id, koi: "ivailo" });
        return r.ok ? NextResponse.json({ ok: true, item: r.data }) : err(r.greshka);
      }
      const r = await otkazhiPartnerZayavka(id, "ivailo");
      return r.ok ? NextResponse.json({ ok: true, item: r.data }) : err(r.error);
    }
  }
}
