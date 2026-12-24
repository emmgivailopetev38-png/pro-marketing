import { CONTACT_STAGES, type ContactRow, type ContactStage } from "@/lib/contacts/types";
import { broi, denNomer, dni, evro } from "@/lib/viz/format";
import { ETAPI, IME_ETAP, imeNa, kadeEMaks, OTVORENI, pari, suma, type Tablica } from "./obshto";

export type KlientRed = Pick<ContactRow, "id" | "full_name" | "company" | "stage" | "deal_value_eur" | "created_at" | "last_heard_from_at">;

/** Толкова контакта зарежда страницата; стигнат ли се, графиките го казват. */
export const GRANITSA_KLIENTI = 500;
/** Отворена сделка без запис над толкова дни е проблем. */
export const PRAG_TISHINA = 5;

/** `?stage=` от адреса → начален филтър на списъка. Непознат етап (или няколко) не филтрира нищо. */
export const etapOtAdres = (v: string | string[] | undefined): ContactStage | "all" => CONTACT_STAGES.find((s) => s === v) ?? "all";

export type Aktivnosti = {
  /** Последната минала активност по контакт. */
  posledni: ReadonlyMap<string, string>;
  /** Най-старата заредена активност, ако списъкът е отрязан; null = заредено е всичко. */
  naiStara: string | null;
  zaredeni: boolean;
};

/** Базата може да върне най-много 1000 реда, затова пълен списък значи „под 1000“. */
export function granicaNaAktivnostite(redove: readonly { occurred_at: string }[]): string | null {
  return redove.length >= 1000 ? redove[redove.length - 1].occurred_at : null;
}

export type Tishina = { dni: number; /** Точният брой не се знае, поне толкова са. */ pone: boolean };

/**
 * Дни от последния запис в картона (или от последното чуване). Без записи: от създаването.
 * Стои в клетка на старата таблица, затова никога не хвърля: при счупен ред връща null и клетката е празна.
 */
export function tishina(r: KlientRed, a: Aktivnosti, dnes: number): Tishina | null {
  try {
    return smetniTishina(r, a, dnes);
  } catch (e) {
    console.error("[admin/viz-rabota/tishina]", e);
    return null;
  }
}

function smetniTishina(r: KlientRed, a: Aktivnosti, dnes: number): Tishina | null {
  if (!a.zaredeni) return null;
  const minal = (d: string | null | undefined) => {
    const n = denNomer(d);
    return n !== null && n <= dnes ? n : null;
  };
  const zapisi = [minal(a.posledni.get(r.id)), minal(r.last_heard_from_at)].filter((n) => n !== null);
  if (zapisi.length) return { dni: dnes - Math.max(...zapisi), pone: false };
  const sazdaden = minal(r.created_at) ?? dnes;
  const stara = denNomer(a.naiStara);
  if (stara === null || sazdaden >= stara) return { dni: dnes - sazdaden, pone: false };
  return { dni: Math.max(0, dnes - stara), pone: true };
}

export const tishinaTekst = (t: Tishina): string => (t.pone ? `над ${dni(t.dni)}` : t.dni === 0 ? "днес" : dni(t.dni));

export const eTrevoga = (r: Pick<KlientRed, "stage">, t: Tishina): boolean => OTVORENI.has(r.stage) && t.dni > PRAG_TISHINA;

export function lentaPoEtapi(rows: readonly KlientRed[], samoSImeil = false) {
  const poEtap = [...ETAPI, { kluch: "lost" as const, ime: IME_ETAP.lost }].map((e) => {
    const r = rows.filter((x) => x.stage === e.kluch);
    return { ...e, broi: r.length, suma: suma(r.map((x) => pari(x.deal_value_eur))) };
  });
  const lost = poEtap[poEtap.length - 1];
  const etapi = poEtap.slice(0, -1).map((e) => ({ kluch: e.kluch as string, ime: e.ime, broi: e.broi, suma: e.suma > 0 ? e.suma : null, pod: "без сума" }));
  const blizo = poEtap.filter((e) => e.kluch === "offer_sent" || e.kluch === "negotiating");
  const pariBlizo = suma(blizo.map((e) => e.suma)), horaBlizo = suma(blizo.map((e) => e.broi));
  const vRabota = poEtap.slice(1, -2);
  const broiVRabota = suma(vRabota.map((e) => e.broi));
  const naj = vRabota[kadeEMaks(vRabota.map((e) => e.broi))];

  const zaglavie = !rows.length
    ? "Още няма контакти"
    : pariBlizo > 0
      ? `${evro(pariBlizo)} чакат при ${broi(horaBlizo, "човек", "души")} с оферта или в преговори`
      : broiVRabota > 0
        ? `${broi(broiVRabota, "човек е", "души са")} в работа, най-много в „${naj.ime}“`
        : `${broi(rows.length, "контакт", "контакта")}, още никой не е в работа`;
  const pod = [
    samoSImeil ? "Само хората, на които сме пратили имейл." : rows.length >= GRANITSA_KLIENTI ? `От последните ${rows.length} контакта.` : "",
    "Натисни етап и списъкът долу показва само него.",
    lost.broi ? `Загубени: ${lost.broi}.` : "",
  ].filter(Boolean).join(" ");
  const tablica: Tablica = { kolony: ["Етап", "Хора", "Сума"], redove: poEtap.map((e) => [e.ime, e.broi, evro(e.suma)]) };
  return { etapi, zaglavie, pod, tablica };
}

/** Отворените сделки, при които тишината струва най-много (дни × сума), показани по дни. */
export function koyMalchi(rows: readonly KlientRed[], a: Aktivnosti, dnes: number, maks = 5) {
  const vsichki = rows
    .filter((r) => OTVORENI.has(r.stage))
    .flatMap((r) => {
      const t = tishina(r, a, dnes);
      return t ? [{ r, t, pari: pari(r.deal_value_eur), tezhest: t.dni * Math.max(1, pari(r.deal_value_eur)) }] : [];
    });
  const naiTezhki = [...vsichki].sort((x, y) => y.tezhest - x.tezhest || y.t.dni - x.t.dni).slice(0, maks);
  const nad = vsichki.filter((v) => eTrevoga(v.r, v.t)).length;
  const prav = naiTezhki.find((v) => eTrevoga(v.r, v.t));
  /* Редът е по тежест (дни × сума), за да е първият същият, за когото говори заглавието. */
  const lenti = naiTezhki.map((v) => ({
      ime: imeNa(v.r),
      pod: IME_ETAP[v.r.stage],
      stoinost: v.t.dni,
      vtora: v.pari > 0 ? evro(v.pari) : "без сума",
      href: `/admin/clients/${v.r.id}`,
      cvyat: eTrevoga(v.r, v.t) ? "var(--viz-trevoga)" : "var(--viz-neutral)",
    }));
  const zaglavie = !vsichki.length
    ? "Няма отворени сделки"
    : !prav
      ? `Никоя отворена сделка не мълчи над ${dni(PRAG_TISHINA)}`
      : prav.pari > 0
        ? `${imeNa(prav.r)}: ${tishinaTekst(prav.t)} тишина по сделка за ${evro(prav.pari)}`
        : `${imeNa(prav.r)}: ${tishinaTekst(prav.t)} без запис`;
  const pod = !vsichki.length
    ? "Влизат сделките от „Проучване“ до „Преговори“."
    : nad > 0
      ? `${nad} от ${broi(vsichki.length, "отворена сделка мълчи", "отворени сделки мълчат")} над ${dni(PRAG_TISHINA)}. Първи са тези с най-много дни и пари.`
      : `${broi(vsichki.length, "отворена сделка", "отворени сделки")}, всички с пресен запис.`;
  return { lenti, zaglavie, pod, nad, obshto: vsichki.length };
}
