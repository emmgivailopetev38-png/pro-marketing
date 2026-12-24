/**
 * Измислени сурови редове във формата на базата: за тестовете и за пробната страница на таблото.
 * Имената и сумите не са на истински хора. Не се внася от истинската страница.
 */
import type { ContactStage } from "@/lib/contacts/types";
import type { DashKpi, Dashboard } from "@/lib/team/dashboard-types";
import type { PariOverview } from "@/lib/crm/pari-data";
import { DAY_MS } from "./obshto";
import type { AktivnostRed, KontaktRed, VhodTablo } from "./tipove";

/** Четвъртък, 24 декември 2026, 12:40 в София. */
export const PRIMERNO_SEGA = new Date("2026-12-24T10:40:00.000Z");
export const SCENI = ["obichaen", "tih", "prazno", "mnogo", "minus"] as const;
export type Scena = (typeof SCENI)[number];

type Nastroyki = {
  iztochnici: Record<string, number>;
  /** разговор, среща, оферта, клиент */ stignali: [number, number, number, number];
  posledenPredi: number; stari: number;
  /** преди колко дни е бил уговореният ден на чакащите */ chakat: number[];
  /** час по София, име, фирма, колко дни напред */ sreshti: [string, string, string | null, number][];
  /** получени и разходи по месеци, януари → декември */ pari: [number, number][];
  gps: number[]; abonamenti: number[]; fakturi: [suma: number, padezhPredi: number][];
  ekip: [ime: string, rolya: "setter" | "sales" | "closer", chisla: number[]][];
  meta: [razhod: number, liidove: number][]; proekti: [srok: number | null, suma: number, status: string][]; oferti: [string, number][];
  moiNovi: number; rachna: number; eli: [number, number]; aktivnost: number; dalg: boolean;
};

const PRAZNO: Nastroyki = {
  iztochnici: {}, stignali: [0, 0, 0, 0], posledenPredi: 0, stari: 0, chakat: [], sreshti: [], pari: [], gps: [], abonamenti: [], fakturi: [],
  ekip: [], meta: [], proekti: [], oferti: [], moiNovi: 0, rachna: 0, eli: [0, 0], aktivnost: 0, dalg: false,
};
const OBICHAEN: Nastroyki = {
  iztochnici: { meta_lead: 141, website_form: 34, akademia: 18, cal_booking: 12, manual: 5, hermes: 4, afiliat: 6 },
  stignali: [104, 52, 14, 5], posledenPredi: 0, stari: 500, chakat: [9, 7, 7, 5, 5, 5, 3, 2, 1, 1, 0, 0],
  sreshti: [["10:00", "Мира Образцова", "Студио Пример", 0], ["14:00", "Калина Примерова", "Салон „Пример“", 0], ["15:30", "Петър Пробов", "Мебели Пример", 0], ["17:00", "Стоян Мостров", null, 0], ["11:00", "Деница Макетова", "Клиника Пример", 1]],
  pari: [[4200, 2950], [5100, 3150], [6800, 3400], [5900, 3300], [7400, 3950], [8100, 4250], [6300, 3850], [7900, 4150], [9600, 4650], [11200, 5350], [12400, 5900], [8700, 4400]],
  gps: [15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15], abonamenti: [1500, 1200],
  fakturi: [[960, 38], [1200, 12], [480, -6], [520, -11]],
  ekip: [["Орлин", "setter", [148, 61, 27, 9, 0, 0]], ["Светломир", "sales", [64, 31, 22, 6, 7, 2]], ["Драгостин", "sales", [37, 15, 11, 3, 4, 1]], ["Ясмина", "setter", [0, 0, 0, 0, 0, 0]]],
  meta: [[138, 36], [151, 31], [164, 39], [159, 35]], proekti: [[-8, 2100, "in_progress"], [-2, 1500, "waiting_client"], [6, 3900, "in_progress"], [18, 1200, "planned"], [31, 4800, "in_progress"], [47, 900, "planned"], [null, 2500, "planned"]],
  oferti: [["sent", 6500], ["viewed", 4800], ["sent", 3900], ["sent", 3600], ["viewed", 2500], ["sent", 2900], ["sent", 1800], ["sent", 2600], ["viewed", 2800], ["accepted", 2100], ["accepted", 1500], ["rejected", 900]],
  moiNovi: 11, rachna: 3, eli: [31, 9], aktivnost: 2400, dalg: true,
};
const NASTROYKI: Record<Scena, Nastroyki> = {
  prazno: PRAZNO,
  obichaen: OBICHAEN,
  minus: { ...OBICHAEN, pari: OBICHAEN.pari.map((m, i): [number, number] => (i === 11 ? [2100, 5350] : i === 6 ? [2900, 4800] : m)) },
  tih: {
    ...PRAZNO, iztochnici: { meta_lead: 4, website_form: 2, manual: 1 }, stignali: [4, 2, 1, 0], posledenPredi: 6, stari: 38, chakat: [2, 0],
    sreshti: [["15:00", "Невена Скицова", "Ателие Пример", 0]], pari: [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [1200, 640], [900, 580], [1800, 720], [1500, 690], [2400, 810], [600, 340]],
    gps: [], abonamenti: [300], fakturi: [[600, -9]], ekip: [["Светломир", "sales", [12, 5, 4, 1, 1, 0]]], meta: [[22, 3], [18, 1], [0, 0], [0, 0]],
    proekti: [[14, 1800, "in_progress"]], oferti: [["sent", 1800]], moiNovi: 1, eli: [0, 0], aktivnost: 70, dalg: true,
  },
  mnogo: {
    ...OBICHAEN, iztochnici: { meta_lead: 302, website_form: 121, akademia: 74, "uebinar-dekemvri": 41, cal_booking: 38, manual: 22, afiliat: 19, oferta: 14, messenger: 9 },
    stignali: [410, 188, 61, 23], stari: 2600, chakat: Array.from({ length: 47 }, (_, i) => Math.floor((47 - i) / 4)),
    sreshti: [["09:00", "Александър Образцов-Примеров", "Строителна компания „Пример 2008“", 0], ["10:00", "Ива Тестова", "Фризьорски салон „Пример“", 0], ["11:00", "Захари Шаблонов", null, 0], ["13:00", "Десислава Измислова", "Дентален център „Пример“", 0], ["14:00", "Калина Примерова", "Салон „Пример“", 0], ["15:00", "Петър Пробов", "Мебели Пример", 0], ["16:00", "Стоян Мостров", null, 0], ["17:00", "Гергана Кукленова", "Автосервиз Пример", 0], ["18:30", "Николай Сценаров", null, 0], ["10:00", "Мартин Черновов", null, 1]],
    pari: OBICHAEN.pari.map(([a, b]): [number, number] => [a * 11.4, b * 9.2]), abonamenti: [1500, 1800, 2000, 1500, 1200, 1800, 2000, 1500, 900, 1600, 700], gps: Array.from({ length: 120 }, () => 15),
    fakturi: Array.from({ length: 23 }, (_, i): [number, number] => [420 + i * 137, 95 - i * 6]), rachna: 18, moiNovi: 64, eli: [212, 71], aktivnost: 5600,
    ekip: ["Орлин", "Светломир", "Драгостин", "Ясмина", "Александрина", "Константин", "Ива", "Мартин", "Десислава", "Стефан", "Нели", "Радослав", "Виктория", "Пламен"].map((ime, i): Nastroyki["ekip"][number] => [ime, i % 3 ? "sales" : "setter", i > 11 ? [0, 0, 0, 0, 0, 0] : [310 - i * 24, 140 - i * 10, 72 - i * 5, 26 - i * 2, i % 3 ? 14 - i : 0, i % 3 ? Math.max(0, 5 - Math.floor(i / 2)) : 0]]),
    meta: [[1380, 96], [1510, 81], [1640, 69], [1590, 56]],
    proekti: Array.from({ length: 19 }, (_, i): [number | null, number, string] => [i === 18 ? null : -21 + i * 7, 900 + i * 310, i % 4 === 1 ? "waiting_client" : "in_progress"]),
    oferti: Array.from({ length: 44 }, (_, i): [string, number] => [i % 5 === 0 ? "accepted" : "sent", 1500 + i * 90]),
  },
};

const IMENA = ["Калина", "Петър", "Стоян", "Деница", "Момчил", "Цвета", "Борис", "Ралица", "Огнян", "Зорница", "Явор", "Милена", "Тихомир", "Невена", "Камен", "Радка"];
const FAMILII = ["Примеров", "Пробов", "Образцов", "Мостров", "Макетов", "Скицов", "Тестов", "Черновов", "Шаблонов", "Измислов", "Кукленов", "Сценаров"];
const FIRMI = ["Мебели Пример", "Клиника Пример", "Хотел Пример", "Фасади Пример", "Школа Пример", "Дентал Пример", "Имоти Пример", "Транспорт Пример", null, null, null];

const RABOTI = ["Сайт за мебелна работилница", "Гласов агент за клиника", "CRM и автоматизации", "Онлайн магазин с каталог и плащане", "Чатбот за записване", "Реклама за три месеца", "Обучение на екипа"];

/** Повторяема „случайност“: една и съща сцена всеки път. */
function zar(seme: number) {
  let s = seme;
  return () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
}
/** ISO за `chas` по София (зимно време, +2) на деня `napred` дни от днес. */
const vSofia = (sega: Date, napred: number, chas: string) => {
  const d = new Date(sega.getTime() + napred * DAY_MS).toISOString().slice(0, 10);
  return new Date(`${d}T${chas}:00+02:00`).toISOString();
};

export function primerniDanni(scena: Scena, sega: Date = PRIMERNO_SEGA): VhodTablo {
  const n = NASTROYKI[scena];
  const r = zar(17 + SCENI.indexOf(scena));
  const izberi = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length)];
  const predi = (dni: number, chas = "11:00") => vSofia(sega, -dni, chas);
  const aktivnosti: AktivnostRed[] = [];
  const kontakti: KontaktRed[] = [];
  const nov = (i: number, source: string, created_at: string, stage: ContactStage): KontaktRed => {
    const ime = izberi(IMENA), f = izberi(FAMILII), zh = /[ая]$/.test(ime);
    return {
      id: `k${i}`, full_name: r() < 0.05 ? null : `${ime} ${f}${zh ? "а" : ""}`, email: `k${i}@primer.bg`, company: izberi(FIRMI), stage, source, deal_value_eur: null,
      next_followup_at: null, followup_status: null, last_heard_from_at: null, created_at, updated_at: created_at,
    };
  };

  // Кохортата за 30 дни.
  const iztochnici = Object.entries(n.iztochnici).flatMap(([s, k]) => Array.from({ length: k }, () => s)).sort(() => r() - 0.5);
  const [razg, sresh, ofer, klient] = n.stignali;
  iztochnici.forEach((source, i) => {
    const d = i === iztochnici.length - 1 ? n.posledenPredi : n.posledenPredi + Math.floor(Math.pow(r(), 0.92) * (29 - n.posledenPredi));
    const c = nov(i, source, d === 0 ? new Date(sega.getTime() - (1 + r() * 4) * 3_600_000).toISOString() : predi(d, `${String(8 + Math.floor(r() * 12)).padStart(2, "0")}:1${Math.floor(r() * 9)}`), "lead");
    const akt = (t: string) => aktivnosti.push({ activity_type: t, occurred_at: c.created_at, contact_id: c.id });
    if (i < klient) Object.assign(c, { stage: "won", deal_value_eur: 1200 + Math.round(r() * 30) * 100 });
    else if (i < ofer) Object.assign(c, { stage: r() < 0.3 ? "negotiating" : "offer_sent", deal_value_eur: 900 + Math.round(r() * 36) * 100, followup_status: "sent_offer" });
    else if (i < sresh) { c.stage = r() < 0.2 ? "lost" : r() < 0.4 ? "presentation_sent" : "discovery"; if (c.stage === "presentation_sent") c.deal_value_eur = 1500; akt("meeting"); }
    else if (i < razg) { c.stage = r() < 0.15 ? "lost" : "contacted"; c.last_heard_from_at = c.created_at; akt("call"); }
    else if (r() < 0.45) { c.stage = "contacted"; akt("call"); }
    kontakti.push(c);
  });
  // По-старите картони: само за етапите.
  const starEtap: ContactStage[] = ["lead", "lead", "lead", "contacted", "contacted", "contacted", "discovery", "presentation_sent", "negotiating", "won", "lost", "lost"];
  for (let i = 0; i < n.stari; i++) {
    const c = nov(10_000 + i, izberi(["meta_lead", "website_form", "manual", "akademia", "email"]), predi(31 + Math.floor(r() * 180)), izberi(starEtap));
    if (["negotiating", "won", "presentation_sent"].includes(c.stage) && r() < 0.6) c.deal_value_eur = 600 + Math.round(r() * 22) * 100;
    if (["presentation_sent", "negotiating"].includes(c.stage) && r() < 0.7) c.stage = "contacted";
    kontakti.push(c);
  }
  // Чакащите обаждане и уговорените за по-късно.
  const zhivi = kontakti.filter((c) => c.stage === "contacted" || c.stage === "discovery");
  n.chakat.forEach((d, i) => { if (zhivi[i]) Object.assign(zhivi[i], { next_followup_at: predi(d, d === 0 ? "16:30" : "10:00"), last_heard_from_at: null }); });
  for (const [k, c] of zhivi.slice(n.chakat.length, n.chakat.length + Math.min(3, n.chakat.length)).entries()) c.next_followup_at = vSofia(sega, 1, `1${k}:00`);

  const sreshti = n.sreshti.map(([chas, ime, firma, den], i) => ({
    id: `s${i}`, status: Date.parse(vSofia(sega, den, chas)) < sega.getTime() ? "completed" : "confirmed", scheduled_at: vSofia(sega, den, chas),
    attendee_name: ime, attendee_email: kontakti[i]?.email ?? `gost${i}@primer.bg`, business: firma, meeting_url: i % 2 ? "https://meet.example.com/primer" : null,
  }));
  for (let i = 0; i < Math.round(sresh * 0.7); i++) sreshti.push({ id: `m${i}`, status: r() < 0.15 ? "cancelled" : "completed", scheduled_at: predi(1 + Math.floor(r() * 45)), attendee_name: "Минала среща", attendee_email: `minal${i}@primer.bg`, business: null, meeting_url: null });

  // Ритъмът: следобед и в средата на седмицата.
  for (let i = 0; i < n.aktivnost; i++) {
    const d = 1 + Math.floor(r() * 58), den = new Date(sega.getTime() - d * DAY_MS).getUTCDay();
    if ((den === 0 && r() < 0.9) || (den === 6 && r() < 0.75) || (den === 5 && r() < 0.5)) continue;
    const chas = Math.max(8, Math.min(21, Math.round(15 + (r() + r() + r() - 1.5) * 6 + (den === 3 ? 1 : 0))));
    aktivnosti.push({ activity_type: izberi(["call", "call", "email_sent", "note", "viber_sent"]), occurred_at: predi(d, `${String(chas).padStart(2, "0")}:2${Math.floor(r() * 9)}`), contact_id: kontakti.at(-1 - (i % 50))?.id ?? "x" });
  }
  for (let i = 0; i < n.eli[0]; i++) aktivnosti.push({ activity_type: i < n.eli[1] ? "voice_call" : "voice_outbound", occurred_at: vSofia(sega, 0, "09:30"), contact_id: "eli" });
  for (let i = 0; i < n.eli[1]; i++) aktivnosti.push({ activity_type: "voice_outbound", occurred_at: vSofia(sega, 0, "09:30"), contact_id: "eli" });

  const g = sega.getFullYear();
  const den = (m: number, d: number) => `${g}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  return {
    sega, kontakti, aktivnosti, sreshti,
    fakturi: [
      ...n.pari.flatMap(([p], m) => (p > 0 ? [{ id: `f${m}`, status: "paid", amount_gross: p, due_date: den(m, 20), issue_date: den(m, 6), contact_id: null, invoice_type: "invoice", service_type: m % 3 ? null : "GPS", currency: "EUR" }] : [])),
      ...n.fakturi.map(([s, k], i) => ({ id: `n${i}`, status: k > 0 ? "overdue" : "sent", amount_gross: s, due_date: predi(k).slice(0, 10), issue_date: predi(Math.max(k, 0) + 14).slice(0, 10), contact_id: null, invoice_type: "invoice", service_type: null, currency: "EUR" })),
      ...(n.pari.length ? [
        { id: "pro", status: "sent", amount_gross: 5000, due_date: den(11, 20), issue_date: den(11, 2), contact_id: null, invoice_type: "proforma", service_type: null, currency: "EUR" },
        { id: "kr", status: "sent", amount_gross: 180, due_date: null, issue_date: den(9, 9), contact_id: null, invoice_type: "credit_note", service_type: null, currency: "EUR" },
      ] : []),
    ],
    rachnaProverka: Array.from({ length: n.rachna }, (_, i) => ({ id: `r${i}` })),
    plashtaniya: n.pari.flatMap(([p], m) => (p > 0 ? [{ invoice_id: `f${m}`, amount: Math.round(p * 0.6), paid_at: den(m, 9), created_at: den(m, 9), match_status: "matched" }, { invoice_id: null, amount: p - Math.round(p * 0.6), paid_at: null, created_at: `${den(m, 18)}T09:00:00Z`, match_status: "unmatched" }, { invoice_id: null, amount: 777, paid_at: den(m, 5), created_at: den(m, 5), match_status: "ignored" }] : [])),
    razhodi: n.pari.flatMap(([, x], m) => (x > 0 ? [{ amount_gross: x, status: "paid", expense_date: den(m, 12), created_at: den(m, 12) }, { amount_gross: 999, status: "cancelled", expense_date: den(m, 12), created_at: null }] : [])),
    meta: n.meta.flatMap(([s, l], i) => (s > 0 ? [0, 3, 5].map((d) => ({ report_date: predi(27 - i * 7 - d).slice(0, 10), spend: Math.round((s / 3) * 100) / 100, leads: Math.floor(l / 3) + (d === 0 ? l % 3 : 0), cpl: null, currency: "EUR", raw: null })) : [])),
    gps: n.gps.map((f) => ({ status: "active", monthly_fee: f, currency: "EUR" })),
    abonamenti: n.abonamenti.map((a) => ({ active: true, amount: a, currency: "EUR", billing_period: "monthly" })),
    oferti: n.oferti.map(([status, s]) => ({ status, amount_gross: s, valid_until: null })),
    proekti: n.proekti.map(([srok, s, status], i) => ({ status, amount_gross: s, due_date: srok === null ? null : predi(-srok).slice(0, 10), title: RABOTI[i % RABOTI.length], started_at: status === "planned" ? null : predi(12 + (i % 5) * 7).slice(0, 10) })),
    pari: scena === "prazno" ? null : primerniZadalzheniya(sega, n.dalg),
    moiNovi: n.moiNovi, ekip: scena === "prazno" ? null : primerenEkip(n.ekip), greshki: [],
  };
}

function primerniZadalzheniya(sega: Date, ima: boolean): PariOverview {
  const data = (d: number) => new Date(sega.getTime() + d * DAY_MS).toISOString().slice(0, 10);
  const red = (ime: string, d: number, amount: number) => ({ debt: { id: ime, name: ime }, date: data(d), amount, daysLeft: d });
  return {
    today: data(0), months: [], debts: [{ id: "primer" }], movements: [{ id: "primer" }],
    summaries: [{ month: "2026-12", clientIncome: 7400, out: 5200, cashWithdrawn: 640 }],
    totals: { payableCompany: 26900, payablePersonal: 11500, receivable: 4300, potential: 1200, installmentsCompany: 1302, installmentsPersonal: 440, interestPerMonth: 210 },
    upcoming: ima ? [red("Лизинг", 4, 412), red("Кредит", 9, 890), red("Телефони", 12, 96), red("Счетоводство", 17, 180), red("ДДС", 22, 1240), red("Наем", 27, 350)] : [],
    signals: [{ level: "red", title: "Кредитната карта е на 94 % от лимита", detail: "" }, { level: "green", title: "Наред", detail: "" }],
  } as unknown as PariOverview;
}

function primerenEkip(hora: Nastroyki["ekip"]): Dashboard {
  const sbor = (k: number) => hora.reduce((s, h) => s + h[2][k], 0);
  const kpi = (key: DashKpi["key"], label: string, vid: DashKpi["vid"], value: number | null, predi: number | null, delta: number | null, poyasnenie: string): DashKpi => ({ key, label, vid, value, predi, delta, poyasnenie, nagoreEDobre: true });
  const dni = [7, 9, 12, 10, 3, 2, 15].map((l, i) => ({ key: `d${i}`, label: `ден ${i}`, liidove: l, liidoveB2b: 0, liidovePrograma: 0, liidoveDrugi: 0, nabirania: l * 4, vdignali: l * 2, razgovori: l, zapisani: Math.round(l / 3), poGrafik: 2, provedeni: i % 3, neDoshli: i % 2, sdelki: i === 2 ? 2 : 0 }));
  return {
    period: { key: "7d", label: "7 дни", opisanie: "18 – 24 дек", opisaniePredi: "11 – 17 дек" },
    kpi: [
      kpi("liidove", "Нови лийдове", "broi", 58, 52, 12, "31 от реклама"), kpi("nabirania", "Набирания", "broi", sbor(0), 271, -8, `${sbor(2)} разговора`), kpi("vdignali", "Вдигнали", "procent", 43, 40, 3, ""),
      kpi("zapisani", "Записани срещи", "broi", sbor(3), 15, 20, "12 от екипа"), kpi("showup", "Show-up", "procent", sbor(4) ? 63 : null, 67, sbor(4) ? -4 : null, `${sbor(4)} дошли`), kpi("sdelki", "Сделки", "broi", sbor(5), 2, null, "4 оферти"),
    ],
    dni,
    setteri: hora.map(([name, role, v]) => ({ chovek: { key: name.toLowerCase(), name, role, memberId: name, active: true }, nabirania: v[0], vdignali: v[1], razgovori: v[2], zapisani: v[3], followUp: 0, dq: 0, naUebinar: 0 })),
    closeri: hora.filter((h) => h[1] !== "setter").map(([name, role, v]) => ({ chovek: { key: name.toLowerCase(), name, role, memberId: name, active: true }, provedeni: v[4], sdelki: v[5], poGrafik: v[4], predstoyat: 0, oferti: 0 })),
  } as unknown as Dashboard;
}
