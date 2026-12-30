/* Малките строители на отговорите: с тях се пишат темите в temi/*.ts.
   Готовите текстове идват направо от lib/afiliat/tekstove.ts (един източник: същото, което
   стои в „Материали“), тук само им се слага линкът на човека. */

import { IMEIL, IMEIL_SLED_DA, imeilSledDa, imeilTekst, linkZa, sLink, type Gotov } from "@/lib/afiliat/tekstove";
import { BEZ_LINK, type Blok, type Buton, type Kontekst, type Otgovor } from "./tipove";

export const t = (tekst: string): Blok => ({ vid: "tekst", tekst });

/** Точки. За стъпки: `stapki`. */
export const tochki = (redove: readonly string[]): Blok => ({ vid: "spisak", redove: [...redove] });
export const stapki = (redove: readonly string[]): Blok => ({ vid: "spisak", redove: [...redove], nomeriran: true });

/** Линкът, който влиза в готовите текстове: този с презентацията, иначе този към началната. */
export const moyatLink = (k: Kontekst): string | null => k.linkPrezentacia ?? k.linkNachalo;

/** Готово съобщение или пост от „Материали“, с линка на човека. */
export function gotov(g: Gotov, k: Kontekst, kanal: "chat" | "post" = "chat"): Blok {
  const link = linkZa(g, { prezentacia: moyatLink(k), sreshta: k.linkSreshta });
  return { vid: "gotov", ime: g.ime, tekst: sLink(g.tekst, link ?? BEZ_LINK), kanal, gotovZaPrashtane: !!link || !g.tekst.includes("{LINK}") };
}

/** Готовият имейл до фирма: първото писмо е само въпрос, без линк. Името от профила е за подпис. */
export function gotovImeil(k: Kontekst): Blok {
  const link = moyatLink(k);
  return {
    vid: "gotov",
    ime: "Имейл до фирма",
    tema: IMEIL.tema,
    tekst: imeilTekst(link ?? BEZ_LINK, k.imeCyalo ?? "(твоето име)"),
    kanal: "imeil",
    gotovZaPrashtane: (!!link || !IMEIL.tekst.includes("{LINK}")) && !!k.imeCyalo,
  };
}

/** Второто писмо, след „да“: с личния линк към презентацията. */
export function gotovImeilSledDa(k: Kontekst): Blok {
  const link = moyatLink(k);
  return {
    vid: "gotov",
    ime: "Второ писмо, след „да“",
    tema: IMEIL_SLED_DA.tema,
    tekst: imeilSledDa(link ?? BEZ_LINK, k.imeCyalo ?? "(твоето име)"),
    kanal: "imeil",
    gotovZaPrashtane: !!link && !!k.imeCyalo,
  };
}

/** Личен линк за копиране; за гост връща null (няма какво да се копира). */
export const linkBlok = (etiket: string, url: string | null): Blok | null => (url ? { vid: "link", etiket, url } : null);

/** Бутон към друга тема. */
export const kam = (tekst: string, kluch: string, glaven = false): Buton => (glaven ? { tekst, kam: kluch, glaven: true } : { tekst, kam: kluch });

/** Бутон към страница от профила или от сайта. */
export const stranica = (tekst: string, adres: string, glaven = false): Buton =>
  glaven ? { tekst, deistvie: { vid: "stranica", adres }, glaven: true } : { tekst, deistvie: { vid: "stranica", adres } };

/** „Питай Ивайло“: за влезлите праща въпроса, за гостите отваря Viber. */
export const IVAILO: Buton = { tekst: "Питай Ивайло", deistvie: { vid: "ivailo" } };

/** Главният бутон за човек без профил. */
export const NAPRAVI_PROFIL: Buton = { tekst: "Направи си профил", deistvie: { vid: "stranica", adres: "/afiliat/registracia" }, glaven: true };

/** Сглобява отговор; празните блокове (null) отпадат, бутоните се режат до 6. */
export function o(blokove: (Blok | string | null | false | undefined)[] | string, butoni: (Buton | null | false | undefined)[] = []): Otgovor {
  const spisak = typeof blokove === "string" ? [blokove] : blokove;
  return {
    blokove: spisak.filter((b): b is Blok | string => !!b).map((b) => (typeof b === "string" ? t(b) : b)),
    butoni: butoni.filter((b): b is Buton => !!b).slice(0, 6),
  };
}

/** За отговори, които са различни за влязъл и за гост. */
export const spored = <T,>(k: Kontekst, vlyazal: T, gost: T): T => (k.vlyazal ? vlyazal : gost);
