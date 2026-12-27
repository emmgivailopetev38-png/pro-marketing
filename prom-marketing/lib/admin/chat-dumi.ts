/* Чатът на сайта с думи: пътят на отговора, причината на закона и имената на ключовете.
   Чист модул, ползва се и на сървъра, и в браузъра. */

import { chat, KLUCH_KONTAKT, KLUCH_NERAZBRAN } from "@/lib/chatbot/gotovi";
import type { Aspekt, Pat } from "@/lib/chatbot/gotovi/tipove";
import {
  K_BOLKA,
  K_DRUGO,
  K_POPRAVKA,
  K_POVTOR,
  K_TARSENE,
  K_UTOCHNI,
  K_VODACH,
  K_ZAKACHKA,
  otAspektKluch,
  otBolkaKluch,
  otDveKluch,
  otVodachKluch,
} from "@/lib/chatbot/gotovi/umen/kluchove";
import { TEMI } from "@/lib/chatbot/gotovi/umen/temi";
import type { Zakon } from "@/lib/chatbot/gotovi/umen/zakon";
import { ZNANIYA } from "@/lib/chatbot/gotovi/umen/znaniya";

export const PAT_S_DUMI: Record<Pat, string> = {
  buton: "натиснат бутон",
  zakon: "отказ или контакт",
  tiho: "след отказ",
  saglasie: "избор или съгласие",
  vodach: "водачът „Кое е за мен?“",
  popravka: "поправка от човека",
  dve: "два въпроса наведнъж",
  bolka: "проблем на бранша",
  aspekt: "уточнен въпрос по темата",
  povtor: "повторен въпрос",
  utochni: "попита кое от няколко",
  plah: "несигурен отговор",
  naucheno: "научен отговор",
  zakachka: "шега или закачка",
  blizki: "позна по близка дума",
  tarsene: "търсене в страниците",
  nerazbran: "без готов отговор",
  yadro: "готов отговор",
};

export const ZAKON_S_DUMI: Record<NonNullable<Zakon>, string> = {
  kontakt: "има телефон или имейл",
  predKontakt: "има контакт, но темата е по-важна от формата",
  spri: "човекът иска да спрем да го търсим",
  bezForma: "човекът отказва",
  namek: "прилича на отказ",
  tezhest3: "човекът иска действие (час, демо, оферта, обаждане)",
  "otkaz-v-reda": "сред кандидатите има сигурен отказ",
  tiho: "човекът вече е отказал в този разговор",
};

const ASPEKT_S_DUMI: Record<Aspekt, string> = {
  cena: "цена",
  srok: "срок",
  kak: "как става",
  integracii: "връзки с други системи",
  primer: "пример",
  "za-kogo": "за кого е",
  nuzhno: "какво е нужно",
  poddrazhka: "поддръжка",
  demo: "демо",
};

const OSOBENI: Record<string, string> = {
  [KLUCH_NERAZBRAN]: "Не разбра",
  [KLUCH_KONTAKT]: "Оставен контакт",
  [K_UTOCHNI]: "Уточняващ въпрос",
  [K_POVTOR]: "Повторен въпрос",
  [K_POPRAVKA]: "Поправка",
  [K_DRUGO]: "Друго имах предвид",
  [K_TARSENE]: "Търсене в страниците",
  [K_ZAKACHKA]: "Закачка",
  [K_VODACH]: "Водачът „Кое е за мен?“",
  [K_BOLKA]: "Проблем на бранша",
};

const vzemi = (o: Record<string, string>, k: string): string | undefined =>
  Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined;

/** Ключът с думи: „glasov-agent:cena“ → „Гласов AI агент: цена“. Непознат ключ се връща както е. */
export function imeNaKluch(kluch: string): string {
  const prosto = vzemi(OSOBENI, kluch) ?? chat.poKluch.get(kluch)?.n.etiket;
  if (prosto) return prosto;
  const dve = otDveKluch(kluch);
  if (dve) return dve.map(imeNaKluch).join(" + ");
  const bolka = otBolkaKluch(kluch);
  if (bolka) return `${imeNaTema(bolka.bransh)}: ${imeNaTema(bolka.usluga)}`;
  const vodach = otVodachKluch(kluch);
  if (vodach) {
    const { v1, v2, v3 } = ZNANIYA.vodach;
    const izbor = [
      v1.butoni.find((b) => b.bransh === vodach.bransh)?.tekst ?? vodach.bransh,
      v2.butoni.find((b) => b.bolka === vodach.bolka)?.tekst,
      v3.butoni.find((b) => b.obem === vodach.obem)?.tekst,
    ].filter(Boolean);
    return `Водачът: ${izbor.join(", ")}`;
  }
  const aspekt = otAspektKluch(kluch);
  if (aspekt) return `${imeNaTema(aspekt.tema)}: ${ASPEKT_S_DUMI[aspekt.aspekt]}`;
  return kluch;
}

const imeNaTema = (k: string): string =>
  (Object.prototype.hasOwnProperty.call(TEMI, k) ? TEMI[k].ime : undefined) ?? chat.poKluch.get(k)?.n.etiket ?? k;

/** „2,5“ */
export const tochkiSDumi = (t: number): string => t.toLocaleString("bg-BG", { maximumFractionDigits: 2 });

/** Пътят от metadata.pat. null при стар ред или непозната стойност. */
export const patOt = (v: unknown): Pat | null =>
  typeof v === "string" && Object.prototype.hasOwnProperty.call(PAT_S_DUMI, v) ? (v as Pat) : null;

/** metadata.kand: ["ceni:2.5", …] или [{ kluch, tochki }]. Каквото не се чете, отпада. */
export function kandOt(v: unknown): { kluch: string; tochki: number }[] {
  if (!Array.isArray(v)) return [];
  return v.flatMap((x: unknown) => {
    if (typeof x === "string") {
      const i = x.lastIndexOf(":");
      const tochki = Number(x.slice(i + 1));
      return i > 0 && x.length > i + 1 && Number.isFinite(tochki) ? [{ kluch: x.slice(0, i), tochki }] : [];
    }
    if (typeof x !== "object" || x === null) return [];
    const { kluch, tochki } = x as { kluch?: unknown; tochki?: unknown };
    return typeof kluch === "string" && typeof tochki === "number" ? [{ kluch, tochki }] : [];
  });
}

/** „Цени 2,5 · Срокове 1,5“, празно без кандидати. */
export const kandSDumi = (v: unknown): string =>
  kandOt(v).map((k) => `${imeNaKluch(k.kluch)} ${tochkiSDumi(k.tochki)}`).join(" · ");
