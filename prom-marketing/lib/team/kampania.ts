import "server-only";
import { allRows } from "@/lib/supabase/all-rows";
import { createServiceClient } from "@/lib/supabase/service";
import { readZamrazenCloser } from "./sreshta-closer-rules";
import {
  KAMPANIA_KEY,
  kampaniaEtiket,
  kampaniaLink,
  kampaniaObshto,
  kampaniaOtRaw,
  kampaniaPodrobno,
  kampaniaPoEtiket,
  kampaniaSastoyanie,
  type KampaniaBroiki,
  type KampaniaPoEtiket,
  type KampaniaSastoyanie,
} from "./kampania-rules";

/**
 * „📅 Календарът на кампанията“ в „Маркетинг“ (/ekip/marketing, 01.01.2027): кой се е записал
 * през promarketing.pw/kampania и откъде е дошъл. Само четене; следата я пише записът от сайта
 * (lib/team/public-booking.ts → bookings.raw_payload.kampania).
 */

export interface KampaniaSreshta {
  id: string;
  /** кога се е записал (ISO) */
  zapisanNa: string;
  /** за кога е срещата (ISO) */
  sreshtaNa: string;
  ime: string;
  biznes: string | null;
  etiket: string;
  /** utm полетата и знакът за клик от Meta; "" = няма */
  podrobno: string;
  /** при кой консултант е; null = още няма */
  vodi: string | null;
  sastoyanie: KampaniaSastoyanie;
}

export interface KampaniaData {
  /** голият линк към календара; етикетът се добавя с ?ot= */
  link: string;
  obshto: KampaniaBroiki;
  poEtiket: KampaniaPoEtiket[];
  /** най-новият запис най-горе */
  sreshti: KampaniaSreshta[];
}

type Red = {
  id: string;
  attendee_name: string | null;
  business: string | null;
  scheduled_at: string;
  created_at: string;
  status: string | null;
  raw_payload: Record<string, unknown> | null;
};

/** Записаните през календара на кампанията в периода (по деня на записване). null = заявката не мина. */
export async function loadKampania(period: { from: string; to: string }, now: Date = new Date()): Promise<KampaniaData | null> {
  const sb = createServiceClient();
  const { rows, error } = await allRows<Red>((from, to) =>
    sb
      .from("bookings")
      .select("id, attendee_name, business, scheduled_at, created_at, status, raw_payload")
      .not(`raw_payload->>${KAMPANIA_KEY}`, "is", null)
      .gte("created_at", period.from)
      .lte("created_at", period.to)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(from, to)
  );
  if (error) {
    console.error("[kampania] срещите:", error);
    return null;
  }

  const sreshti: KampaniaSreshta[] = [];
  for (const r of rows) {
    const sleda = kampaniaOtRaw(r.raw_payload);
    if (!sleda) continue;
    sreshti.push({
      id: r.id,
      zapisanNa: r.created_at,
      sreshtaNa: r.scheduled_at,
      ime: r.attendee_name?.trim() || "без име",
      biznes: r.business?.trim() || null,
      etiket: kampaniaEtiket(sleda),
      podrobno: kampaniaPodrobno(sleda),
      vodi: readZamrazenCloser(r.raw_payload)?.name ?? null,
      sastoyanie: kampaniaSastoyanie({ status: r.status, rawOutcome: r.raw_payload?.outcome, at: r.scheduled_at, now }),
    });
  }

  return {
    link: kampaniaLink(process.env.NEXT_PUBLIC_SITE_URL ?? "https://promarketing.pw"),
    obshto: kampaniaObshto(sreshti),
    poEtiket: kampaniaPoEtiket(sreshti),
    sreshti,
  };
}
