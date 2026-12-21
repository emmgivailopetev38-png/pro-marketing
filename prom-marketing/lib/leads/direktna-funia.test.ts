import { describe, expect, it } from "vitest";
import {
  FORM_ID,
  SOURCE,
  chistiOtgovori,
  imeGreshka,
  imeilGreshka,
  isStranica,
  leadBody,
  telefonGreshka,
  telegramRed,
} from "./direktna-funia";
import { PROGRAMA } from "@/lib/site/programa";
import { VSL } from "@/lib/site/vsl";

describe("директната фуния", () => {
  it("имейлът е задължителен и се проверява", () => {
    for (const ok of ["ivan@gmail.com", " Ivan.Petrov@abv.bg ", "a+b@firma.co.uk"]) expect(imeilGreshka(ok)).toBeNull();
    expect(imeilGreshka("")).toMatch(/Напиши имейла/);
    for (const bad of ["ivan", "ivan@", "ivan@gmail", "ivan @gmail.com", "@gmail.com", "ivan@gmail.c"]) expect(imeilGreshka(bad)).toMatch(/не изглежда верен/);
  });

  it("картонът и известието показват и имейла", () => {
    const b = leadBody("konsultacia", { ime: "Иван", telefon: "+359888123456", imeil: "ivan@gmail.com" });
    expect(b).toContain("Иван · +359888123456 · ivan@gmail.com");
    expect(b).toContain("име, имейл и телефон");
  });

  it("телефонът: приема българските формати, отхвърля боклук", () => {
    for (const ok of ["0888 123 456", "+359 888 123 456", "00359888123456", "+359 0888 123 456", "088-812-3456"]) {
      expect(telefonGreshka(ok)).toBeNull();
    }
    expect(telefonGreshka("")).toMatch(/Напиши телефона/);
    expect(telefonGreshka("123")).toMatch(/не изглежда верен/);
    expect(telefonGreshka("abc 0888123456")).toMatch(/не изглежда верен/);
  });

  it("името: поне 2 знака", () => {
    expect(imeGreshka("Иван")).toBeNull();
    expect(imeGreshka(" И ")).not.toBeNull();
    expect(imeGreshka("x".repeat(81))).not.toBeNull();
  });

  it("източникът не е уебинарен (те не се звънят веднага) и формите са различни", () => {
    expect(isStranica("konsultacia")).toBe(true);
    expect(isStranica("programa")).toBe(true);
    expect(isStranica("pari-s-ai")).toBe(false);
    for (const s of Object.values(SOURCE)) expect(s.startsWith("uebinar")).toBe(false);
    expect(FORM_ID.konsultacia).not.toBe(FORM_ID.programa);
  });

  it("отговорите: само познати ключове, без празни, в реда на въпросите", () => {
    const o = chistiOtgovori(PROGRAMA.questions, { chasove: "3–6", sega: "  Счетоводител  ", chuzhd: "x", cel: "  ", opit: 5 as unknown as string });
    expect(o).toEqual({ sega: "Счетоводител", chasove: "3–6" });
    const body = leadBody("programa", { ime: "Иван", telefon: "+359888123456" }, PROGRAMA.questions, o);
    expect(body).toContain("Иван · +359888123456");
    expect(body.indexOf("Счетоводител")).toBeLessThan(body.indexOf("3–6"));
    expect(body).not.toContain("chuzhd");
    expect(leadBody("programa", { ime: "А", telefon: "1" })).toContain("без отговори");
    expect(leadBody("konsultacia", { ime: "А", telefon: "1" })).toContain("/konsultacia");
  });

  it("Telegram редът", () => {
    expect(telegramRed("konsultacia", "Иван", "+359888123456")).toBe("📞 Нов лийд за разговор: Иван · +359888123456 · /konsultacia");
  });

  it("/programa е копие на pari-s-ai с новите текстове — оригиналът не е пипнат", () => {
    expect(PROGRAMA.questions).toEqual(VSL["pari-s-ai"].questions);
    expect(PROGRAMA.video).toBe(VSL["pari-s-ai"].video);
    expect(PROGRAMA.formTitle).toBe("Кандидатствай за програмата");
    expect(VSL["pari-s-ai"].formTitle).toBe("Подготви се за разговора");
    expect(PROGRAMA.formLead).not.toContain("直");
    const all = JSON.stringify([PROGRAMA.title, PROGRAMA.lead, PROGRAMA.kicker]);
    expect(all).not.toMatch(/гарантира|€/);
  });
});
