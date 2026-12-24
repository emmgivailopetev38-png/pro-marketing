import { followupState } from "@/lib/contacts/followup";
import { ACTIVITY_LABEL, type ActivityRow, type ContactRow } from "@/lib/contacts/types";
import type { OfferRow, PaymentRow } from "@/lib/crm/types";
import { broi, dataKratka, denNomer, denOtNomer, dni, evro, MESECI_KRATKI, preDni } from "@/lib/viz/format";
import { NO_ANSWER } from "@/lib/zvanene/rules";
import { dnesNomer, pari, suma, type Tablica } from "./obshto";

export type PulsVid = "obazhdane" | "sreshta" | "saobshtenie" | "oferta" | "plashtane" | "drugo";

const REDOVE: { vid: PulsVid; ime: string; cvyat: string; href: string }[] = [
  { vid: "obazhdane", ime: "Обаждания", cvyat: "var(--reka-1)", href: "#istoriya" },
  { vid: "sreshta", ime: "Срещи", cvyat: "var(--reka-2)", href: "#istoriya" },
  { vid: "saobshtenie", ime: "Съобщения", cvyat: "var(--viz-ink-2)", href: "#istoriya" },
  { vid: "oferta", ime: "Оферти", cvyat: "var(--reka-3)", href: "#smetki" },
  { vid: "plashtane", ime: "Плащания", cvyat: "var(--viz-zlato)", href: "#smetki" },
  { vid: "drugo", ime: "Друго", cvyat: "var(--viz-neutral)", href: "#istoriya" },
];

/** Най-много толкова дни назад и напред, за да не се смачкат скорошните. */
const NAZAD = 180, NAPRED = 60;

const VID: Record<string, PulsVid> = {
  call: "obazhdane", voice_call: "obazhdane", voice_outbound: "obazhdane", call_requested: "obazhdane",
  meeting: "sreshta", booking: "sreshta", booking_voice: "sreshta",
  email: "saobshtenie", email_sent: "saobshtenie", email_received: "saobshtenie", email_reply: "saobshtenie",
  viber_sent: "saobshtenie", viber_received: "saobshtenie", whatsapp_sent: "saobshtenie", whatsapp_received: "saobshtenie", client_message: "saobshtenie",
  offer: "oferta", offer_created: "oferta", offer_ready: "oferta", offer_sent: "oferta", presentation_sent: "oferta", proforma_sent: "oferta", contract_sent: "oferta", contract_signed: "oferta",
  payment: "plashtane", payment_received: "plashtane",
};
export const vidNaAktivnost = (tip: string): PulsVid => VID[tip] ?? "drugo";

/** Активностите, при които човекът наистина е бил отсреща. */
const CHUVANE: Record<string, string> = {
  call: "обаждане", voice_call: "разговор с Ели", meeting: "среща", email_received: "негов имейл", email_reply: "негов имейл",
  viber_received: "негово съобщение", whatsapp_received: "негово съобщение", client_message: "негово съобщение",
};

export type PulsTochka = { x: number; den: number; broi: number; redove: string[]; suma: number };
export type PulsNapred = { x: number; den: number; vid: PulsVid; ime: string; losho: boolean };
type Kontakt = Pick<ContactRow, "created_at" | "next_followup_at" | "last_heard_from_at">;

export function pulsNaKlienta(v: {
  contact: Kontakt;
  activities: readonly Pick<ActivityRow, "activity_type" | "title" | "occurred_at">[];
  payments: readonly Pick<PaymentRow, "amount" | "paid_at">[];
  offers: readonly Pick<OfferRow, "title" | "status" | "amount_gross" | "sent_at" | "created_at" | "valid_until">[];
  now: Date;
}) {
  const dnes = dnesNomer(v.now);
  const sega = v.now.getTime();
  type Sab = { den: number; vid: PulsVid; tekst: string; suma: number; ot: "zapis" | "red" };
  const sab: Sab[] = [];
  const add = (data: string | null, vid: PulsVid, tekst: string, s: number, ot: Sab["ot"]) => {
    const den = denNomer(data);
    if (den !== null) sab.push({ den, vid, tekst, suma: s, ot });
  };
  for (const p of v.payments) add(p.paid_at, "plashtane", `Платени ${evro(pari(p.amount))}`, pari(p.amount), "red");
  for (const o of v.offers) add(o.sent_at ?? o.created_at, "oferta", o.title, pari(o.amount_gross), "red");
  /* Плащането и офертата си имат редове в сметките: записът за същия ден е същото нещо. */
  const imaRed = new Set(sab.map((s) => `${s.vid}${s.den}`));
  for (const a of v.activities) {
    const vid = vidNaAktivnost(a.activity_type);
    if (imaRed.has(`${vid}${denNomer(a.occurred_at)}`)) continue;
    add(a.occurred_at, vid, a.title?.trim() || ACTIVITY_LABEL[a.activity_type] || "Запис", 0, "zapis");
  }
  const minali = sab.filter((s) => s.den <= dnes);

  /* ── напред: срещата, обещаното обаждане, краят на офертата ── */
  const napred: Omit<PulsNapred, "x">[] = [];
  const sreshta = v.activities
    .filter((a) => vidNaAktivnost(a.activity_type) === "sreshta" && new Date(a.occurred_at).getTime() > sega)
    .map((a) => a.occurred_at)
    .sort()[0];
  if (sreshta) napred.push({ den: denNomer(sreshta) ?? dnes, vid: "sreshta", ime: "среща", losho: false });
  const opit = v.activities
    .filter((a) => (a.activity_type === "call" || a.activity_type === "meeting") && new Date(a.occurred_at).getTime() <= sega)
    .map((a) => a.occurred_at)
    .sort()
    .at(-1) ?? null;
  const sast = followupState(v.contact, opit, v.now);
  const obesht = denNomer(v.contact.next_followup_at);
  if (obesht !== null && sast !== "fulfilled" && sast !== "none") napred.push({ den: obesht, vid: "obazhdane", ime: "обаждане", losho: sast === "overdue" });
  for (const o of v.offers) {
    const krai = denNomer(o.valid_until);
    if (krai !== null && krai >= dnes && (o.status === "sent" || o.status === "viewed")) napred.push({ den: krai, vid: "oferta", ime: "край на офертата", losho: false });
  }
  napred.sort((a, b) => a.den - b.den);

  /* ── последният път, в който сме се чули ── */
  const chuvaniya = v.activities
    .filter((a) => CHUVANE[a.activity_type] && new Date(a.occurred_at).getTime() <= sega && !(a.activity_type === "call" && NO_ANSWER.test(a.title ?? "")))
    .map((a) => ({ den: denNomer(a.occurred_at) ?? 0, kak: CHUVANE[a.activity_type] }));
  const heard = denNomer(v.contact.last_heard_from_at);
  if (heard !== null && heard <= dnes && !chuvaniya.some((c) => c.den >= heard)) chuvaniya.push({ den: heard, kak: "" });
  const posl = chuvaniya.reduce<(typeof chuvaniya)[number] | null>((n, c) => (!n || c.den > n.den ? c : n), null);

  /* ── мащабът ── */
  const parvi = Math.min(dnes, ...minali.map((s) => s.den), denNomer(v.contact.created_at) ?? dnes);
  const ot = Math.min(dnes - 14, Math.max(parvi, dnes - NAZAD));
  const do_ = Math.max(dnes + 7, Math.min(dnes + NAPRED, Math.max(dnes, ...napred.map((n) => n.den)) + 2));
  const X = (den: number) => ((Math.min(do_, Math.max(ot, den)) - ot) / (do_ - ot)) * 100;

  const redove = REDOVE.map((r) => {
    const s = minali.filter((x) => x.vid === r.vid);
    const poDen = new Map<number, Sab[]>();
    for (const x of s) if (x.den >= ot) poDen.set(x.den, [...(poDen.get(x.den) ?? []), x]);
    const tochki: PulsTochka[] = [...poDen.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([den, xs]) => ({ x: X(den), den, broi: xs.length, suma: suma(xs.map((x) => x.suma)), redove: xs.slice(0, 3).map((x) => x.tekst.slice(0, 80)) }));
    return { ...r, broi: s.length, suma: suma(s.map((x) => x.suma)), posleden: s.length ? Math.max(...s.map((x) => x.den)) : null, tochki };
  }).filter((r) => r.vid !== "drugo" || r.broi > 0);

  /* ── изводът ── */
  const minaloVreme = posl ? `Последно се чухте ${preDni(dnes - posl.den)}${posl.kak ? ` (${posl.kak})` : ""}` : "Още не сте се чували";
  const kasni = napred.find((n) => n.losho);
  const sledva = napred.find((n) => !n.losho && n.den >= dnes);
  const kogaE = (d: number) => (d - dnes <= 1 ? preDni(dnes - d) : `на ${dataKratka(denOtNomer(d))}`);
  const napredTekst = kasni
    ? `обещаното обаждане закъснява с ${dni(dnes - kasni.den)}`
    : sledva
      ? sledva.vid === "oferta" ? `офертата важи до ${dataKratka(denOtNomer(sledva.den))}` : `следва ${sledva.ime} ${kogaE(sledva.den)}`
      : "няма дата за следваща стъпка";
  const stari = minali.filter((s) => s.den < ot).length;
  const pod = [
    `${broi(minali.length, "събитие", "събития")} от ${dataKratka(denOtNomer(parvi), true)} насам.`,
    stari ? `Показани са последните ${dni(NAZAD)}, по-старите събития са ${stari}.` : "",
  ].filter(Boolean).join(" ");

  const tablica: Tablica = {
    kolony: ["Вид", "Брой", "Последно", "Сума"],
    redove: redove.map((r) => [r.ime, r.broi, r.posleden === null ? "няма" : dataKratka(denOtNomer(r.posleden), true), r.suma > 0 ? evro(r.suma) : ""]),
  };
  return {
    zaglavie: `${minaloVreme}, ${napredTekst}`,
    pod,
    trevoga: !!kasni,
    redove,
    napred: napred.map((n) => ({ ...n, x: X(n.den) })),
    dnesX: X(dnes),
    os: osNaPulsa(ot, do_, dnes).map((b) => ({ ...b, x: X(b.den) })),
    tablica,
    prazno: minali.length || napred.length ? null : "Още няма записи по този човек. Първото обаждане или бележка ще се появи тук.",
  };
}

/**
 * Надписите под оста: „днес“ и началото на месеците (или седмиците при кратка история).
 * `ryadka`: нечетна седмица, броена от „днес“; на тесен екран се скрива, за да не се застъпват датите.
 */
function osNaPulsa(ot: number, do_: number, dnes: number): { den: number; tekst: string; dnes: boolean; ryadka?: boolean }[] {
  const out: ReturnType<typeof osNaPulsa> = [{ den: dnes, tekst: "днес", dnes: true }];
  const daleche = (d: number) => Math.abs(d - dnes) / (do_ - ot) > 0.1 && (d - ot) / (do_ - ot) > 0.03 && (do_ - d) / (do_ - ot) > 0.05;
  if (do_ - ot <= 50) {
    for (let d = dnes - 7 * Math.floor((dnes - ot) / 7); d <= do_; d += 7) if (daleche(d)) out.push({ den: d, tekst: dataKratka(denOtNomer(d)), dnes: false, ryadka: (Math.abs(d - dnes) / 7) % 2 === 1 });
  } else {
    for (let d = ot; d <= do_; d++) {
      const [, m, den] = denOtNomer(d).split("-").map(Number);
      if (den === 1 && daleche(d)) out.push({ den: d, tekst: MESECI_KRATKI[m - 1], dnes: false });
    }
  }
  return out.sort((a, b) => a.den - b.den);
}
