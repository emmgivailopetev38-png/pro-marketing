import "server-only";
import { allRows } from "@/lib/supabase/all-rows";
import { createServiceClient } from "@/lib/supabase/service";
import { IZDANIYA } from "@/lib/uebinar/izdaniya";
import { etiketNaData } from "@/lib/tablo/metriki";
import { loadDashboard } from "./dashboard";
import { dashPeriod, proizhodOtIzvor } from "./dashboard-rules";
import { DASH_PERIODI, DASH_PERIOD_LABEL, DASH_PROIZHODI, DASH_PROIZHOD_LABEL, type DashPeriod, type DashPeriodKey, type DashProizhod } from "./dashboard-types";
import { nachaloNaBiznesa } from "./nachalo";

/**
 * „Маркетинг“ (/ekip/marketing, 10.12.2026, Ивайло): целият ТЕКУЩ маркетинг на фирмата на
 * едно място — за екипа по продажбите и за маркетинга. Само четене, нищо не се въвежда:
 *  - разходът и кампаниите — ad_spend_ads_daily, която синхронът с Meta на сървъра пълни
 *    всеки час (същата таблица като lib/team/biznes.ts и lib/tablo/danni.ts);
 *  - срещите от реклама, проведените и откъде идват лийдовете — от CRM-а, през същото
 *    четене като „Табло“ (lib/team/dashboard.ts), за да са числата едни и същи навсякъде.
 *
 * Правилото на фирмата: мери се € на ПРОВЕДЕНА среща, не € на лийд — затова то е най-отгоре.
 * Всяка заявка, която гръмне, дава празен блок с ясен текст — страницата не пада.
 */

/**
 * Периодите (15.12.2026): същите като в „Табло“ — днес … 90 дни, месец, минал месец, „От началото“
 * и свой период ?ot=&do= — за да се сравнява и проследява назад до началото на бизнеса.
 */
export const MARKETING_PERIODI = DASH_PERIODI;
export type MarketingPeriod = DashPeriodKey;
export const MARKETING_PERIOD_LABEL: Record<MarketingPeriod, string> = DASH_PERIOD_LABEL;

/** Личните контакти на Ивайло не са лийдове — същият филтър като в „Табло“ и „Всички лийдове“. */
const EXCLUDED_SOURCES = "(hermes,manual)";
/** Кампаниите на клиенти и магазините им вървят през същия акаунт, но не са НАШИЯТ маркетинг. */
const CHUZHDI = new Set(["client", "shop"]);
/** „Жива“ = харчила е днес или вчера. Таблицата няма статус от Meta — разходът е най-честният знак. */
const ZHIVA_DNI = 2;

export interface MarketingKampania {
  id: string;
  ime: string;
  purpose: string;
  uebinar: boolean;
  zhiva: boolean;
  eur: number;
  /** лийдовете по Meta (колоната leads); null = синхронът не ги е подал */
  metaLiidove: number | null;
  /** регистрациите по Meta (уебинарните кампании); null = няма */
  registracii: number | null;
  posledenDen: string;
}

export interface MarketingIzvor {
  key: DashProizhod;
  label: string;
  broi: number;
}

export interface MarketingData {
  /** `from`/`to` — границите на периода като ISO, за четене по час (календарът на кампанията). */
  period: { key: MarketingPeriod; label: string; opisanie: string; otDen: string; doDen: string; from: string; to: string };
  /** null = заявката към рекламите не мина */
  reklami: {
    obshto: number;
    /** кампаниите за лийдове без уебинарните — върху тях се смята € на среща и € на лийд */
    zaLiidove: number;
    uebinar: number;
    drugo: number;
    poDni: { den: string; eur: number }[];
    kampanii: MarketingKampania[];
    uebinarni: MarketingKampania[];
    /** последното синхронизиране с Meta (ISO) */
    sinhron: string | null;
  } | null;
  /** null = таблото на екипа не се зареди */
  sreshti: { zapisani: number; provedeni: number; neDoshli: number; predstoyat: number; showRate: number | null } | null;
  /** null = лийдовете не се заредиха */
  izvori: MarketingIzvor[] | null;
  liidoveReklama: number | null;
  eurNaSreshta: number | null;
  eurNaLiid: number | null;
  eurNaRegistracia: number | null;
}

/** ?p= → периодът; непознатото → 7 дни (както досега). Свой период идва с ?ot=&do= в loadMarketing. */
export function marketingPeriod(v: string | string[] | undefined): MarketingPeriod {
  const s = Array.isArray(v) ? v[0] : v;
  return (DASH_PERIODI as readonly string[]).includes(s ?? "") ? (s as MarketingPeriod) : "7d";
}

const UEBINAR_ETIKETI = IZDANIYA.map((i) => etiketNaData(i.dateISO));

/**
 * Уебинарна кампания: по името — „уебинар“ или датата на издание („29.11“, „03.12“), както
 * таблото на уебинара ги познава (lib/tablo/danni.ts).
 */
export function eUebinarna(ime: string): boolean {
  if (/уебинар|webinar/i.test(ime)) return true;
  return UEBINAR_ETIKETI.some((e) => new RegExp(`(^|[^\\d])${e.replace(".", "\\.")}([^\\d]|$)`).test(ime));
}

const dobavi = (a: number | null, b: unknown): number | null => (b == null ? a : (a ?? 0) + (Number(b) || 0));
const deli = (a: number, b: number | null | undefined): number | null => (b && b > 0 && a > 0 ? a / b : null);

function denMinus(den: string, n: number): string {
  const d = new Date(`${den}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

type AdRed = {
  day: string;
  campaign_id: string;
  campaign_name: string | null;
  purpose: string | null;
  spend_eur: number | null;
  leads: number | null;
  registrations: number | null;
  synced_at: string | null;
};

async function zarediReklami(period: DashPeriod): Promise<MarketingData["reklami"]> {
  const sb = createServiceClient();
  const { rows, error } = await allRows<AdRed>((from, to) =>
    sb
      .from("ad_spend_ads_daily")
      .select("day, campaign_id, campaign_name, purpose, spend_eur, leads, registrations, synced_at")
      .gte("day", period.sega.otDen)
      .lte("day", period.sega.doDen)
      .order("day", { ascending: true })
      .order("id", { ascending: true })
      .range(from, to)
  );
  if (error) {
    console.error("[marketing] рекламите:", error);
    return null;
  }

  const zhivaOt = denMinus(period.sega.doDen, ZHIVA_DNI - 1);
  const poDen = new Map<string, number>();
  const kampanii = new Map<string, MarketingKampania>();
  let sinhron: string | null = null;
  let zaLiidove = 0;
  let uebinar = 0;
  let drugo = 0;

  for (const r of rows) {
    if (CHUZHDI.has(r.purpose ?? "")) continue;
    const den = String(r.day).slice(0, 10);
    const eur = Number(r.spend_eur) || 0;
    if (r.synced_at && (!sinhron || r.synced_at > sinhron)) sinhron = r.synced_at;
    poDen.set(den, (poDen.get(den) ?? 0) + eur);

    const ime = r.campaign_name?.trim() || `Кампания ${r.campaign_id}`;
    let k = kampanii.get(r.campaign_id);
    if (!k) {
      k = { id: r.campaign_id, ime, purpose: r.purpose ?? "other", uebinar: eUebinarna(ime), zhiva: false, eur: 0, metaLiidove: null, registracii: null, posledenDen: den };
      kampanii.set(r.campaign_id, k);
    }
    k.eur += eur;
    k.metaLiidove = dobavi(k.metaLiidove, r.leads);
    k.registracii = dobavi(k.registracii, r.registrations);
    if (den > k.posledenDen) k.posledenDen = den;
    if (eur > 0 && den >= zhivaOt) k.zhiva = true;

    if (k.uebinar) uebinar += eur;
    else if (k.purpose === "leads") zaLiidove += eur;
    else drugo += eur;
  }

  // Всеки ден от периода — и празните, за да не „скача“ графиката.
  const dniList: { den: string; eur: number }[] = [];
  for (let d = period.sega.otDen; d <= period.sega.doDen; d = denMinus(d, -1)) dniList.push({ den: d, eur: poDen.get(d) ?? 0 });

  const vsichki = [...kampanii.values()].filter((k) => k.eur > 0).sort((a, b) => Number(b.zhiva) - Number(a.zhiva) || b.eur - a.eur);
  return {
    obshto: zaLiidove + uebinar + drugo,
    zaLiidove,
    uebinar,
    drugo,
    poDni: dniList,
    kampanii: vsichki.filter((k) => !k.uebinar),
    uebinarni: vsichki.filter((k) => k.uebinar),
    sinhron,
  };
}

async function zarediIzvori(period: DashPeriod): Promise<MarketingIzvor[] | null> {
  const sb = createServiceClient();
  const { rows, error } = await allRows<{ id: string; source: string | null }>((from, to) =>
    sb
      .from("contacts")
      .select("id, source")
      .not("source", "in", EXCLUDED_SOURCES)
      .gte("created_at", period.sega.from)
      .lte("created_at", period.sega.to)
      .order("created_at", { ascending: true })
      .order("id", { ascending: true })
      .range(from, to)
  );
  if (error) {
    console.error("[marketing] лийдовете:", error);
    return null;
  }
  const broi = new Map<DashProizhod, number>();
  for (const r of rows) {
    const p = proizhodOtIzvor(r.source);
    broi.set(p, (broi.get(p) ?? 0) + 1);
  }
  return DASH_PROIZHODI.map((key) => ({ key, label: DASH_PROIZHOD_LABEL[key], broi: broi.get(key) ?? 0 })).sort((a, b) => b.broi - a.broi);
}

export async function loadMarketing(p: MarketingPeriod, now: Date = new Date(), izbor?: { ot?: string | null; do?: string | null }): Promise<MarketingData> {
  const ot = izbor?.ot ?? null;
  const doD = izbor?.do ?? null;
  const nachalo = p === "vsichko" || (ot && doD) ? await nachaloNaBiznesa(now) : null;
  const period = dashPeriod({ p, ot, do: doD, now, nachalo });
  const [reklami, dash, izvori] = await Promise.all([
    zarediReklami(period).catch((e) => {
      console.error("[marketing] рекламите:", e);
      return null;
    }),
    // Целият екип (собственически изглед): тук се показват само бройки срещи по произход — без
    // имена и без пари на хора; членът иначе не би видял личните срещи на Ивайло от реклама.
    loadDashboard({ viewer: { kind: "owner" }, p, ot, do: doD, now }).catch((e) => {
      console.error("[marketing] таблото:", e);
      return null;
    }),
    zarediIzvori(period).catch((e) => {
      console.error("[marketing] лийдовете:", e);
      return null;
    }),
  ]);

  const r = dash?.poProizhod.find((x) => x.key === "reklama");
  const sreshti = dash
    ? { zapisani: r?.sreshti ?? 0, provedeni: r?.provedeni ?? 0, neDoshli: r?.neDoshli ?? 0, predstoyat: r?.predstoyat ?? 0, showRate: r?.showRate ?? null }
    : null;
  const liidoveReklama = izvori ? izvori.find((i) => i.key === "reklama")?.broi ?? 0 : null;
  const registracii = reklami ? reklami.uebinarni.reduce((s, k) => s + (k.registracii ?? 0), 0) : 0;

  return {
    period: { key: period.key, label: period.label, opisanie: period.opisanie, otDen: period.sega.otDen, doDen: period.sega.doDen, from: period.sega.from, to: period.sega.to },
    reklami,
    sreshti,
    izvori,
    liidoveReklama,
    eurNaSreshta: reklami && sreshti ? deli(reklami.zaLiidove, sreshti.provedeni) : null,
    eurNaLiid: reklami ? deli(reklami.zaLiidove, liidoveReklama) : null,
    eurNaRegistracia: reklami ? deli(reklami.uebinar, registracii) : null,
  };
}
