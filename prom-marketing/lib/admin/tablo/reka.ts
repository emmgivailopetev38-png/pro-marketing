import type { ContactStage } from "@/lib/contacts/types";
import { evro, preDni } from "@/lib/viz/format";
import type { RekaChovek, RekaVhod } from "@/lib/viz/reka";
import { imeNaEtap, poIzvori } from "./izvori";
import { DAY_MS, imeNa, predi, suma } from "./obshto";
import type { Pari } from "./pari";
import type { AktivnostRed, KontaktRed, SreshtaRed } from "./tipove";

/** Колко души най-много се пращат към чекмеджето. */
export const TAVAN_HORA = 40;
/** Под толкова души на стъпката делът е случаен и не се сочи като място, където се запушва. */
export const MIN_ZA_TESNINA = 8;

const SRESHTA_ETAPI = new Set<ContactStage>(["discovery", "presentation_sent", "offer_sent", "negotiating", "won"]);
const OFERTA_ETAPI = new Set<ContactStage>(["offer_sent", "negotiating", "won"]);
// „booking“ го няма: Cal.com го записва и при отмяна. Живата среща идва от календара по имейл.
const SRESHTA_AKT = new Set(["meeting", "booking_voice"]);
// „offer_created“ го няма: записва се и при чернова, която човекът не е видял.
const OFERTA_AKT = new Set(["offer", "offer_sent"]);
const OFERTA_STATUS = new Set(["sent_offer", "sent_proforma", "ready_to_close"]);
const OTMENENI = new Set(["cancelled", "rejected"]);

/** Кохортата: всички контакти от последните 30 дни (същият филтър като първата стъпка на фунията досега). Вътре са и личните, и вписаните на ръка. */
export function kohorta(kontakti: KontaktRed[], sega: Date): KontaktRed[] {
  const ot = new Date(sega.getTime() - 30 * DAY_MS).toISOString();
  return kontakti.filter((c) => c.created_at >= ot);
}

/** Докъде е стигнал всеки: 0 контакт, 1 разговор, 2 среща, 3 оферта, 4 клиент. */
export function dokade(kohorta: KontaktRed[], aktivnosti: AktivnostRed[], sreshti: SreshtaRed[]): Map<string, number> {
  const sledi = new Map<string, Set<string>>();
  for (const a of aktivnosti) {
    const s = sledi.get(a.contact_id);
    if (s) s.add(a.activity_type);
    else sledi.set(a.contact_id, new Set([a.activity_type]));
  }
  const imat = (c: KontaktRed, vidove: Set<string>) => [...(sledi.get(c.id) ?? [])].some((t) => vidove.has(t));
  const sreshtaPoImeil = new Set(sreshti.filter((b) => !OTMENENI.has(b.status)).map((b) => (b.attendee_email ?? "").trim().toLowerCase()).filter(Boolean));
  return new Map(
    kohorta.map((c) => {
      if (c.stage === "won") return [c.id, 4];
      if (OFERTA_ETAPI.has(c.stage) || OFERTA_STATUS.has(c.followup_status ?? "") || imat(c, OFERTA_AKT)) return [c.id, 3];
      const imeil = (c.email ?? "").trim().toLowerCase();
      if (SRESHTA_ETAPI.has(c.stage) || imat(c, SRESHTA_AKT) || (imeil && sreshtaPoImeil.has(imeil))) return [c.id, 2];
      // Набирането не е разговор: „call“ се пише и когато никой не е вдигнал. Чут човек = разговор
      // с гласовия агент или попълнено „последно чут“ (слага се само при истински разговор).
      if (c.last_heard_from_at || sledi.get(c.id)?.has("voice_call")) return [c.id, 1];
      return [c.id, 0];
    }),
  );
}

/** Загубените накрая, после най-голямата сума, после най-новият. */
const podredi = (a: KontaktRed, b: KontaktRed) =>
  Number(a.stage === "lost") - Number(b.stage === "lost") || suma(b.deal_value_eur) - suma(a.deal_value_eur) || (a.created_at < b.created_at ? 1 : a.created_at > b.created_at ? -1 : 0);

function spisak(hora: KontaktRed[], sega: Date): RekaChovek[] {
  return [...hora].sort(podredi).slice(0, TAVAN_HORA).map((c) => {
    const d = predi(c.created_at, sega);
    const s = suma(c.deal_value_eur);
    return {
      id: c.id, ime: imeNa(c), href: `/admin/clients/${c.id}`,
      pod: [c.company?.trim(), imeNaEtap(c.stage).toLocaleLowerCase("bg"), s > 0 ? evro(s) : null, d === null ? null : `дошъл ${preDni(d)}`].filter(Boolean).join(", "),
    };
  });
}

const STAPKI = [
  { kluch: "kontakt", ime: "контакта", ime1: "контакт", imeOt: "контактите", zaglavie: "Контакти" },
  { kluch: "razgovor", ime: "разговора", ime1: "разговор", imeOt: "разговорите", zaglavie: "Разговори" },
  { kluch: "sreshta", ime: "срещи", ime1: "среща", imeOt: "срещите", zaglavie: "Срещи" },
  { kluch: "oferta", ime: "оферти", ime1: "оферта", imeOt: "офертите", zaglavie: "Оферти" },
  { kluch: "klient", ime: "клиенти", ime1: "клиент", imeOt: "клиентите", zaglavie: "Клиенти" },
];
const RAKAVI = ["без разговор", "без среща", "без оферта", "без сделка"];
export const ETIKET_TESNINA = "Тук се запушва";

export type Tesnina = { /** индексът на стъпката, след която спират */ sled: number; predi: number; spreni: number; dyal: number };

/** Най-ниският дял спрямо предишната стъпка, ако тя има поне 8 души и след нея наистина има спрели. */
export function nameriTesnina(broi: number[]): Tesnina | null {
  let nai: Tesnina | null = null;
  for (let i = 1; i < broi.length; i++) {
    const p = broi[i - 1];
    if (p < MIN_ZA_TESNINA || broi[i] >= p) continue;
    const d = broi[i] / p;
    if (!nai || d < nai.dyal) nai = { sled: i - 1, predi: p, spreni: p - broi[i], dyal: d };
  }
  return nai;
}

/** Реката: кой докъде е стигнал. Всяка стъпка е подмножество на предишната. */
export function smetniReka(v: { sega: Date; kontakti: KontaktRed[]; aktivnosti: AktivnostRed[]; sreshti: SreshtaRed[]; pari: Pari | null }) {
  const hora = kohorta(v.kontakti, v.sega);
  const nivo = dokade(hora, v.aktivnosti, v.sreshti);
  const stignali = STAPKI.map((_, i) => hora.filter((c) => (nivo.get(c.id) ?? 0) >= i));
  const broi = stignali.map((h) => h.length);
  const tesnina = nameriTesnina(broi);
  const ofertiEur = stignali[3].filter((c) => c.stage !== "won" && c.stage !== "lost").reduce((s, c) => s + suma(c.deal_value_eur), 0);
  const danni: RekaVhod = {
    iztochnici: poIzvori(hora, (c) => c.source).map((g) => ({ kluch: g.kluch, ime: g.ime, dalgo: g.dalgo, broi: g.redove.length, cvyat: g.cvyat })),
    stapki: STAPKI.map((s, i) => ({
      ...s, broi: broi[i], href: "/admin/clients",
      // Контактите и разговорите са много: списъкът им е страницата „Клиенти“.
      ...(i >= 2 && broi[i] > 0 ? { hora: spisak(stignali[i], v.sega) } : {}),
      ...(i === 3 && ofertiEur > 0 ? { pod: `чакат ${evro(ofertiEur)}` } : {}),
    })),
    rakavi: RAKAVI.map((ime, i) => {
      const spreni = stignali[i].filter((c) => nivo.get(c.id) === i);
      return { sledStapka: STAPKI[i].kluch, ime, broi: spreni.length, hora: spisak(spreni, v.sega), href: spreni.length > TAVAN_HORA ? "/admin/clients" : undefined };
    }),
    tesnina: tesnina ? { sledStapka: STAPKI[tesnina.sled].kluch, etiket: ETIKET_TESNINA } : null,
    pari: v.pari ? { mesec: v.pari.tozi.mesec, polucheni: v.pari.tozi.polucheni, razhodi: v.pari.tozi.razhodi, nadpis: `всичко получено през ${v.pari.tozi.mesec}` } : null,
  };
  return { danni, broi, tesnina };
}
export type RekaModel = ReturnType<typeof smetniReka>;
