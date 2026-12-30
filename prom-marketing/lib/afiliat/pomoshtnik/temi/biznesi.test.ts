// @vitest-environment node
import { describe, expect, it } from "vitest";
import { PATYAT_BIZNESI, SAOBSHTENIA_KAMERI } from "@/lib/afiliat/biznesi";
import { GOST, NACHALO, pomoshtnik, type Kontekst } from "../index";

/* Ивайло, 30.12.2026: „кои бизнеси са най-подходящи за AI автоматизации, също и за камери…
   Им направи готови съобщения.“ Тук: въпросите стигат до двете теми и не крадат съседните. */

const VLYAZAL: Kontekst = { ...GOST, vlyazal: true, ime: "Мария", imeCyalo: "Мария Примерова", linkPrezentacia: "https://promarketing.pw/r/primer", linkSreshta: "https://promarketing.pw/r/chas" };
const pitai = (tekst: string, k = VLYAZAL, bransh: string | null = null) => pomoshtnik.otgovori({ tekst }, { ...NACHALO, bransh }, k);
const adresi = (r: ReturnType<typeof pitai>) => r.butoni.flatMap((b) => (b.deistvie?.vid === "stranica" ? [b.deistvie.adres] : []));

const KOI = [
  "кои бизнеси са най-подходящи", "кои бизнеси са най-подходящи за AI автоматизации", "кои фирми да търся", "при кои става най-лесно",
  "за кои бизнеси е", "при кои фирми става", "koi biznesi sa nai-podhodqshti", "koi firmi da tursq", "pri koi stava nai-lesno",
];
const KAMERI = [
  "AI на камерите", "може ли камерите да се следят с AI", "следите ли камери", "съобщение за камерите", "дай ми съобщение за камери", "може ли да свържете камерите с AI",
  "ai kameri", "suobshtenie za kameri", "mogat li kamerite da se sledqt s ai",
];
const SASEDI: [string, string][] = [
  ["охранителна фирма", "bransh-ohrana"],
  ["монтаж на камери", "bransh-ohrana"],
  ["видеонаблюдение", "bransh-ohrana"],
  ["магазин с каса", "bransh-magazin-kasa"],
  ["за автосервиз", "bransh-avtoservizi"],
  ["за хотел", "bransh-hoteli"],
  ["къде да търся клиенти", "kade-tarsya"],
  ["на кого да пиша във фирмата", "nameri-kontakt"],
  ["на кого да пратя линка", "na-kogo-linka"],
  ["трябва ли камера на срещата", "sreshta-vlizane"],
];

describe("„кои бизнеси“ и камерите се познават", () => {
  it.each(KOI)("„%s“ → подходящите фирми, с бутон към страницата", (x) => {
    const r = pitai(x);
    expect(r.tema).toBe("podhodyashti-firmi");
    expect(adresi(r)).toContain(PATYAT_BIZNESI);
  });
  it.each(KAMERI)("„%s“ → камерите, с първото съобщение и бутон към раздела", (x) => {
    const r = pitai(x);
    expect(r.tema).toBe("pr-kameri");
    expect(adresi(r)).toContain(`${PATYAT_BIZNESI}#kameri`);
    expect(r.blokove).toContainEqual(expect.objectContaining({ vid: "gotov", tekst: SAOBSHTENIA_KAMERI[0].tekst, gotovZaPrashtane: true }));
  });
  it.each(SASEDI)("„%s“ остава %s", (x, kluch) => expect(pitai(x).tema).toBe(kluch));
  it("„на кого да пиша“ остава при търсенето на клиенти и също има бутон към страницата", () => {
    const r = pitai("на кого да пиша");
    expect(r.tema).toBe("kade-tarsya");
    expect(adresi(r)).toContain(PATYAT_BIZNESI);
  });
  it("гостът не получава бутон към страница с вход", () => {
    for (const x of ["кои фирми да търся", "AI на камерите", "на кого да пиша"]) expect(adresi(pitai(x, GOST)).filter((y) => y.startsWith(PATYAT_BIZNESI)), x).toEqual([]);
  });
  it("за друг обект съобщението не обещава касата и рафтовете", () => {
    const r = pitai("пита за камери", VLYAZAL, "hoteli");
    expect(r.tema).toBe("pr-kameri");
    expect(JSON.stringify(r.blokove.filter((b) => b.vid === "gotov"))).not.toMatch(/каса|рафт/);
  });
});
