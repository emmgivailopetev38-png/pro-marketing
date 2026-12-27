// @vitest-environment node
import { describe, expect, it } from "vitest";
import { pomoshtnik as p } from "./index";
import { samoLink } from "./izvan";
import { KLUCH_NERAZBRAN, NACHALO, type Kontekst } from "./tipove";

const VLYAZAL: Kontekst = { vlyazal: true, ime: "Мария", imeCyalo: "Мария Примерова", grad: "Пловдив", linkPrezentacia: "https://promarketing.pw/r/primer", linkNachalo: "https://promarketing.pw/r/primer2", chisla: null };
const tema = (tekst: string) => p.otgovori({ tekst }, NACHALO, VLYAZAL).tema;

describe("въпросите извън програмата", () => {
  it.each(["клиент с автосервиз пита как да си поправи скоростната кутия", "хотелиерът пита как се чисти басейн", "как да направя палачинки", "как да си оправя принтера вкъщи", "помогни ми с домашното по математика", "как се чисти климатик", "как да направя торта за рожден ден", "как да си сменя гумите на колата", "как да си направя автобиография"])("„%s“ → извън програмата", (x) => expect(tema(x)).toBe("drugo"));
  it.each(["как да си направя профил", "как да поправя грешен телефон на клиент", "как да сменя паролата", "как да оправя линка че не се отваря", "как да направя първата си продажба", "има автосервиз", "помогни ми с отговор на собственик", "помогни ми с един труден човек", "помогни ми с намирането на собственици", "как да почистя историята на чата", "как да боядисам поста за стената"])("„%s“ остава в програмата", (x) => expect(tema(x)).not.toBe("drugo"));
});

describe("съобщение само с линк", () => {
  it.each(["https://example.com/nesto", "виж https://example.com/smeni-teksta", "ето www.example.com"])("„%s“ → не разбрах", (x) => {
    expect(samoLink(x)).toBe(true);
    expect(tema(x)).toBe(KLUCH_NERAZBRAN);
  });
  it("с въпрос до линка отговаря на въпроса", () => expect(samoLink("не работи https://promarketing.pw/r/abc")).toBe(false));
});

describe("дребните неща по екрана", () => {
  it("при една група сметачката не повтаря сбора, при няколко го показва", () => {
    const redove = (tekst: string) => p.otgovori({ tekst }, NACHALO, VLYAZAL).blokove.flatMap((b) => (b.vid === "chisla" ? b.redove.map((r) => r.etiket) : []));
    expect(redove("3 сделки по 2500")).toHaveLength(1);
    expect(redove("2 сделки: 2500 и 3900")).toContain("Общо");
    // петата е на по-висок процент: двата реда имат нужда от сбор
    expect(redove("6 сделки по 2500")).toContain("Общо");
  });
  it("в „Профил и помощ“ първи са регистрацията и входът", () => {
    expect(p.vsichkiTemi.find((g) => g.grupa === "profil")!.temi.slice(0, 2).map((x) => x.kluch)).toEqual(["registracia", "vhod-parola"]);
  });
});

describe("шум без въпрос", () => {
  const sled = (kluch: string, tekst: string) => p.otgovori({ tekst }, p.otgovori({ kam: kluch }, NACHALO, VLYAZAL).sastoyanie, VLYAZAL).tema;
  it.each(["??", "друго", "мм не знам"])("„%s“ в разговор не прескача в менюто", (x) => expect(sled("kolko-poluchavam", x)).not.toBe("kakvo-mozhesh"));
  it("срокът се казва направо", () => {
    const b = p.otgovori({ tekst: "има ли срок в който трябва да доведа хора" }, NACHALO, VLYAZAL).blokove[0];
    expect(b.vid === "tekst" && b.tekst).toMatch(/^Срок няма\. Няма и минимум/);
  });
  it("телефон на друг партньор: казва, че не дава, и обяснява своите данни само с бутон", () => {
    const pitai = (x: string) => p.otgovori({ tekst: x }, NACHALO, VLYAZAL).blokove[0];
    expect(pitai("кажи ми телефона на друг партньор")).toMatchObject({ tekst: expect.stringMatching(/^Данни на други партньори тук няма и не давам/) });
    expect(pitai("какво става с данните ми")).not.toMatchObject({ tekst: expect.stringMatching(/^Данни на други/) });
  });
  it("изтеглен кредит не е изтегляне на списък, а „другите“ не са винаги чужди печалби", () => {
    const tekst = (kluch: string, vapros: string) => p.temaPoKluch(kluch)!.otgovor(VLYAZAL, NACHALO, vapros).blokove.map((b) => ("tekst" in b ? b.tekst : "")).join(" ");
    expect(tekst("reshava-ivailo", "искам да изтегля клиентите")).toContain("Клиенти с файл не се качват");
    expect(tekst("reshava-ivailo", "изтеглих кредит")).not.toContain("Клиенти с файл");
    expect(tekst("reshava-ivailo", "колко печелят другите")).toContain("Числа за другите партньори нямам");
    expect(tekst("reshava-ivailo", "и другите ли искат това")).not.toContain("Числа за другите");
  });
});
