import { describe, expect, it } from "vitest";
import { izvorNaLead } from "./direktna-izvor";
import { leadBody } from "./direktna-funia";

describe("откъде е дошъл лийдът от /api/lead", () => {
  it("истинският хост от referer-а — ivailopetev.com/konsultacia", () => {
    expect(izvorNaLead("konsultacia", "https://ivailopetev.com/konsultacia?utm_source=fb&fbclid=x")).toEqual({
      url: "https://ivailopetev.com/konsultacia?utm_source=fb&fbclid=x",
      etiket: "ivailopetev.com/konsultacia",
    });
    expect(izvorNaLead("konsultacia", "https://www.promarketing.pw/konsultacia/").etiket).toBe("promarketing.pw/konsultacia");
    expect(izvorNaLead("programa", "https://promarketing.pw/programa?x=1")).toEqual({
      url: "https://promarketing.pw/programa?x=1",
      etiket: "promarketing.pw/programa",
    });
  });

  it("без наш referer: /konsultacia → ivailopetev.com, /programa → основният сайт; етикетът както досега", () => {
    expect(izvorNaLead("konsultacia", null)).toEqual({
      url: "https://ivailopetev.com/konsultacia",
      etiket: "promarketing.pw/konsultacia",
    });
    expect(izvorNaLead("konsultacia", "https://evil.example/konsultacia")).toEqual({
      url: "https://ivailopetev.com/konsultacia",
      etiket: "promarketing.pw/konsultacia",
    });
    expect(izvorNaLead("programa", "", "https://promarketing.pw/")).toEqual({
      url: "https://promarketing.pw/programa",
      etiket: "promarketing.pw/programa",
    });
    // preview — не е наш домейн
    expect(izvorNaLead("programa", "https://pro-marketing-git-x.vercel.app/programa", "https://promarketing.pw").url).toBe(
      "https://promarketing.pw/programa"
    );
  });

  it("картонът показва истинския адрес", () => {
    const body = leadBody("konsultacia", { ime: "Иван", telefon: "+359888123456" }, [], {}, "ivailopetev.com/konsultacia");
    expect(body.split("\n")[0]).toBe("Безплатен стратегически разговор · ivailopetev.com/konsultacia");
    // по подразбиране — както досега
    expect(leadBody("konsultacia", { ime: "Иван", telefon: "1" }).split("\n")[0]).toBe("Безплатен стратегически разговор · promarketing.pw/konsultacia");
  });
});
