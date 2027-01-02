/** „Конверсии“ → поток по стъпките и лийдовете по източник. Само числата, които страницата вече смята. */
import { pct, type FunnelCounts } from "@/lib/crm/konversii";
import { broi, chislo, procent } from "@/lib/viz/format";
import type { Grafika } from "./obshto";

export interface PotokEtap {
  kluch: string;
  ime: string;
  broi: number;
  pod?: string;
  cvyat?: string;
  href: string;
}

const STAPKI: Array<{ key: keyof FunnelCounts; ime: string; ot: string; href: string }> = [
  { key: "leads", ime: "Лийдове", ot: "лийдовете", href: "/admin/clients" },
  { key: "touched", ime: "Звъннати", ot: "звъннатите", href: "/admin/zvanene" },
  { key: "talked", ime: "Говорихме", ot: "разговорите", href: "/admin/efektivnost" },
  { key: "meetings", ime: "Срещи", ot: "записаните срещи", href: "/admin/bookings" },
  { key: "held", ime: "Проведени", ot: "проведените срещи", href: "/admin/bookings" },
  { key: "offers", ime: "Оферти", ot: "офертите", href: "/admin/offers" },
  { key: "won", ime: "Клиенти", ot: "клиентите", href: "/admin/clients" },
];

/** Под толкова души в предната стъпка делът не значи нищо — няма „най-слаба стъпка“. */
export const MALKO_ZA_DYAL = 5;

/** Стъпката, в която минават най-малко от предната (без тези, където числото расте). */
export function naySlabaStapka(f: FunnelCounts): { i: number; dyal: number } | null {
  let naj: { i: number; dyal: number } | null = null;
  for (let i = 1; i < STAPKI.length; i++) {
    const prev = f[STAPKI[i - 1].key];
    const cur = f[STAPKI[i].key];
    if (prev < MALKO_ZA_DYAL || cur > prev) continue;
    const d = pct(cur, prev);
    if (d === null || d >= 100) continue;
    if (!naj || d < naj.dyal) naj = { i, dyal: d };
  }
  return naj;
}

export function potok(f: FunnelCounts, days: number): Grafika & { etapi: PotokEtap[] } {
  const slaba = naySlabaStapka(f);
  const etapi: PotokEtap[] = STAPKI.map((s, i) => {
    const dyal = i === 0 ? null : pct(f[s.key], f[STAPKI[i - 1].key]);
    return {
      kluch: s.key,
      ime: s.ime,
      broi: f[s.key],
      pod: i === 0 ? `за ${days} дни` : dyal === null ? "няма от какво" : slaba?.i === i ? `най-слабо: ${procent(dyal, 0)}` : `${procent(dyal, 0)} от преди`,
      cvyat: slaba?.i === i ? "var(--viz-trevoga)" : undefined,
      href: s.href,
    };
  });
  const zaglavie = f.leads === 0
    ? "Още няма нови лийдове за периода"
    : slaba
    ? `Най-слабата стъпка е „${STAPKI[slaba.i].ime}“: минават ${procent(slaba.dyal, 0)} от ${STAPKI[slaba.i - 1].ot}`
    : `${broi(f.leads, "лийд", "лийда")} за ${days} дни, ${broi(f.won, "клиент", "клиента")}`;
  return {
    zaglavie,
    izvod: `${zaglavie}. ${etapi.map((e) => `${e.ime} ${chislo(e.broi)}`).join(", ")}.`,
    etapi,
    tablica: {
      kolony: ["Стъпка", "Брой", "От предната"],
      redove: STAPKI.map((s, i) => [s.ime, f[s.key], i === 0 ? "" : procent(pct(f[s.key], f[STAPKI[i - 1].key]), 0)]),
    },
    prazno: f.leads === 0 ? `Няма нови лийдове за последните ${days} дни.` : null,
  };
}

const IZTOCHNIK: Record<string, { ime: string; cvyat: string }> = {
  meta_lead: { ime: "Meta реклама", cvyat: "var(--iz-meta)" },
  website_form: { ime: "Формата на сайта", cvyat: "var(--iz-sait)" },
  kampania: { ime: "Кампанията · въпросник", cvyat: "var(--iz-sait)" },
  akademia: { ime: "Академията", cvyat: "var(--iz-akademia)" },
  cal_booking: { ime: "Cal.com", cvyat: "var(--iz-cal)" },
  manual: { ime: "Ръчно", cvyat: "var(--iz-rachno)" },
  hermes: { ime: "Хермес / ръчно", cvyat: "var(--iz-rachno)" },
  voice_web: { ime: "Гласов агент · сайт", cvyat: "var(--iz-drugo)" },
  voice_phone: { ime: "Гласов агент · телефон", cvyat: "var(--iz-drugo)" },
  afiliat: { ime: "Афилиейт", cvyat: "var(--iz-afiliat)" },
  ekip_ruchno: { ime: "Вписани от екипа", cvyat: "var(--iz-rachno)" },
  email: { ime: "Имейл", cvyat: "var(--iz-rachno)" },
  oferta: { ime: "Оферта", cvyat: "var(--iz-drugo)" },
  presentation: { ime: "Презентация", cvyat: "var(--iz-drugo)" },
  uebinar: { ime: "Уебинар", cvyat: "var(--iz-akademia)" },
};

/** Ключът, под който се показва източникът; непознатите са заедно в „Друго“, вместо да излиза системното име. */
function kluchNa(k: string): string {
  if (IZTOCHNIK[k]) return k;
  if (k.startsWith("uebinar") || k.startsWith("webinar")) return "uebinar";
  return k.startsWith("afiliat") ? "afiliat" : "drugo";
}

export function iztochnici(redove: Array<{ key: string; funnel: FunnelCounts }>) {
  const po = new Map<string, { key: string; funnel: Pick<FunnelCounts, "leads" | "meetings" | "won"> }>();
  for (const { key, funnel: f } of redove) {
    if (f.leads <= 0) continue;
    const k = kluchNa(key);
    const p = po.get(k)?.funnel ?? { leads: 0, meetings: 0, won: 0 };
    po.set(k, { key: k, funnel: { leads: p.leads + f.leads, meetings: p.meetings + f.meetings, won: p.won + f.won } });
  }
  const s = [...po.values()].sort((a, b) => b.funnel.leads - a.funnel.leads);
  const obshto = s.reduce((a, r) => a + r.funnel.leads, 0);
  const ime = (k: string) => IZTOCHNIK[k]?.ime ?? "Друго";
  const lenti = s.map((r) => ({
    ime: ime(r.key),
    stoinost: r.funnel.leads,
    vtora: broi(r.funnel.meetings, "среща", "срещи"),
    pod: r.funnel.won > 0 ? broi(r.funnel.won, "клиент", "клиента") : undefined,
    cvyat: IZTOCHNIK[r.key]?.cvyat ?? "var(--iz-drugo)",
    href: r.key === "meta_lead" ? "/admin/leads" : "/admin/clients",
  }));
  const zaglavie = s.length
    ? `Най-много идват от „${ime(s[0].key)}“: ${chislo(s[0].funnel.leads)} от ${broi(obshto, "лийд", "лийда")}`
    : "Откъде идват лийдовете";
  const out: Grafika & { lenti: typeof lenti } = {
    zaglavie,
    izvod: zaglavie,
    lenti,
    tablica: {
      kolony: ["Източник", "Лийдове", "Срещи", "Клиенти"],
      redove: s.map((r) => [ime(r.key), r.funnel.leads, r.funnel.meetings, r.funnel.won]),
    },
    prazno: s.length === 0 ? "Няма нови лийдове за периода." : null,
  };
  return out;
}
