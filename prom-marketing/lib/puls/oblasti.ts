/** „Днес“ в Пулс — чистата логика: числата и областите от вече прочетени данни. Без база. */
import type { Dashboard } from "@/lib/team/dashboard-types";
import { PULS_TEMI, type PulsChislo, type PulsOblast, type PulsSabitie, type PulsTema } from "./types";

const TZ = "Europe/Sofia";
/** Meta се синхронизира всеки ден — над денонощие значи, че синхронът е спрял. */
const SINHRON_MAX_MS = 24 * 3600_000;
/** Позициите в Google се мерят на ръка — над месец числото вече е старо. */
const SEO_MAX_MS = 30 * 24 * 3600_000;

export interface VhodDnes {
  tablo: Pick<Dashboard, "kpi" | "sreshti"> | null;
  /** разходът за деня; null = не се зареди; sinhron null = за днес още няма ред */
  razhod: { eur: number; sinhron: string | null } | null;
  /** € на проведена среща за 7 дни */
  eurNaSreshta: number | null;
  /** последното синхронизиране с Meta изобщо (ISO) */
  posledenSinhron: string | null;
  rangove: { at: string; results: Record<string, number | null> }[];
  neprocheteni: Partial<Record<PulsTema, number>>;
  neprocheteniVazhni: Partial<Record<PulsTema, number>>;
  poslednoPoTema: Partial<Record<PulsTema, PulsSabitie | null>>;
}

export function pariEur(n: number | null | undefined, znaci = 2): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  return `${n.toLocaleString("bg-BG", { minimumFractionDigits: znaci, maximumFractionDigits: znaci })} €`;
}

const broi = (n: number | null | undefined) => (n === null || n === undefined ? "—" : String(Math.round(n)));

function posoka(value: number | null | undefined, predi: number | null | undefined): PulsChislo["promiana"] {
  if (value == null || predi == null) return null;
  return value > predi ? "nagore" : value < predi ? "nadolu" : "ravno";
}

export function dataKratka(iso: string): string {
  const p = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, day: "2-digit", month: "2-digit" }).formatToParts(new Date(iso));
  const v = (t: string) => p.find((x) => x.type === t)?.value ?? "";
  return `${v("day")}.${v("month")}`;
}

export function chislaDnes(v: VhodDnes): PulsChislo[] {
  const kpi = (k: Dashboard["kpi"][number]["key"]) => v.tablo?.kpi.find((x) => x.key === k) ?? null;
  // Таблото сравнява днес с вчера ДО СЪЩИЯ ЧАС — това и пише, иначе числото лъже.
  const otTabloto = (key: string, etiket: string, k: Dashboard["kpi"][number]["key"], url: string): PulsChislo => {
    const x = kpi(k);
    return {
      key,
      etiket,
      stoinost: broi(x?.value),
      pod: x?.predi == null ? null : `вчера по това време ${broi(x.predi)}`,
      promiana: posoka(x?.value, x?.predi),
      nagoreEDobre: true,
      url,
    };
  };
  const s = v.tablo?.sreshti ?? null;
  return [
    otTabloto("zapitvania", "Нови запитвания", "liidove", "/admin/new-leads"),
    otTabloto("zapisani", "Записани срещи", "zapisani", "/ekip/kalendar"),
    {
      key: "sreshti",
      etiket: "Срещи днес",
      stoinost: broi(s?.poGrafik),
      pod: s ? `проведени ${s.provedeni} · предстоят ${s.predstoyat}` : null,
      promiana: null,
      url: "/ekip/kalendar",
    },
    otTabloto("nabirania", "Набирания на екипа", "nabirania", "/ekip/dashboard?p=dnes"),
    {
      key: "razhod",
      etiket: "Разход за реклами",
      stoinost: v.razhod?.sinhron ? pariEur(v.razhod.eur) : "—",
      pod: v.razhod?.sinhron ? "днес" : "няма данни за днес",
      promiana: null,
      url: "/ekip/marketing",
    },
    {
      key: "cena",
      etiket: "€ на проведена среща",
      stoinost: pariEur(v.eurNaSreshta),
      pod: "7 дни",
      promiana: null,
      nagoreEDobre: false,
      url: "/ekip/marketing",
    },
  ];
}

type Sastoyanie = Pick<PulsOblast, "sastoyanie" | "red">;

function redReklama(v: VhodDnes, now: Date): Sastoyanie {
  const p = v.posledenSinhron;
  if (!p) return { sastoyanie: "nyama", red: "Няма данни от Meta" };
  if (now.getTime() - Date.parse(p) > SINHRON_MAX_MS) {
    return { sastoyanie: "vnimanie", red: `Meta синхронът не е вървял от ${dataKratka(p)}` };
  }
  return v.razhod?.sinhron
    ? { sastoyanie: "ok", red: `${pariEur(v.razhod.eur)} днес` }
    : { sastoyanie: "ok", red: "Още няма разход за днес" };
}

function redSeo(v: VhodDnes, now: Date): Sastoyanie {
  const p = v.rangove[v.rangove.length - 1];
  const dumi = p ? Object.values(p.results) : [];
  if (!p || dumi.length === 0) return { sastoyanie: "nyama", red: "Още няма проверка на позициите" };
  const top = dumi.filter((x) => x !== null && x >= 1 && x <= 10).length;
  return {
    sastoyanie: now.getTime() - Date.parse(p.at) > SEO_MAX_MS ? "vnimanie" : "ok",
    red: `${top} от ${dumi.length} думи в топ 10 · проверено ${dataKratka(p.at)}`,
  };
}

export function oblastiDnes(v: VhodDnes, now: Date): PulsOblast[] {
  const kpi = (k: string) => v.tablo?.kpi.find((x) => x.key === k)?.value ?? null;
  return PULS_TEMI.filter((t) => t !== "obzor").map((tema) => {
    const posledno = v.poslednoPoTema[tema] ?? null;
    const poslednoRed: Sastoyanie = posledno
      ? { sastoyanie: "ok", red: `последно: ${posledno.zaglavie}` }
      : { sastoyanie: "nyama", red: "Още няма събития" };
    const sChislo = (n: number | null, red: string): Sastoyanie => (n === null ? poslednoRed : { sastoyanie: "ok", red: `${Math.round(n)} ${red}` });

    let r: Sastoyanie;
    if (tema === "zapitvane") r = sChislo(kpi("liidove"), "нови днес");
    else if (tema === "sreshta") r = sChislo(v.tablo?.sreshti.poGrafik ?? null, "днес");
    else if (tema === "ekip") r = sChislo(kpi("nabirania"), "набирания днес");
    else if (tema === "reklama") r = redReklama(v, now);
    else if (tema === "seo") r = redSeo(v, now);
    else r = poslednoRed;

    // Важно и непрочетено за системата = нещо чака намеса.
    if (tema === "sistema" && (v.neprocheteniVazhni.sistema ?? 0) > 0) r = { ...r, sastoyanie: "problem" };
    return { tema, ...r, neprocheteni: v.neprocheteni[tema] ?? 0, posledno };
  });
}
