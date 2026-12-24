import type { ContactStage } from "@/lib/contacts/types";
import { dataKratka, denNomer, denOtNomer } from "@/lib/viz/format";
import { doshalSam, ETAPI, imeNaEtap, podrobnoIme, izvorOt, poIzvori } from "./izvori";
import { buildSparkline, DAY_MS, imeNa, suma } from "./obshto";
import type { AktivnostRed, KontaktRed, SreshtaRed } from "./tipove";

export type SdelkaRed = { id: string; ime: string; firma: string | null; etap: string; stapka: number; suma: number; href: string };

/** Числата за продажбите от старото табло, по същия начин (доказано в staro.test.ts). */
export function smetniProdazhbi(d: { sega: Date; kontakti: KontaktRed[]; aktivnosti: AktivnostRed[]; sreshti: SreshtaRed[] }) {
  const { sega, kontakti: allContacts, aktivnosti, sreshti: allBookings } = d;
  const nowMs = sega.getTime();
  const nowIso = sega.toISOString();
  const sevenAgo = new Date(nowMs - 7 * DAY_MS).toISOString();
  const fourteenAgo = new Date(nowMs - 14 * DAY_MS).toISOString();
  const thirtyAgo = new Date(nowMs - 30 * DAY_MS).toISOString();
  const active = allContacts.filter((c) => c.stage !== "lost");
  const naEtap = (s: ContactStage) => active.filter((c) => c.stage === s);

  const etapi = ETAPI.map((e) => {
    const hora = naEtap(e.kluch);
    return { ...e, broi: hora.length, suma: hora.reduce((s, c) => s + suma(c.deal_value_eur), 0) };
  });

  const createdLast7 = active.filter((c) => c.created_at >= sevenAgo).length;
  const createdPrev7 = active.filter((c) => c.created_at >= fourteenAgo && c.created_at < sevenAgo).length;

  const reachedContacted = allContacts.filter((c) =>
    ["contacted", "discovery", "presentation_sent", "offer_sent", "negotiating", "won"].includes(c.stage)
  ).length;
  const wonCount = allContacts.filter((c) => c.stage === "won").length;
  const conversionPct = reachedContacted > 0 ? Math.round((wonCount / reachedContacted) * 100) : 0;
  const pipelineEur = active
    .filter((c) => ["offer_sent", "negotiating", "presentation_sent"].includes(c.stage))
    .reduce((s, c) => s + suma(c.deal_value_eur), 0);
  const wonEur = allContacts.filter((c) => c.stage === "won").reduce((s, c) => s + suma(c.deal_value_eur), 0);
  const pipelineShare = pipelineEur + wonEur > 0 ? Math.round((pipelineEur / (pipelineEur + wonEur)) * 100) : 0;

  const upcomingBookings = allBookings.filter((b) => b.status !== "cancelled" && b.scheduled_at >= nowIso).length;
  const provedeniPrez = (g: number, m: number) =>
    allBookings.filter((b) => {
      if (b.status !== "completed") return false;
      const x = new Date(b.scheduled_at);
      return x.getFullYear() === g && x.getMonth() === m;
    }).length;
  const minal = new Date(sega.getFullYear(), sega.getMonth() - 1, 1);
  const completedThisMonth = provedeniPrez(sega.getFullYear(), sega.getMonth());
  const completedPrevMonth = provedeniPrez(minal.getFullYear(), minal.getMonth());

  const imeili = aktivnosti.filter((a) => a.activity_type === "email_sent");
  const emailsLast7 = imeili.filter((a) => a.occurred_at >= sevenAgo).length;
  const emailsPrev7 = imeili.filter((a) => a.occurred_at >= fourteenAgo && a.occurred_at < sevenAgo).length;

  const offerSentCount = active.filter((c) => c.stage === "offer_sent" || c.followup_status === "sent_offer").length;
  const presentationSentCount = active.filter((c) => c.stage === "presentation_sent" || c.followup_status === "sent_presentation").length;

  const poIzvor = new Map<string, number>();
  for (const c of active) poIzvor.set(c.source, (poIzvor.get(c.source) ?? 0) + 1);
  const izvoriVsichki = [...poIzvor.entries()]
    .map(([source, broi]) => ({ ime: podrobnoIme(source), broi, cvyat: izvorOt(source).cvyat }))
    .sort((a, b) => b.broi - a.broi);

  const naiBlizo: SdelkaRed[] = active
    .filter((c) => ["presentation_sent", "offer_sent", "negotiating"].includes(c.stage))
    .sort((a, b) => {
      const va = suma(a.deal_value_eur), vb = suma(b.deal_value_eur);
      if (va !== vb) return vb - va;
      return a.updated_at < b.updated_at ? 1 : -1;
    })
    .slice(0, 5)
    .map((c) => ({
      id: c.id, ime: imeNa(c), firma: c.company?.trim() || null, etap: imeNaEtap(c.stage),
      stapka: ETAPI.findIndex((e) => e.kluch === c.stage), suma: suma(c.deal_value_eur), href: `/admin/clients/${c.id}`,
    }));

  // Фунията по записани действия, както се броеше досега (набраният без вдигане също е „говорихме“).
  const cohort = allContacts.filter((c) => c.created_at >= thirtyAgo);
  const cohortIds = new Set(cohort.map((c) => c.id));
  const talkedTypes = new Set(["call", "voice_call", "meeting"]);
  const sAktivnost = (f: (t: string) => boolean) =>
    new Set(aktivnosti.filter((a) => f(a.activity_type) && cohortIds.has(a.contact_id)).map((a) => a.contact_id)).size;
  const offerStages = new Set<ContactStage>(["offer_sent", "negotiating", "won"]);
  const funia = [
    { ime: "Контакти", broi: cohort.length },
    { ime: "Говорихме", broi: sAktivnost((t) => talkedTypes.has(t)) },
    { ime: "Срещи", broi: sAktivnost((t) => t === "meeting") },
    { ime: "Оферти", broi: cohort.filter((c) => offerStages.has(c.stage) || c.followup_status === "sent_offer").length },
    { ime: "Клиенти", broi: cohort.filter((c) => c.stage === "won").length },
  ];

  const last30 = aktivnosti.filter((a) => a.occurred_at >= thirtyAgo);
  const newContacts30 = active.filter((c) => c.created_at >= thirtyAgo);
  return {
    etapi,
    vsichki: allContacts.length,
    aktivni: active.length,
    novi7: createdLast7,
    aktivniDelta: createdLast7 - createdPrev7,
    kontaktuvani: reachedContacted,
    specheleni: wonCount,
    konversiaPct: conversionPct,
    vPregovoriEur: pipelineEur,
    specheleniEur: wonEur,
    dyalPregovori: pipelineShare,
    predstoyashti: upcomingBookings,
    sreshtiMesec: completedThisMonth,
    sreshtiDelta: completedThisMonth - completedPrevMonth,
    imeili7: emailsLast7,
    imeiliDelta: emailsLast7 - emailsPrev7,
    imeiliHod: buildSparkline(imeili.filter((a) => a.occurred_at >= fourteenAgo), 14, sega),
    oferti: offerSentCount,
    prezentacii: presentationSentCount,
    izvoriVsichki,
    naiBlizo,
    funia,
    aktivnost30: last30.length,
    aktivnostHod: buildSparkline(last30, 30, sega),
    noviKontakti30: newContacts30.length,
    noviHod: buildSparkline(newContacts30.map((c) => ({ occurred_at: c.created_at })), 30, sega),
    novi72: active.filter((c) => c.created_at >= new Date(nowMs - 72 * 3600 * 1000).toISOString()).length,
  };
}
export type Prodazhbi = ReturnType<typeof smetniProdazhbi>;

/**
 * Контактите на реката по дни в София и по източник, но само дошлите сами (doshalSam), затова тук
 * думата е „лийдове“: с личните и вписаните на ръка сушата не се вижда. Сборът на колоните плюс `lichni` е точно броят в реката.
 */
export function smetniPoDni(vsichki: KontaktRed[], sega: Date) {
  const kohorta = vsichki.filter((c) => doshalSam(c.source));
  const dnes = denNomer(sega)!;
  const parvi = dnes - 30;
  const n = 31;
  const kosh = (c: KontaktRed) => Math.min(n - 1, Math.max(0, (denNomer(c.created_at) ?? parvi) - parvi));
  const serii = poIzvori(kohorta, (c) => c.source).map((g) => {
    const po = new Array<number>(n).fill(0);
    for (const c of g.redove) po[kosh(c)]++;
    return { kluch: g.kluch, ime: g.ime, cvyat: g.cvyat, broi: g.redove.length, po };
  });
  const dni = Array.from({ length: n }, (_, i) => ({
    ime: dataKratka(denOtNomer(parvi + i)),
    obshto: serii.reduce((s, g) => s + g.po[i], 0),
  }));
  // Дни подред без нито един лийд, броени назад от вчера: днешният още тече.
  let suha = 0;
  if (dni[n - 1].obshto === 0) for (let i = n - 2; i >= 0 && dni[i].obshto === 0; i--) suha++;
  return { serii, dni, obshto: kohorta.length, lichni: vsichki.length - kohorta.length, srednoNaDen: kohorta.length / 30, sushaDni: kohorta.length ? suha : 0, dnes: dni[n - 1].obshto };
}
export type PoDni = ReturnType<typeof smetniPoDni>;
