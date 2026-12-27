// @vitest-environment node
/* Решенията на Ивайло от 27.12.2026 за съобщенията и търсенето на клиенти: въпросът, както го пише партньор,
   отваря темата, отговорът казва решението и не отлага към Ивайло, освен където самото решение праща при него. */
import { describe, expect, it } from "vitest";
import { pomoshtnik as p } from "./index";
import { GOST, NACHALO, type Kontekst, type Rezultat } from "./tipove";

const VLYAZAL: Kontekst = { vlyazal: true, ime: "Мария", imeCyalo: "Мария Примерова", grad: "Пловдив", linkPrezentacia: "https://promarketing.pw/r/primer", linkNachalo: "https://promarketing.pw/r/primer2", chisla: null };
const vsichko = (r: Rezultat): string => r.blokove.map((b) => (b.vid === "spisak" ? b.redove.join("\n") : "tekst" in b ? b.tekst : "")).join("\n");

interface Reshenie {
  n: number;
  tema: string;
  vaprosi: string[];
  kazva: string[];
  /** Самото решение праща при Ивайло: бутонът към него остава. */
  priIvailo?: true;
}

const RESHENIYA: Reshenie[] = [
  { n: 15, tema: "kontakti-na-firmi", vaprosi: ["Ще ми дадете ли контакти на фирми или клиенти?", "давате ли списък с фирми"], kazva: ["списък с контакти не даваме", "Google Maps", "какво го боли най-често"] },
  { n: 15, tema: "nameri-kontakt", vaprosi: ["как да намеря телефон на фирма"], kazva: ["Google Maps", "Списък с контакти не даваме"] },
  { n: 17, tema: "tekst-za-mrezhite", vaprosi: ["мога ли да пусна обява в олх"], kazva: ["от твое име като партньор", "след като Ивайло ги види", "Не обещавай резултат"], priIvailo: true },
  { n: 27, tema: "snimka-kam-posta", vaprosi: ["мога ли да си направя картинка", "каква снимка да сложа към поста"], kazva: ["лого или снимка на Ивайло го питай първо във Viber"], priIvailo: true },
  { n: 29, tema: "promyana-tekst", vaprosi: ["Мога ли да променям готовите текстове?", "може ли да го напиша с мои думи"], kazva: ["добре да звучат като теб", "линка си, цената и това, че си партньор", "Не добавяй обещания за резултат"] },
  { n: 31, tema: "skript-obazhdane", vaprosi: ["Имате ли скрипт за обаждане?", "какво да кажа по телефона"], kazva: ["Здравейте, казвам се", "Какво става, ако някой Ви звънне, докато сте заети?", "го питай може ли да му звъннем"] },
  { n: 32, tema: "kolko-na-den", vaprosi: ["Колко съобщения на ден мога да пращам, за да не ме блокират?", "колко съобщения на ден"], kazva: ["мрежите не го казват", "Пиши малко, лично", "спри за няколко дни"] },
  { n: 32, tema: "blokiran-v-mrezha", vaprosi: ["вайбър ме блокира", "получих предупреждение от фейсбук"], kazva: ["за няколко дни", "мрежите не го казват"] },
  { n: 36, tema: "vapros-ili-link", vaprosi: ["Да почна ли с въпрос или направо да пратя линка?", "на непознат да пратя ли линка веднага"], kazva: ["На непознат първо задай един въпрос за работата му", "след като отговори", "На познат или след разговор пращай линка веднага"] },
  { n: 51, tema: "videa-v-reklama", vaprosi: ["Мога ли да ползвам видеата от клиенти в реклама или да ги режа?", "мога ли да режа видеата"], kazva: ["Не ги режи, не махай надписите и не ги слагай в платена реклама", "питай първо Ивайло"], priIvailo: true },
  { n: 71, tema: "klient-referencia", vaprosi: ["Може ли клиентът да се чуе с ваш клиент?", "иска да говори с ваш клиент"], kazva: ["клиентите говорят сами", "урежда след офертата", "само ако нашият клиент е съгласен", "Имена и телефони ти не давай"] },
  { n: 79, tema: "tekst-za-mrezhite", vaprosi: ["Мога ли да пусна обява в OLX, мое видео в TikTok или снимка на отзив в група?", "мога ли да пусна мое видео в тикток"], kazva: ["след като Ивайло ги види", "изглеждат като наши", "Снимките с отзиви остават за личен чат", "линк към видео от клиент"], priIvailo: true },
  { n: 79, tema: "snimki-otzivi", vaprosi: ["мога ли да пусна снимка на отзив в група"], kazva: ["Снимките остават за личен чат", "видео от клиент"] },
  { n: 86, tema: "koga-da-pisha", vaprosi: ["В кой ден и час е най-добре да пиша на фирмите?", "кога да пиша на ресторант", "кога да пиша на счетоводител", "да пиша ли на празник"], kazva: ["в делник сутрин", "На ресторант не пиши по обяд", "около 14-о и 25-о число", "изчакай първия работен ден"] },
];

const REDOVE = RESHENIYA.flatMap((r) => r.vaprosi.flatMap((v) => ([["влязъл", VLYAZAL], ["гост", GOST]] as const).map(([koy, k]) => [r.n, v, koy, k, r] as const)));

describe("решенията от 27.12.2026 за съобщенията и търсенето", () => {
  it.each(REDOVE)("%i: „%s“ (%s)", (_n, v, _koy, k, r) => {
    const x = p.otgovori({ tekst: v }, NACHALO, k);
    expect(x.tema).toBe(r.tema);
    for (const f of r.kazva) expect(vsichko(x)).toContain(f);
    expect(vsichko(x)).not.toMatch(/решава Ивайло|в условията не пише|в условията няма/);
    expect(x.butoni.some((b) => b.deistvie?.vid === "ivailo")).toBe(!!r.priIvailo);
  });

  it("36: „какво да му пиша“ за бранш казва на непознат първо въпрос, после линк", () => {
    const x = p.temaPoKluch("saobshtenia")!.otgovor(VLYAZAL, { ...NACHALO, posledno: "bransh-hoteli", bransh: "hoteli" }, "какво да му пиша");
    expect(vsichko({ ...x } as Rezultat)).toContain("първо задаваш един въпрос за работата му");
  });

  it("31: името влиза в скрипта, а гостът вижда къде да го сложи", () => {
    const skript = (k: Kontekst) => p.otgovori({ kam: "skript-obazhdane" }, NACHALO, k).blokove.find((b) => b.vid === "gotov");
    expect(skript(VLYAZAL)).toMatchObject({ tekst: expect.stringContaining("казвам се Мария Примерова"), gotovZaPrashtane: true });
    expect(skript(GOST)).toMatchObject({ tekst: expect.stringContaining("(твоето име)"), gotovZaPrashtane: false });
  });
});
