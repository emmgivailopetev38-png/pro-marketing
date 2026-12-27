// @vitest-environment node
import { describe, expect, it } from "vitest";
import { pomoshtnik as p } from "./index";
import { samoLink } from "./izvan";
import { KLUCH_NERAZBRAN, NACHALO, type Kontekst } from "./tipove";

const VLYAZAL: Kontekst = { vlyazal: true, ime: "Мария", imeCyalo: "Мария Примерова", grad: "Пловдив", linkSreshta: "https://promarketing.pw/r/primer", linkNachalo: "https://promarketing.pw/r/primer2", chisla: null };
const tema = (tekst: string) => p.otgovori({ tekst }, NACHALO, VLYAZAL).tema;

describe("въпросите извън програмата", () => {
  it.each(["клиент с автосервиз пита как да си поправи скоростната кутия", "хотелиерът пита как се чисти басейн", "как да направя палачинки", "как да си оправя принтера вкъщи"])("„%s“ → извън програмата", (x) => expect(tema(x)).toBe("drugo"));
  it.each(["как да си направя профил", "как да поправя грешен телефон на клиент", "как да сменя паролата", "как да оправя линка че не се отваря", "как да направя първата си продажба", "има автосервиз"])("„%s“ остава в програмата", (x) => expect(tema(x)).not.toBe("drugo"));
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
