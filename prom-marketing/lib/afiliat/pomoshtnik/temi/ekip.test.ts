/* „Моят екип“. Решение от 30.12.2026 (Ивайло): партньорът кани хора под себе си. Процента от сделките им
   помощникът не казва и не отрича: уточнява го Ивайло лично. */
import { describe, expect, it } from "vitest";
import { GOST, NACHALO, pomoshtnik, type Kontekst, type Rezultat } from "../index";

const VLYAZAL: Kontekst = { ...GOST, vlyazal: true };
const pita = (tekst: string, k: Kontekst = VLYAZAL) => pomoshtnik.otgovori({ tekst }, NACHALO, k);
const chete = (r: Rezultat) => r.blokove.flatMap((b) => (b.vid === "tekst" ? [b.tekst] : b.vid === "spisak" ? b.redove : [])).join("\n");

const EKIP = [
  "хора под мен", "моят екип", "подпартньори", "да поканя приятел да работи", "как слагам човек под себе си", "мога ли да имам екип", "как да добавя човек в екипа си", "къде е линкът за покана", "колко взимам от екипа", "кой е в екипа ми",
  "hora pod men", "moje li da imam ekip", "kak da dobavya chovek v ekipa", "iskam da pokanq priqtel da raboti",
];
const CHUZHDI: [string, string][] = [
  ["къде са моите клиенти", "moite-klienti"], ["запиши клиент", "zapishi-klient"], ["как да запиша клиент", "zapishi-klient"], ["дай ми линка", "moyat-link"], ["линк за среща", "link-za-chas"], ["линк с презентацията", "link-sreshta"],
  ["прати покана на клиента", "sa-pokana-sreshta"], ["покана не му дойде", "sreshta-vlizane"], ["не го виждам в моите клиенти", "moite-klienti"], ["колко получавам", "kolko-poluchavam"], ["кой води срещата", "koi-prodava"],
];

describe("„Моят екип“", () => {
  it.each(EKIP)("„%s“ → moyat-ekip", (x) => {
    for (const k of [GOST, VLYAZAL]) expect(pita(x, k).tema).toBe("moyat-ekip");
  });
  it.each(CHUZHDI)("„%s“ си остава при %s", (x, kluch) => {
    for (const k of [GOST, VLYAZAL]) expect(pita(x, k).tema).toBe(kluch);
  });
  it("общият отговор: как се кани, какво се вижда и бутон към страницата", () => {
    const r = pita("мога ли да имам екип");
    for (const s of ["линкът ти за покана", "„➕ Добави човек“", "колко клиенти е записал всеки, колко срещи и колко сделки има", "Комисионната за клиента е за този, който го е довел."]) expect(chete(r)).toContain(s);
    expect(r.butoni.find((b) => b.glaven)?.deistvie).toEqual({ vid: "stranica", adres: "/afiliat/ekip" });
    expect(pita("мога ли да имам екип", GOST).butoni.find((b) => b.glaven)?.deistvie).toEqual({ vid: "stranica", adres: "/afiliat/registracia" });
  });
  it("процентът от екипа: нито число, нито „няма“", () => {
    for (const x of ["мога ли да имам екип", "колко взимам от екипа", "какъв процент взимам от хората под мен", "печеля ли от хората под мен", "kolko vzimam ot ekipa"]) {
      const t = chete(pita(x));
      expect(t, x).toContain("Процента от сделките на екипа ти уточнява Ивайло лично с теб.");
      expect(t, x).not.toMatch(/\d+ ?%|процент няма|няма процент|засега не/i);
    }
  });
  it.each([
    ["поканих го, а не го виждам", /през линка ти за покана или с телефона, който си вписал/],
    ["pokanih go a ne go vijdam", /през линка ти за покана или с телефона, който си вписал/],
    ["поканих я но я няма в екипа", /влиза в екипа ти, щом си направи профил/],
    ["може ли да го преместя при мен, вече има профил", /Ивайло преглежда молбата/],
    ["приятелят ми вече е партньор, може ли да влезе в моя екип", /Ивайло преглежда молбата/],
    ["виждам ли клиентите му", /^Само бройки/],
    ["виждам ли клиентите на хората под мен", /^Само бройки/],
    ["мога ли да си взема помощник и да делим процента", /ваша уговорка/],
  ])("„%s“ получава своя отговор", (x, otgovor) => {
    expect(pita(x).tema).toBe("moyat-ekip");
    expect(chete(pita(x))).toMatch(otgovor);
  });
});
