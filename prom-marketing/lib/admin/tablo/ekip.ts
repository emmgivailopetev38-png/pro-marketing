import type { DashDenRed, DashKpi, Dashboard } from "@/lib/team/dashboard-types";
import { tabloPoChovek } from "@/lib/team/tablo-po-chovek";
import type { AktivnostRed } from "./tipove";

const KLUCHOVE: DashKpi["key"][] = ["liidove", "nabirania", "zapisani", "showup", "sdelki"];
/** Имената тук са на български; показателят „Show-up“ е делът на дошлите. */
const IMENA: Record<DashKpi["key"], string> = {
  liidove: "Нови лийдове", nabirania: "Набирания", vdignali: "Вдигнали", zapisani: "Записани срещи", showup: "Идват на среща", sdelki: "Сделки",
};

/** Пояснението от lib/team без емоджита: двете с предназначение стават думи, останалите отпадат. */
export const bezEmodzhita = (s: string): string =>
  s.replace(/🏢/gu, "за фирми").replace(/🎓/gu, "програма").replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{FE0F}\u{200D}]/gu, "").replace(/\s+/g, " ").replace(/ ·(?= )/g, ",").trim();

/** Дните идват от най-новия към най-стария; за хода се обръщат. */
function hod(key: DashKpi["key"], dni: DashDenRed[]): (number | null)[] {
  const r = [...dni].reverse();
  switch (key) {
    case "liidove": return r.map((d) => d.liidove);
    case "nabirania": return r.map((d) => d.nabirania);
    case "vdignali": return r.map((d) => (d.nabirania > 0 ? (100 * d.vdignali) / d.nabirania : null));
    case "zapisani": return r.map((d) => d.zapisani);
    case "showup": return r.map((d) => (d.provedeni + d.neDoshli > 0 ? (100 * d.provedeni) / (d.provedeni + d.neDoshli) : null));
    case "sdelki": return r.map((d) => d.sdelki);
  }
}

export const STAPKI_CHOVEK = [
  { kluch: "nabirania", ime: "набирания" },
  { kluch: "vdignali", ime: "вдигнали" },
  { kluch: "razgovori", ime: "разговори" },
  { kluch: "zapisani", ime: "записани" },
  { kluch: "doshli", ime: "дошли" },
  { kluch: "sdelki", ime: "сделки" },
] as const;

/** Екипът за 7 дни: същите числа като /ekip/dashboard, без пари. */
export function smetniEkip(ekip: Dashboard) {
  const kpi = KLUCHOVE.flatMap((key) => {
    const k = ekip.kpi.find((x) => x.key === key);
    return k ? [{ kluch: key, ime: IMENA[key], vid: k.vid, stoinost: k.value, predi: k.predi, promyana: k.delta, nagoreEDobre: k.nagoreEDobre, pod: k.poyasnenie, hod: hod(key, ekip.dni) }] : [];
  });
  const hora = tabloPoChovek(ekip).map((r) => ({
    kluch: r.key, ime: r.ime, bezRabota: r.bezRabota, href: `/ekip/dashboard?kto=${encodeURIComponent(r.key)}`,
    stapki: STAPKI_CHOVEK.map((s) => r[s.kluch]),
  }));
  return { kpi, hora, naiMnogo: Math.max(1, ...hora.flatMap((h) => h.stapki)), period: ekip.period.opisanie, periodPredi: ekip.period.opisaniePredi };
}
export type Ekip = ReturnType<typeof smetniEkip>;

/** Гласовият агент от полунощ насам (часът на сървъра, както досега). */
export function smetniEli(aktivnosti: AktivnostRed[], sega: Date) {
  const midnight = new Date(sega);
  midnight.setHours(0, 0, 0, 0);
  const ot = midnight.toISOString();
  const nabirania = aktivnosti.filter((a) => a.activity_type === "voice_outbound" && a.occurred_at >= ot).length;
  const razgovori = aktivnosti.filter((a) => a.activity_type === "voice_call" && a.occurred_at >= ot).length;
  return { nabirania, razgovori, vdigat: nabirania > 0 ? Math.round((razgovori / nabirania) * 100) : null };
}
export type Eli = ReturnType<typeof smetniEli>;
