/** Живата сметка и проверките на формата (24.12.2026). Същите правила, с които сървърът прави договора. */
import { proveriGranici, samoSobstvenik } from "@/lib/dogovori/granici-rules";
import { type DdsRezhim } from "@/lib/dogovori/pari-rules";
import { ddsRezhim, podgotvi } from "@/lib/dogovori/podgotovka-rules";
import { pochisti } from "@/lib/dogovori/schema";
import { prazna, vyarno } from "@/lib/dogovori/sglobi-rules";
import type { Danni, DogovorDanni, Obrazec, Pole } from "@/lib/dogovori/tipove";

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
export function granicaZaEkrana(o: Obrazec, d: Danni, eSobstvenik: boolean): string | null {
  if (eSobstvenik) return null;
  const chaka = vidimi(o, d).some((p) => p.tip === "pari" && p.zadalzhitelno === true && prazna(d[p.klyuch]));
  const nyamaUsluga = o.vid === "mesechni" && !["usluga_poddrazhka", "usluga_agent", "usluga_marketing"].some((k) => d[k] === true);
  return samoSobstvenik(d) ?? (chaka || nyamaUsluga ? null : proveriGranici(o.vid, d, false));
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
    granica: granicaZaEkrana(o, chernova.danni.poleta, eSobstvenik),
  };
}

/** Данните от картона към полетата; вече попълненото от човека не се пипа. */
export function otKarton(k: { ime: string; firma: string; imeil: string; telefon: string }, d: Danni): Danni {
  const fl = d.klient_vid === "fizichesko_lice";
  const nov: Danni = { klient_ime: fl ? k.ime : k.firma || k.ime, klient_predstavlyavasht: fl ? "" : k.ime, klient_imeil: k.imeil, klient_telefon: k.telefon };
  return Object.fromEntries(Object.entries(nov).filter(([kl, v]) => v && prazna(d[kl])));
}
