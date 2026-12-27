/* Какво става с разговора след едно съобщение или бутон. Чиста функция, без React, без мрежа и без
   часовник: прозорецът (useChat.ts) само изпълнява решеното.

   Обвивката връща два отговора. `pokazano` е за балона и бутоните. Всичко за отказа („спрете“, номерът
   след него, помни ли се още) гледа САМО `yadro`: слоен ключ като „utochni“ би изтрил отказа. */

import { chat, type Buton, type Deistvie, type Rezultat, type Sastoyanie, type Vhod } from "@/lib/chatbot/gotovi";
import { eOtkazSledOtkaz, KLUCH_OTKAZ, oshteVazhi } from "@/lib/chatbot/gotovi/sled-otkaz";
import type { ZaFormata } from "@/lib/chatbot/gotovi/tipove";
import { umen, type Sreda } from "@/lib/chatbot/gotovi/umen";
import { otVodachKluch } from "@/lib/chatbot/gotovi/umen/kluchove";
import { zaYadroto } from "@/lib/chatbot/gotovi/umen/sastoyanie";
import { TEMI } from "@/lib/chatbot/gotovi/umen/temi";
import { ZNANIYA } from "@/lib/chatbot/gotovi/umen/znaniya";
import { DEMO_BRANSHOVE, PRIZIV } from "@/lib/site/priziv";
import { NAI_MNOGO_SAOBSHTENIYA, type FormaDanni, type Razgovor, type Saobshtenie } from "./chat-pamet";
import type { DopZaLiid, ZaDnevnika } from "./chat-prati";

export function dobavi(stari: Saobshtenie[], ...novi: Omit<Saobshtenie, "id">[]): Saobshtenie[] {
  let id = stari.at(-1)?.id ?? 0;
  return [...stari, ...novi.map((n) => ({ ...n, id: ++id }))].slice(-NAI_MNOGO_SAOBSHTENIYA);
}

/** Действието на самия отговор винаги има видим главен бутон: без клик никого не пренасочваме. */
export function butoniZa(r: Pick<Rezultat, "butoni" | "deistvie">): Buton[] {
  const d = r.deistvie;
  if (!d || d.vid === "forma") return r.butoni;
  const same = (b: Buton) =>
    b.deistvie?.vid === d.vid && (d.vid !== "vrazka" || (b.deistvie as { adres?: string }).adres === d.adres);
  const glaven: Buton = {
    ...(r.butoni.find(same) ?? { tekst: d.vid === "zapisvane" ? PRIZIV.butonKas : "Отвори", deistvie: d }),
    glaven: true,
  };
  const drugi = r.butoni.filter((b) => !same(b)).map((b) => ({ ...b, glaven: false }));
  return [glaven, ...drugi].slice(0, 4);
}

/** Новият номер или имейл от чата влиза във формата, а вече хванатото остава. */
export const slei = (stara: FormaDanni | null, nova: FormaDanni): FormaDanni => ({
  telefon: nova.telefon ?? stara?.telefon,
  imeil: nova.imeil ?? stara?.imeil,
});

export interface Kazano {
  sledvasht: Razgovor;
  /** За дневника: състоянието е ПРЕДИ съобщението. Липсва при междинен бутон на водача. */
  zapis?: ZaDnevnika;
  /** Ключът на показания отговор, за аналитиката. */
  namerenie: string;
  /** Стъпката на водача, ако отговорът е негов въпрос. */
  vodach?: string;
  /** С него прозорецът попълва и показва формата, а при „spri“ я изпразва. */
  deistvie?: Deistvie;
  spri: boolean;
  /** Гол номер след „спрете“: казва кого да спрем и не е нов лийд. */
  nomerSledOtkaz: boolean;
}

/** `tekst` е изчистен и не е празен. `kam` има само при бутон с ключ. */
export function reshiKazanoto(r: Razgovor, tekst: string, kam?: string, sreda: Omit<Sreda, "tiho"> = {}): Kazano {
  const tiho = r.otkazal === true;
  const vhod: Vhod = kam ? { kam } : { tekst };
  const { yadro, pokazano } = umen.reshi(vhod, r.sastoyanie, { ...sreda, tiho });
  const nomerSledOtkaz = tiho && !kam && !yadro.spri && eOtkazSledOtkaz(tekst, yadro);
  // Стои отговорът на отказа: екипът получава отказ, а не заявка за обаждане.
  const otg = nomerSledOtkaz ? chat.otgovori({ kam: KLUCH_OTKAZ }, zaYadroto(r.sastoyanie)) : pokazano;
  const zaOtkaza = nomerSledOtkaz ? otg : yadro;

  const spri = zaOtkaza.spri === true;
  const d = otg.deistvie;
  // „не ме интересува“ прибира и формата, и казаното за нея
  const zaFormata = spri || zaOtkaza.bezForma ? undefined : otg.zaFormata ? { ...r.zaFormata, ...otg.zaFormata } : r.zaFormata;
  const vodach = otg.sastoyanie.vodach !== undefined && otg.sastoyanie.vodach === otg.namerenie ? otg.namerenie : undefined;
  return {
    sledvasht: {
      saobshteniya: dobavi(r.saobshteniya, { ot: "chovek", tekst }, { ot: "bot", tekst: otg.tekst }),
      butoni: butoniZa(otg),
      sastoyanie: otg.sastoyanie,
      // Отворената форма остава и при следващ въпрос: написаното в нея не се губи. Прибира я само отказ.
      forma: d?.vid === "forma" ? slei(r.forma, d) : zaOtkaza.bezForma ? null : r.forma,
      ...((tiho || spri) && oshteVazhi(tekst, zaOtkaza) ? { otkazal: true as const } : {}),
      ...(zaFormata ? { zaFormata } : {}),
    },
    // Изборите по средата на водача не напускат браузъра: крайният ключ носи и трите.
    ...(kam && vodach ? {} : { zapis: { message: tekst, kam, sastoyanie: r.sastoyanie, ...(tiho ? { tiho: true as const } : {}) } }),
    namerenie: otg.namerenie,
    ...(vodach ? { vodach } : {}),
    ...(d ? { deistvie: d } : {}),
    spri,
    nomerSledOtkaz,
  };
}

/** Човекът маха удобното време или канала от формата. Празното поле липсва изцяло. */
export function bezZaFormata(r: Razgovor, pole: keyof ZaFormata): Razgovor {
  const { zaFormata, ...drugoto } = r;
  const ostava = { ...zaFormata };
  delete ostava[pole];
  return Object.keys(ostava).length > 0 ? { ...drugoto, zaFormata: ostava } : drugoto;
}

/** Избраното във водача с надписите на бутоните му: „Бавя офертите, Десетки на ден“. */
function izborVavVodacha(s: Sastoyanie): Pick<DopZaLiid, "bransh" | "vodach"> {
  // след края състоянието няма `vodach`, а ключът с трите избора е последният отговор
  const i = otVodachKluch(s.vodach ?? s.posledno ?? "");
  if (!i) return {};
  const { v1, v2, v3 } = ZNANIYA.vodach;
  const bransh = i.bransh ? (TEMI[i.bransh]?.ime ?? v1.butoni.find((b) => b.bransh === i.bransh)?.tekst) : undefined;
  const izbor = [v2.butoni.find((b) => b.bolka === i.bolka)?.tekst, v3.butoni.find((b) => b.obem === i.obem)?.tekst].filter(Boolean).join(", ");
  return { ...(bransh ? { bransh } : {}), ...(izbor ? { vodach: izbor } : {}) };
}

/** Какво още да види човекът, който ще звънне: с думи, а не с ключове. */
export function dopZaLiid({ sastoyanie: s, zaFormata }: Razgovor): DopZaLiid {
  const tema = s.tema ? TEMI[s.tema] : undefined;
  const bransh = tema?.vid === "bransh" ? tema.ime : s.bransh ? DEMO_BRANSHOVE[s.bransh] : undefined;
  return {
    ...(zaFormata?.koga ? { koga: zaFormata.koga } : {}),
    ...(zaFormata?.kanal ? { kanal: zaFormata.kanal } : {}),
    ...(bransh ? { bransh } : {}),
    ...(tema && tema.vid !== "bransh" ? { tema: tema.ime } : {}),
    ...izborVavVodacha(s),
  };
}
