import "server-only";
import { allRows } from "@/lib/supabase/all-rows";
import { createServiceClient } from "@/lib/supabase/service";
import { kartonVidimZa } from "@/lib/team/karton-rules";
import { DEMO_REGISTAR, demoUrl, demoVidimZa, type DemoZapis } from "./registar";
import { demoStatus, type DemoAktRed, type DemoStatus } from "./demo-status-rules";

/**
 * „🎁 Демота“ в /ekip (15.12.2026): всички лични демота — регистърът плюс всяко демо,
 * записано в картон (demo_created / demo_sent с metadata.demo_path), с лийда, търговеца,
 * линка, кога е направено, пратено ли е и кога е отваряно последно. Най-новото горе.
 */

export interface DemoRed extends Omit<DemoZapis, "lichno"> {
  url: string;
  lichno: boolean;
  /** името от картона, ако има картон */
  liid: string | null;
  status: DemoStatus;
}

export async function loadDemota(viewer: "owner" | "member"): Promise<DemoRed[]> {
  const sb = createServiceClient();
  const { rows: akt } = await allRows<DemoAktRed & { contact_id: string }>((from, to) =>
    sb
      .from("contact_activities")
      .select("contact_id, activity_type, occurred_at, created_by, metadata")
      .in("activity_type", ["demo_created", "demo_sent", "demo_view"])
      .order("occurred_at", { ascending: false })
      .order("id", { ascending: true })
      .range(from, to)
  );

  const zapisi = new Map<string, DemoZapis>();
  for (const z of DEMO_REGISTAR) zapisi.set(z.path, z);
  // Демо само от картона (напр. направено по поръчка): името е от картона, не темата.
  const otAkt = new Set<string>();
  for (const a of akt) {
    const m = a.metadata ?? {};
    const path = typeof m.demo_path === "string" ? m.demo_path : null;
    if (!path || zapisi.has(path) || a.activity_type === "demo_view") continue;
    otAkt.add(path);
    zapisi.set(path, {
      path,
      contactId: a.contact_id,
      ime: typeof m.tema === "string" ? m.tema : path,
      tema: typeof m.tema === "string" ? m.tema : path,
      targovec: typeof m.targovec === "string" ? m.targovec : null,
      data: a.occurred_at.slice(0, 10),
    });
  }

  const ids = [...new Set([...zapisi.values()].map((z) => z.contactId).filter((x): x is string => !!x))];
  const { data: kontakti } = ids.length
    ? await sb.from("contacts").select("id, full_name, company, source").in("id", ids)
    : { data: [] as Array<{ id: string; full_name: string | null; company: string | null; source: string | null }> };
  const poId = new Map(((kontakti ?? []) as Array<{ id: string; full_name: string | null; company: string | null; source: string | null }>).map((c) => [c.id, c]));
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://promarketing.pw").replace(/\/$/, "");
  const v = viewer === "owner" ? ({ kind: "owner" } as const) : ({ kind: "member", pari: true } as const);

  return [...zapisi.values()]
    .filter((z) => demoVidimZa(z, viewer))
    .filter((z) => !z.contactId || kartonVidimZa(poId.get(z.contactId)?.source ?? null, v))
    .map((z) => {
      const c = z.contactId ? poId.get(z.contactId) : undefined;
      const sakt = z.contactId ? akt.filter((a) => a.contact_id === z.contactId) : [];
      const liid = c ? (c.full_name ?? "").trim() || c.company?.trim() || null : null;
      return {
        ...z,
        ime: otAkt.has(z.path) && liid ? liid : z.ime,
        lichno: !!z.lichno,
        url: demoUrl(z, site),
        liid,
        status: demoStatus(z, sakt),
      };
    })
    .sort((a, b) => b.data.localeCompare(a.data) || a.ime.localeCompare(b.ime, "bg"));
}
