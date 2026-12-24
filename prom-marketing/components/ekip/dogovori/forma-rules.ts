/** Живата сметка и проверките на формата (24.12.2026). Същите правила, с които сървърът прави договора. */
import { proveriGranici, samoSobstvenik } from "@/lib/dogovori/granici-rules";
import { type DdsRezhim } from "@/lib/dogovori/pari-rules";
import { ddsRezhim, podgotvi } from "@/lib/dogovori/podgotovka-rules";
import { pochisti } from "@/lib/dogovori/schema";
import { prazna, vyarno } from "@/lib/dogovori/sglobi-rules";
import type { Danni, DogovorDanni, Obrazec, Pole, Spisaci } from "@/lib/dogovori/tipove";

export interface Smetka {
  redove: { etiket: string; suma: string; glaven?: boolean }[];
  vnoski: { koga: string; suma: string }[];
}

const DDS_ETIKET: Record<DdsRezhim, string> = {
  bg: "ДДС 20 %",
  vklyuchen: "в това число ДДС 20 %",
  obratno: "ДДС (начислява го клиентът)",
  izvan: "ДДС (извън обхвата)",
};

/** Цената, ДДС-то и вноските от това, което е попълнено дотук. null = още няма цена. */
export function smetka(o: Obrazec, d: DogovorDanni): Smetka | null {
  let t: Record<string, string>;
  let sp: NonNullable<ReturnType<typeof podgotvi>["spisaci"]>;
  try {
    // „бланка“: недовършените данни не са грешка, докато човекът пише
    ({ tekstove: t, spisaci: sp = {} } = podgotvi(o, d, { blanka: true }));
  } catch {
    return null;
  }
  const dds = DDS_ETIKET[ddsRezhim(d.poleta)];
  const redove: Smetka["redove"] = [];
  const red = (etiket: string, suma: string | undefined, glaven?: boolean) => {
    if (suma) redove.push({ etiket, suma, ...(glaven ? { glaven } : {}) });
  };
  if (o.vid === "akademia_fl") red("Цена с ДДС", t.cena_kraina, true);
  else if (t.cena_neto) {
    red("Без ДДС", t.cena_neto);
    red(dds, t.dds_suma);
    red("Общо", t.cena_kraina, true);
  }
  if (t.cena_mesechno) {
    for (const [, ime, suma] of sp.mesechni ?? []) red(ime, suma);
    red(dds, t.cena_mesechno_dds);
    red("Общо на месец", t.cena_mesechno_kraina, true);
  } else red("Поддръжка на месец, с ДДС", t.cena_poddrazhka_kraina);
  red("Внедряване, еднократно, с ДДС", t.cena_vnedryavane_kraina);
  if (!redove.length) return null;
  return { redove, vnoski: (sp.vnoski_kraina ?? []).map(([, koga, suma]) => ({ koga, suma })) };
}

/** Кои полета се виждат при този избор. */
export const vidimi = (o: Obrazec, d: Danni): Pole[] => o.poleta.filter((p) => vyarno(p.ako, d));

/** Защо договорът ще мине през Ивайло. Мълчи, докато цената още не е вписана. */
export function granicaZaEkrana(o: Obrazec, d: Danni, eSobstvenik: boolean, spisaci: Spisaci = {}): string | null {
  if (eSobstvenik) return null;
  const chaka = vidimi(o, d).some((p) => p.tip === "pari" && p.zadalzhitelno === true && prazna(d[p.klyuch]));
  const nyamaUsluga = o.vid === "mesechni" && !["usluga_poddrazhka", "usluga_agent", "usluga_marketing"].some((k) => d[k] === true);
  return samoSobstvenik(d) ?? (chaka || nyamaUsluga ? null : proveriGranici(o.vid, d, false, spisaci));
}

/** Какво още липсва, с думите от формата, по реда на формата. */
export function ostava(o: Obrazec, greshki: Record<string, string>): { klyuch: string; etiket: string; greshka: string }[] {
  return [...o.poleta, ...o.spisaci].filter((p) => greshki[p.klyuch]).map((p) => ({ klyuch: p.klyuch, etiket: p.etiket, greshka: greshki[p.klyuch] }));
}

/** Всичко за екрана от суровите стойности на полетата. */
export function sastoyanie(o: Obrazec, surovi: DogovorDanni, eSobstvenik: boolean) {
  const chernova = pochisti(o, surovi, { chernova: true });
  return {
    /** грешни (не празни) стойности: пречат на записа */
    greshni: chernova.greshki,
    ostava: ostava(o, pochisti(o, surovi).greshki),
    vidimi: vidimi(o, chernova.danni.poleta),
    vidimiSpisaci: o.spisaci.filter((s) => vyarno(s.ako, chernova.danni.poleta)),
    smetka: smetka(o, chernova.danni),
    granica: granicaZaEkrana(o, chernova.danni.poleta, eSobstvenik, chernova.danni.spisaci),
  };
}

type DanniKarton = { ime: string; firma: string; imeil: string; telefon: string };
/** Данните от картона към полетата; вече попълненото от човека не се пипа. */
export function otKarton(k: DanniKarton, d: Danni): Danni {
  const fl = d.klient_vid === "fizichesko_lice";
  const nov: Danni = { klient_ime: fl ? k.ime : k.firma || k.ime, klient_predstavlyavasht: fl ? "" : k.ime, klient_imeil: k.imeil, klient_telefon: k.telefon };
  return Object.fromEntries(Object.entries(nov).filter(([kl, v]) => v && prazna(d[kl])));
}

/** Кой е клиентът: всичко това е за един човек или фирма и не се пренася към друг. */
const SAMOLICHNOST = ["klient_ime", "klient_eik", "klient_profesia", "klient_darzhava", "klient_reg_nomer", "klient_dds_nomer", "vies_data", "klient_adres", "klient_predstavlyavasht", "klient_imeil", "klient_telefon", "lice_kontakt", "klient_deinost"];

/**
 * Друг картон или „Откачи“: данните на стария клиент се махат всичките, и вписаните на ръка. Иначе договорът
 * излиза с името на новата фирма и с ЕИК, адрес и имейл на старата. При първо закачане нищо не се маха.
 * Връща само променените полета.
 */
export function smeniKarton(star: DanniKarton | null, nov: DanniKarton | null, d: Danni): Danni {
  const chisti: Danni = {};
  if (star) {
    for (const k of SAMOLICHNOST) if (!prazna(d[k])) chisti[k] = "";
    if (d.vies_proveren) chisti.vies_proveren = false;
    if (!prazna(d.klient_dlazhnost)) chisti.klient_dlazhnost = "управител";
  }
  return { ...chisti, ...(nov ? otKarton(nov, { ...d, ...chisti }) : {}) };
}
