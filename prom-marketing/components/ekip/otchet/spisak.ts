import { spisakHref, type SpisakMetrika } from "@/lib/team/spisak-metriki";

/**
 * „Отчет EOD“ → „Откъде идва числото“ (15.12.2026). Числата на отчета са buildDashboard със
 * „Свой период“ ?ot=&do= (avtoZaPeriod) — затова и списъкът е същият период, а човекът е:
 * при обажданията ?kto=, при записаните срещи ?zapisal=, при срещите на клоузъра ?vodi=.
 * Cash/revenue/съобщения са дописани на ръка в отчета → не са редове в CRM-а, без линк.
 */
const SETTER: Record<string, { m: SpisakMetrika; po: "kto" | "zapisal" }> = {
  nabirania: { m: "nabirania", po: "kto" },
  vdignali: { m: "vdignali", po: "kto" },
  followUp: { m: "followup", po: "kto" },
  zapisani: { m: "zapisani", po: "zapisal" },
  bookingRate: { m: "zapisvane", po: "zapisal" },
};

const CLOSER: Record<string, SpisakMetrika> = {
  sreshti: "minali",
  dojdoha: "provedeni",
  showUp: "showupotchet",
  dq: "dq",
  kachestveni: "kachestveni",
  zatvoreni: "sdelki",
  closeRate: "closerateotchet",
};

export interface OtchetSpQ {
  ot: string;
  do: string;
  /** ключовете на всички сетъри в отчета — за „Всички сетъри“ при записаните */
  setteri?: string[];
}

/** Линкът зад число в отчета; null = числото е дописано на ръка (няма редове в CRM-а). */
export function otchetSpisak(q: OtchetSpQ | undefined, vid: "setter" | "closer", pole: string, chovekKey: string | null): string | null {
  if (!q) return null;
  const period = { ot: q.ot, do: q.do };
  if (vid === "setter") {
    const s = SETTER[pole];
    if (!s) return null;
    if (s.po === "kto") return spisakHref(period, { m: s.m, kto: chovekKey });
    const zapisal = chovekKey ?? (q.setteri && q.setteri.length > 0 ? q.setteri.join(",") : null);
    return spisakHref(period, { m: s.m, zapisal });
  }
  const m = CLOSER[pole];
  return m ? spisakHref(period, { m, vodi: chovekKey }) : null;
}
