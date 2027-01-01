import "server-only";
import { allRows } from "@/lib/supabase/all-rows";
import { createServiceClient } from "@/lib/supabase/service";
import { readZamrazenCloser } from "./sreshta-closer-rules";
import { loadOwnedKontakti } from "./sreshta-kontakt";
import {
  KAMPANIA_KEY,
  kampaniaEtiket,
  kampaniaLink,
  kampaniaObshto,
  kampaniaOtRaw,
  kampaniaPodrobno,
  kampaniaPoEtiket,
  kampaniaSastoyanie,
  kraenRed,
  premestenaKam,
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
  /** редът, с който срещата живее сега (след преместване: новият) */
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
  attendee_phone: string | null;
  attendee_email: string | null;
  business: string | null;
  scheduled_at: string;
  created_at: string;
  status: string | null;
  raw_payload: Record<string, unknown> | null;
};

const KOLONI = "id, attendee_name, attendee_phone, attendee_email, business, scheduled_at, created_at, status, raw_payload";
/** Срещите без имейл носят този адрес (lib/team/public-booking.ts); по него картон не се търси. */
const BEZ_IMEIL = "bez-imeil@promarketing.pw";
const MAX_SKOKA = 5;
const NA_ZAYAVKA = 200;

/** Записаните през календара на кампанията в периода (по деня на записване). null = заявката не мина. */
export async function loadKampania(period: { from: string; to: string }, now: Date = new Date()): Promise<KampaniaData | null> {
  const sb = createServiceClient();
  const { rows, error } = await allRows<Red>((from, to) =>
    sb
      .from("bookings")
      .select(KOLONI)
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

  const redove = rows.filter((r) => kampaniaOtRaw(r.raw_payload));
  const link = kampaniaLink(process.env.NEXT_PUBLIC_SITE_URL ?? "https://promarketing.pw");
  if (redove.length === 0) return { link, obshto: kampaniaObshto([]), poEtiket: [], sreshti: [] };

  // Нов час, записан от картона („Записах среща“), прави нов ред, а старият става отменен с moved_to.
  // Следата е в стария: срещата се показва с новия си час и изход, под същия източник.
  const poId = new Map(redove.map((r) => [r.id, r]));
  for (let skok = 0; skok < MAX_SKOKA; skok++) {
    const lipsvat = [...new Set([...poId.values()].map((r) => premestenaKam(r.raw_payload)).filter((id): id is string => !!id && !poId.has(id)))].slice(0, NA_ZAYAVKA);
    if (lipsvat.length === 0) break;
    const { data, error: greshka } = await sb.from("bookings").select(KOLONI).in("id", lipsvat);
    if (greshka) console.error("[kampania] преместените:", greshka.message);
    if (greshka || !data?.length) break;
    for (const r of data as Red[]) poId.set(r.id, r);
  }

  // Етапът на картона: оферта на срещата, а после човекът е платил → затворена (както в „💜 Срещите“).
  const kartoni = await loadOwnedKontakti(sb, { all: true }).catch((e: unknown) => {
    console.error("[kampania] картоните:", e instanceof Error ? e.message : e);
    return null;
  });

  const idSasSleda = new Set(redove.map((r) => r.id));
  const pokazani = new Set<string>();
  const sreshti: KampaniaSreshta[] = [];
  for (const r of redove) {
    const sleda = kampaniaOtRaw(r.raw_payload);
    if (!sleda) continue;
    const kraen = kraenRed(r, poId);
    // Новият ред носи своя следа (човекът пак се е записал през календара): показва се той, не старият.
    if (kraen.id !== r.id && idSasSleda.has(kraen.id)) continue;
    if (pokazani.has(kraen.id)) continue;
    pokazani.add(kraen.id);
    const imeil = (kraen.attendee_email ?? "").trim().toLowerCase();
    const karton = kartoni?.find(kraen.attendee_phone, imeil === BEZ_IMEIL ? null : imeil) ?? null;
    sreshti.push({
      id: kraen.id,
      zapisanNa: r.created_at,
      sreshtaNa: kraen.scheduled_at,
      ime: kraen.attendee_name?.trim() || r.attendee_name?.trim() || "без име",
      biznes: kraen.business?.trim() || r.business?.trim() || null,
      etiket: kampaniaEtiket(sleda),
      podrobno: kampaniaPodrobno(sleda),
      vodi: readZamrazenCloser(kraen.raw_payload)?.name ?? null,
      sastoyanie: kampaniaSastoyanie({ status: kraen.status, rawOutcome: kraen.raw_payload?.outcome, stage: karton?.stage ?? null, at: kraen.scheduled_at, now }),
    });
  }

  return { link, obshto: kampaniaObshto(sreshti), poEtiket: kampaniaPoEtiket(sreshti), sreshti };
}
