/* ---------------------------------------------------------------------------
   Законите за текста на чата като функции: същите като в baza.test.ts, но за всеки нов файл.
   Празен списък = текстът минава.

   Само за тестове (и за админа във фаза 2). НЕ се внася от umen.ts и данните му: изразите
   гледат назад, а по-старият Safari не ги чете и чатът не би се заредил.
--------------------------------------------------------------------------- */

import type { Buton } from "../tipove";
import { K_DRUGO, K_KOE_E_ZA_MEN, otAspektKluch, otBolkaKluch, otVodachKluch } from "./kluchove";

export const NAI_DALAG_OTGOVOR = 340;
export const NAI_MNOGO_IZRECHENIYA = 4;
export const NAI_DALAG_ETIKET = 28;

/* Преписът: ред по ред от baza.test.ts, zakoni.test.ts пази да са еднакви. */
const L = "(?<![\\p{L}\\p{N}])";
const R = "(?![\\p{L}\\p{N}])";
const r = (s: string, f = "iu") => new RegExp(s, f);
export const ZAKONI: Record<string, RegExp> = {
  dalgoTire: r("[—–]", "u"),
  emoji: r("\\p{Extended_Pictographic}", "u"),
  neXaY: r(`${L}не\\s+(е\\s+|са\\s+|съм\\s+)?[^.!?\\n]{1,60},\\s*(а|но)\\s+`),
  neSamo: r(`${L}не\\s+само${R}`),
  neTochkaNe: r("(^|[.!?]\\s+)Не\\s+[^.!?\\n]{1,30}[.!]\\s+Не\\s+", "u"),
  bezBezBez: r(`${L}без\\s+[^,.!?\\n]{1,30},\\s*без\\s+`),
  predstaviSi: r(`${L}представ(и|ете)\\s+си${R}`),
  prehodi: r(`${L}(нека\\s+(се|ти|ви|разгледаме|бъдем)|работата\\s+е\\s+там|в\\s+крайна\\s+сметка|в\\s+днешния|независимо\\s+дали|освен\\s+това|нещо\\s+повече|с\\s+други\\s+думи|важно\\s+е\\s+да|като\\s+се\\s+има\\s+предвид|както\\s+казах|истината\\s+е|и\\s+още\\s+нещо)`),
  shum: r(`${L}(отключ\\p{L}*|революцион\\p{L}*|иновативн\\p{L}*|безпроблемн\\p{L}*|следващо(то)?\\s+ниво|холистич\\p{L}*|трансформир\\p{L}*|оптимизир\\p{L}*|скалира\\p{L}*|уникалн\\p{L}*|пътешествие|всеобхват\\p{L}*|ключов\\p{L}*|служи\\s+като|представлява)`),
  broshura: r(`${L}(качествен\\p{L}*|професионал(ен|на|но|ни)|индивидуален\\s+подход|широка\\s+гама)${R}`),
  prevod: r(`${L}(в\\s+рамките\\s+на|с\\s+цел\\s+да|по\\s+отношение\\s+на|осъществяван\\p{L}*|предоставяне)`),
  nePlashtash: r(`${L}(не\\s+плащаш|не\\s+плащате|не\\s+дължиш|сигурен\\s+резултат|без\\s+пари|пасивен\\s+доход|втори\\s+доход)`),
  sIvaylo: r(`${L}с\\s+Ивайло(?!\\s+Петев)`),
  sreshtaSIvaylo: r(`${L}(среща|разговор|консултация)\\p{L}*\\s+с\\s+Ивайло`),
  titli: r(`(№\\s*1|${L}(номер\\s+едно|най[- ]добр\\p{L}*|водещ(ата|ият)?\\s+агенция|експерт\\s*№)${R})`),
  petevAi: r("Petev\\.ai", "u"),
  daSeChuem: r(`(да\\s+се\\s+чуем|днес\\s+или\\s+утре|кога\\s+(ти|ви)\\s+е\\s+удобно|не\\s+се\\s+колебай|с\\s+удоволствие|страхотен\\s+въпрос)`),
  samoprinizyavane: r(`${L}(гоня|преследвам|досаждам|натискам|извиняв\\p{L}*|да\\s+не\\s+(ти|ви)\\s+губя\\s+времето|надявам\\s+се\\s+да\\s+не)`),
  pouchitelno: r(`${L}(губиш|губите|грешно|не\\s+сте|трябваше\\s+да)${R}`),
  aiAsistent: r(`${L}аз\\s+съм\\s+(AI|ИИ)|${L}(AI|ИИ)\\s+асистент(ът|а)?\\s+на\\s+ProMarketing`),
  vie: r(`${L}(Вие|Ви|Вас|Вашият?|Вашата|Вашите|моля)${R}`, "u"),
};
const BROI_DNI = r(`(\\d+|${L}(един|два|две|три|седем|четиринадесет|тридесет))\\s*[- ]?(дни|дневн\\p{L}*|ден|седмиц\\p{L}*|месец\\p{L}*)${R}`);
const CENA_CHISLO = r(`(€|${L}(евро|EUR|лв\\.?|лева)${R})`);
const GARANCIA = /гаран/giu;
const LINK = /https?:|www\.|promarketing\.pw/i;

/** Срок с число има само в общия отговор за срок и в клетките „<тема>:srok“ (и когато те са част от „a+b“). */
const E_SROK = /(?:^|[:+])srok(?:$|\+)/;
/** Дните на тестовия период и срокът за демото не се обещават никъде. */
const BEZ_SROK = /(?:^|\+)(?:testov-period|demo):/;

function narusheniya(tekst: string, kluch: string): string[] {
  const g: string[] = [];
  for (const [ime, shablon] of Object.entries(ZAKONI)) {
    const m = shablon.exec(tekst);
    if (m) g.push(`${ime}: „${m[0].trim()}“`);
  }
  const garancii = tekst.match(GARANCIA)?.length ?? 0;
  // в своя отговор стои веднъж, и то в отрицание
  if (garancii > (kluch === "garancia" ? 1 : 0)) g.push("garancia: думата е само в отговора за гаранция");
  const dni = BROI_DNI.exec(tekst);
  if (dni && (!E_SROK.test(kluch) || BEZ_SROK.test(kluch))) g.push(`broiDni: „${dni[0].trim()}“`);
  const cena = CENA_CHISLO.exec(tekst);
  if (cena) g.push(`cena: „${cena[0].trim()}“`);
  if (LINK.test(tekst)) g.push("link: линковете са бутони");
  if (!tekst.trim()) g.push("prazen");
  return g;
}

/** Текст на отговор. `kluch` е ключът му: „srok“ и „<тема>:srok“ може да носят срок, „garancia“ думата гаранция. */
export function proveriTekst(tekst: string, o: { kluch?: string } = {}): string[] {
  const g = narusheniya(tekst, o.kluch ?? "");
  if (tekst.length > NAI_DALAG_OTGOVOR) g.push(`dalzhina: ${tekst.length} знака`);
  const izrecheniya = tekst.split(/[.!?]+(?:\s|$)/).filter(Boolean).length;
  if (izrecheniya > NAI_MNOGO_IZRECHENIYA) g.push(`izrecheniya: ${izrecheniya}`);
  return g;
}

/** Етикет или надпис на бутон. `kluch` е намерението, към което води: „Давате ли гаранция?“ стои само на бутон към „garancia“. */
export function proveriEtiket(tekst: string, o: { kluch?: string } = {}): string[] {
  // срок с число няма в никой надпис, и към „srok“
  const g = narusheniya(tekst, o.kluch === "garancia" ? "garancia" : "");
  if (tekst.length > NAI_DALAG_ETIKET) g.push(`dalzhina: ${tekst.length} знака`);
  return g;
}

/* ── Адресите ────────────────────────────────────────────────────────────── */

/** Котвите на началната (компонентите в components/landing/v2). */
export const KOTVI = new Set([
  "top", "video-otzivi", "demo-firma", "patyat", "otzivi", "uspehi", "klienti", "3d-demota", "services", "kameri", "uslugi-spisak", "video", "ekspert", "roi",
  "faq", "kontakti", "sledvai",
]);
/** Страници, към които чатът не води. */
export const ZABRANENI = [
  "/admin", "/api", "/ekip", "/t/", "/partnyor", "/oferta", "/puls", "/klient", "/v2", "/pregled", "/razgovorat", "/prezentacia", "/chas", "/kampania", "/pitch", "/model", "/strategii",
  "/trading", "/ai-trading", "/sreshta", "/konsultacia", "/na-zhivo", "/programa", "/pari-s-ai", "/biznes", "/materiali", "/velko", "/afiliat", "/webinar",
  // курсът чака „пускай“ от Ивайло (app/bezplaten-kurs/layout.tsx)
  "/bezplaten-kurs",
];
export const DEMO_PUBLICHNI = ["/demo", "/demo/hotel", "/demo/shop", "/demo/schetovodstvo", "/demo/transport", "/demo/proizvodstvo"];

/** Може ли бутон да води натам. Дали страницата съществува, проверява тестът на пакета (чете app/). */
export function proveriAdres(adres: string): string[] {
  if (/^(tel:\+|viber:\/\/|mailto:)/.test(adres)) return [];
  if (!/^\/(?!\/)/.test(adres)) return [`adres: ${adres} не е наша страница`];
  const [sasZayavka, kotva] = adres.split("#");
  const put = sasZayavka.split("?")[0];
  const g: string[] = [];
  if (ZABRANENI.some((z) => put === z.replace(/\/$/, "") || put.startsWith(z.endsWith("/") ? z : `${z}/`))) g.push(`adres: ${adres} е забранен`);
  if (kotva !== undefined && (put !== "/" || !KOTVI.has(kotva))) g.push(`adres: няма котва ${adres}`);
  if ((put === "/demo" || put.startsWith("/demo/")) && !DEMO_PUBLICHNI.includes(put)) g.push(`adres: ${adres} не е публично демо`);
  return g;
}

/** Ключ на ядрото, служебен ключ или слоен ключ, чиято тема съществува. */
function imaKluch(k: string, kluchove: ReadonlySet<string>): boolean {
  if (kluchove.has(k) || k === K_DRUGO || k === K_KOE_E_ZA_MEN || otVodachKluch(k)) return true;
  const aspekt = otAspektKluch(k);
  if (aspekt) return kluchove.has(aspekt.tema);
  const bolka = otBolkaKluch(k);
  return bolka !== null && kluchove.has(bolka.usluga);
}

/** Бутонът има надпис и точно едно: ключ, който съществува, или действие. */
export function proveriButon(b: Buton, kluchove: ReadonlySet<string>): string[] {
  const g = proveriEtiket(b.tekst, { kluch: b.kam });
  if (Boolean(b.kam) === Boolean(b.deistvie)) g.push("buton: иска точно едно от kam и deistvie");
  if (b.kam && !imaKluch(b.kam, kluchove)) g.push(`buton: няма ключ ${b.kam}`);
  if (b.deistvie?.vid === "vrazka") g.push(...proveriAdres(b.deistvie.adres));
  return g;
}
