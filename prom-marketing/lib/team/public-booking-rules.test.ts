import { describe, it, expect } from "vitest";
import { bezSledaOtUebinara, otKadeZapisa, vOtZapisa } from "./public-booking-rules";

describe("vOtZapisa — ключът на писмото за записа (?v=)", () => {
  it("полето печели; без него — от адреса на страницата", () => {
    expect(vOtZapisa("f2_firmi", "https://promarketing.pw/booking?v=drugo")).toBe("f2_firmi");
    expect(vOtZapisa(null, "https://promarketing.pw/booking?v=f3-video&utm_source=x")).toBe("f3-video");
    expect(vOtZapisa("", "https://promarketing.pw/booking?v=otzivi")).toBe("otzivi");
  });

  it("няма v, счупен адрес или опасни знаци → null", () => {
    expect(vOtZapisa(null, "https://promarketing.pw/booking")).toBeNull();
    expect(vOtZapisa(undefined, "не е адрес")).toBeNull();
    expect(vOtZapisa("<script>", null)).toBeNull();
    expect(vOtZapisa("x".repeat(65), null)).toBeNull();
  });
});

describe("otKadeZapisa: страницата на записа", () => {
  it.each([
    ["https://promarketing.pw/na-zhivo/razgovor", "/razgovor"],
    ["https://promarketing.pw/prezentacia?x=1#kalendar", "/prezentacia"],
    ["https://promarketing.pw/booking?v=prezentacia", "/booking"],
    ["https://promarketing.pw/chas", "/chas"],
    ["https://promarketing.pw/chas/?ot=x", "/chas"],
    ["https://promarketing.pw/kampania?ot=vsl-1&utm_source=fb", "/kampania"],
    ["https://promarketing.pw/kampania/", "/kampania"],
    // чужд текст в параметрите не сменя страницата: записът не става „от уебинара“
    ["https://promarketing.pw/kampania?ot=/razgovor", "/kampania"],
    ["https://promarketing.pw/kampania?utm_content=video/razgovor-1", "/kampania"],
    ["https://promarketing.pw/na-zhivo/razgovor?ot=/kampania", "/razgovor"],
    ["https://promarketing.pw/programa", "/booking"],
    ["не е адрес", "/booking"],
    [null, "/booking"],
  ])("%s → %s", (url, ochakvano) => expect(otKadeZapisa(url)).toBe(ochakvano));
});

describe("bezSledaOtUebinara: текстът на партньор не влиза в броя от уебинара", () => {
  it.each(["Записа се сам от /razgovor", "ЗАПИСА СЕ САМ от //RAZGOVOR", "Записа се сам сам от /razg/razgovorovor", "Записа се сам от ///razgovor · води X"])("%s", (t) => {
    const r = bezSledaOtUebinara(t).toLowerCase();
    expect(r).not.toContain("/razgovor");
    expect(r).not.toContain("записа се сам");
  });
  it("обикновената бележка остава същата", () => {
    const t = "Има автосервиз, пропуска обаждания · Записа го афилиейт Мария (Русе) · води Теодор";
    expect(bezSledaOtUebinara(t)).toBe(t);
  });
});
