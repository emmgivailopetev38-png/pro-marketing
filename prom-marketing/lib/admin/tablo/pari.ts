import { invoiceOutstanding, isBillableInvoice, isUnpaidInvoice, paidByInvoice, signedAmount } from "@/lib/crm/accounting-metrics";
import { formatMoney } from "@/lib/crm/labels";
import type { PariOverview } from "@/lib/crm/pari-data";
import { denNomer, denSofia, evro, mesec } from "@/lib/viz/format";
import { suma } from "./obshto";
import type { AbonamentRed, FakturaRed, GpsRed, MetaRed, PlashtaneRed, RazhodRed } from "./tipove";

/** Целта на Ивайло: 15 000 € на месец от 10 клиента. */
export const CEL_MESEC = 15_000;
export const CEL_KLIENTI = 10;

/** Дубликатите и смесените валути в отчетите на Meta никога не са се броили. */
export const chistaMeta = (rows: MetaRed[]): MetaRed[] =>
  rows.filter((r) => r.raw?.audit_status !== "archived_duplicate" && r.currency !== "MIXED");

/** Месецът в София като „2026-12“. */
const mesecKluch = (iso: string) => denSofia(iso).slice(0, 7);
const predniyaMesec = (kl: string) => {
  const [g, m] = kl.split("-").map(Number);
  return m === 1 ? `${g - 1}-12` : `${g}-${String(m - 1).padStart(2, "0")}`;
};

type VhodPari = { sega: Date; fakturi: FakturaRed[]; plashtaniya: PlashtaneRed[]; razhodi: RazhodRed[]; meta: MetaRed[] };

/** Парите от началото на годината, както в старото табло, и същите редове, разделени по месеци. */
export function smetniPari({ sega, fakturi: invoices, plashtaniya: payments, razhodi: expenses, meta }: VhodPari) {
  const godina = sega.getFullYear();
  const startOfYear = new Date(godina, 0, 1);
  const isYtd = (iso: string | null | undefined) => {
    if (!iso) return false;
    const d = new Date(iso);
    return d >= startOfYear && d <= sega;
  };
  const isGpsInvoice = (i: { invoice_type: string; service_type: string | null }) => i.invoice_type === "gps_fee" || /gps/i.test(i.service_type ?? "");

  // Приход = само данъчни документи (без проформи, чернови и анулирани); кредитното известие е с минус.
  const ytdInvoices = invoices.filter((i) => isYtd(i.issue_date) && isBillableInvoice(i));
  const revenueYtd = ytdInvoices.reduce((s, i) => s + signedAmount(i, i.amount_gross), 0);
  const vlezli = payments.filter((p) => p.match_status !== "ignored").map((p) => ({ data: p.paid_at ?? p.created_at, suma: suma(p.amount) }));
  const izlezli = expenses.filter((e) => e.status !== "cancelled").map((e) => ({ data: e.expense_date ?? e.created_at, suma: suma(e.amount_gross) }));
  const sbor = (r: { suma: number }[]) => r.reduce((s, x) => s + x.suma, 0);
  const vlezliYtd = vlezli.filter((p) => isYtd(p.data));
  const izlezliYtd = izlezli.filter((e) => isYtd(e.data));
  const receivedYtd = sbor(vlezliYtd);
  const expensesYtd = sbor(izlezliYtd);
  const profitYtd = receivedYtd - expensesYtd;

  // Неплатено = остатъкът по фактурата след вече получените плащания, не цялото бруто.
  const paidPerInvoice = paidByInvoice(payments);
  const neplateni = invoices.filter(isUnpaidInvoice).map((i) => ({ due: i.due_date, ostatak: invoiceOutstanding(i, paidPerInvoice) }));
  const gpsInvoicesYtd = ytdInvoices.filter(isGpsInvoice);

  const metaChisto = chistaMeta(meta);
  const metaSpendByCurrency = metaChisto.reduce((acc, r) => {
    const cur = r.currency || "EUR";
    acc[cur] = (acc[cur] ?? 0) + suma(r.spend);
    return acc;
  }, {} as Record<string, number>);

  // По месеци: същите редове, които влизат в годишните сборове, затова колоните ги дават точно.
  const segaMesec = mesecKluch(sega.toISOString());
  const doMesec = segaMesec.startsWith(String(godina)) ? Number(segaMesec.slice(5)) : 12;
  const poMesec = (rows: { data: string | null; suma: number }[]) => {
    const m = new Array<number>(doMesec).fill(0);
    for (const r of rows) {
      // Около полунощ на Нова година денят в София е в друга година: редът остава в крайния месец на тази.
      const [g, mes] = mesecKluch(r.data!).split("-").map(Number);
      m[Math.min(doMesec, g < godina ? 1 : g > godina ? 12 : mes) - 1] += r.suma;
    }
    return m;
  };
  const [mv, mi] = [poMesec(vlezliYtd), poMesec(izlezliYtd)];
  const meseci = mv.map((polucheni, i) => {
    const kl = `${godina}-${String(i + 1).padStart(2, "0")}`;
    return { kl, ime: mesec(kl, true), kratko: mesec(kl), polucheni, razhodi: mi[i], pechalba: polucheni - mi[i] };
  });

  // От показания месец, не от часовника: в новогодишната нощ сървърът (UTC) още е в декември, а София вече не е.
  const minalKl = predniyaMesec(meseci[meseci.length - 1].kl);
  const prezMinaliya = (r: { data: string | null; suma: number }[]) => r.filter((x) => x.data && mesecKluch(x.data) === minalKl);
  const minaliVlezli = prezMinaliya(vlezli);
  const tozi = meseci[meseci.length - 1];

  return {
    godina,
    ot: startOfYear.toISOString().slice(0, 10),
    prihod: revenueYtd,
    polucheni: receivedYtd,
    razhodi: expensesYtd,
    pechalba: profitYtd,
    marzhPct: receivedYtd > 0 ? Math.round((profitYtd / receivedYtd) * 100) : 0,
    neplateni: neplateni.reduce((s, i) => s + i.ostatak, 0),
    neplateniBroi: neplateni.length,
    kofi: narediKofi(neplateni, sega),
    gpsPrihod: gpsInvoicesYtd.reduce((s, i) => s + suma(i.amount_gross), 0),
    gpsFakturi: gpsInvoicesYtd.length,
    gpsChakat: gpsInvoicesYtd.filter(isUnpaidInvoice).length,
    metaLiidove: metaChisto.reduce((s, r) => s + suma(r.leads), 0),
    metaRazhod: Object.entries(metaSpendByCurrency).map(([cur, a]) => (cur === "EUR" ? evro(a, 2) : formatMoney(a, cur))).join(" + ") || "—",
    meseci,
    imaDvizhenie: meseci.some((m) => m.polucheni !== 0 || m.razhodi !== 0),
    tozi: { mesec: tozi.ime, polucheni: tozi.polucheni, razhodi: tozi.razhodi },
    /** null = за миналия месец няма нито едно плащане в базата, затова не се сравнява */
    minal: minaliVlezli.length ? { mesec: mesec(minalKl, true), polucheni: sbor(minaliVlezli) } : null,
  };
}
export type Pari = ReturnType<typeof smetniPari>;

const KOFI = ["в срок", "до 30 дни", "31–60 дни", "над 60 дни"] as const;
/** Неплатеното по закъснение спрямо падежа. Без падеж стои при „в срок“: не може да е закъсняло. */
function narediKofi(redove: { due: string | null; ostatak: number }[], sega: Date) {
  const dnes = denNomer(sega)!;
  const kofi = KOFI.map((ime) => ({ ime: ime as string, stoinost: 0, broi: 0, bezPadezh: 0 }));
  for (const r of redove) {
    const kasno = r.due ? dnes - (denNomer(r.due) ?? dnes) : 0;
    const k = kofi[kasno <= 0 ? 0 : kasno <= 30 ? 1 : kasno <= 60 ? 2 : 3];
    k.stoinost += r.ostatak;
    k.broi++;
    if (!r.due) k.bezPadezh++;
  }
  return kofi;
}

/** Каквото се повтаря всеки месец: GPS устройствата и абонаментите. */
export function smetniPovtaryashto(gps: GpsRed[], abonamenti: AbonamentRed[]) {
  const gpsActive = gps.filter((d) => d.status === "active");
  const gpsMrr = gpsActive.reduce((s, d) => s + suma(d.monthly_fee), 0);
  const subsActive = abonamenti.filter((r) => r.active !== false);
  const monthlyEquivalent = (amount: number, period: string | null) => {
    if (period === "yearly" || period === "annual") return amount / 12;
    if (period === "quarterly") return amount / 3;
    if (period === "weekly") return amount * 4.33;
    return amount; // monthly / null
  };
  const subsMrr = subsActive.reduce((s, r) => s + monthlyEquivalent(suma(r.amount), r.billing_period), 0);
  return {
    obshto: gpsMrr + subsMrr,
    gps: gpsMrr,
    gpsBroi: gpsActive.length,
    abonamenti: subsMrr,
    abonamentiBroi: subsActive.length,
    /** абонаментите, които наистина носят пари; редовете нямат клиент, затова се броят те, а не хората */
    plashtat: subsActive.filter((r) => suma(r.amount) > 0).length,
  };
}
export type Povtaryashto = ReturnType<typeof smetniPovtaryashto>;

/** Кредитите, падежите и тегленото в брой („Пари · равносметка“). */
export function smetniZadalzheniya(pari: PariOverview) {
  const do7 = pari.upcoming.filter((u) => u.daysLeft <= 7);
  const minali = do7.filter((u) => u.daysLeft < 0);
  const parvi = do7.find((u) => u.daysLeft >= 0);
  const fokus = [...pari.summaries].reverse().find((s) => s.clientIncome > 0 || s.out > 0) ?? null;
  return {
    dalg: pari.totals.payableCompany + pari.totals.payablePersonal,
    dalgFirma: pari.totals.payableCompany,
    dalgLichen: pari.totals.payablePersonal,
    vnoskiMesec: pari.totals.installmentsCompany + pari.totals.installmentsPersonal,
    vzemaniya: pari.totals.receivable,
    zaDogovaryane: pari.totals.potential,
    do7Suma: do7.reduce((s, u) => s + u.amount, 0),
    do7Broi: do7.length,
    /** първият предстоящ; миналите падежи са отделно, защото не е ясно дали са платени */
    do7Parvi: parvi ? { ime: parvi.debt.name, data: parvi.date } : null,
    minaliSuma: minali.reduce((s, u) => s + u.amount, 0),
    minaliBroi: minali.length,
    padezhi: pari.upcoming.map((u) => ({ data: u.date, ime: u.debt.name, suma: u.amount, losho: u.daysLeft < 0 })),
    padezhiSuma: pari.upcoming.reduce((s, u) => s + u.amount, 0),
    tegleni: fokus?.cashWithdrawn ?? 0,
    /** false = за последните месеци няма нито едно записано движение: нулата не е факт */
    imaDvizheniya: pari.movements.length > 0,
    tegleniMesec: fokus?.month ?? null,
    tegleniOtKlienti: fokus?.clientIncome ?? 0,
    cherveni: pari.signals.filter((s) => s.level === "red").map((s) => s.title),
    /** излязлото от фирмените сметки по банката, за месеците с извлечение (без преводите между своите сметки) */
    izlezliBanka: pari.summaries.filter((s) => s.out > 0).map((s) => ({ mesec: s.month, suma: s.out })),
  };
}
export type Zadalzheniya = ReturnType<typeof smetniZadalzheniya>;

/** Под този дял от излязлото по банката записаните разходи не стигат, за да се вярва на „плащания минус разходи“. */
const DYAL_VPISANI = 0.5;
/**
 * Бележката „Не всички разходи по банката са вписани“. Сравняват се едни и същи месеци: тези от годината,
 * за които има банкови движения. Няма ли нито един, не може да се провери и бележката остава.
 */
export function lipsvatRazhodi(p: Pick<Pari, "meseci">, z: Pick<Zadalzheniya, "izlezliBanka"> | null): boolean {
  let banka = 0, vpisani = 0;
  for (const b of z?.izlezliBanka ?? []) {
    const m = p.meseci.find((x) => x.kl === b.mesec);
    if (!m) continue;
    banka += b.suma;
    vpisani += m.razhodi;
  }
  return banka <= 0 || vpisani < banka * DYAL_VPISANI;
}
