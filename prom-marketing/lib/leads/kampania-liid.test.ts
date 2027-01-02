import { describe, expect, it } from "vitest";
import {
  KAMPANIA_FORM_ID,
  KAMPANIA_IZVOR,
  kampaniaLiidBody,
  kampaniaLiidEtiket,
  kampaniaLiidOt,
  kampaniaOtgovoriTekst,
  kampaniaSaobshtenie,
  kampaniaTelegramRed,
  type KampaniaLiid,
} from "./kampania-liid";
import { KAMPANIA_LIID, zvaniSamoChovek } from "./zvani-chovek";
import { iztochnikZaEkipa } from "@/lib/team/karton-rules";
import { produktOtIzvor } from "./produkt";
import { sourceLabel } from "@/lib/team/liidove-rules";
import { izvorOt, podrobnoIme } from "@/lib/admin/tablo/izvori";
import { proizhodOtIzvor } from "@/lib/team/dashboard-rules";
import { offerFor } from "./lead-offers";

const PALNA = {
  ime: "  Иван   Петров ",
  telefon: "0888 123 456",
  imeil: " Ivan@Firma.bg ",
  firma: "firma.bg",
  otgovori: { task: "Оферти", team: "4–10 души" },
  ot: "vsl",
  stranica: "automation.ivailopetev.com/",
  utm_source: "facebook",
  utm_campaign: "VSL Cold",
  fbclid: "IwAR1abc",
};

function liid(raw: unknown = PALNA): KampaniaLiid {
  const r = kampaniaLiidOt(raw);
  if (!r.ok) throw new Error(r.greshka);
  return r.liid;
}

describe("заявката от чуждата страница → лийд", () => {
  it("пълната заявка: чисти името, нормализира телефона и имейла, пази следата", () => {
    expect(liid()).toEqual({
      ime: "Иван Петров",
      telefon: "+359888123456",
      imeil: "ivan@firma.bg",
      firma: "firma.bg",
      otgovori: { task: "Оферти", team: "4–10 души" },
      sleda: { ot: "vsl", utm: { utm_source: "facebook", utm_campaign: "VSL Cold" }, fbclid: true, stranica: "automation.ivailopetev.com/" },
      test: false,
      robot: false,
    });
  });
  it("само име и телефон стигат; чужд номер с + минава", () => {
    const l = liid({ ime: "Мария", telefon: "+44 7700 900123" });
    expect(l).toMatchObject({ ime: "Мария", telefon: "+447700900123", imeil: null, firma: null, otgovori: {}, test: false, robot: false });
    expect(l.sleda).toEqual({ ot: null, utm: {}, fbclid: false });
  });
  it("без име, без телефон или с глупости вместо обект → отказ с причина", () => {
    expect(kampaniaLiidOt(null)).toEqual({ ok: false, greshka: "Липсват данните." });
    expect(kampaniaLiidOt("текст")).toEqual({ ok: false, greshka: "Липсват данните." });
    expect(kampaniaLiidOt([PALNA])).toEqual({ ok: false, greshka: "Липсват данните." });
    expect(kampaniaLiidOt({ telefon: "0888123456" })).toEqual({ ok: false, greshka: "Липсва името." });
    expect(kampaniaLiidOt({ ime: "И", telefon: "0888123456" })).toEqual({ ok: false, greshka: "Липсва името." });
    expect(kampaniaLiidOt({ ime: "Иван", telefon: "abc" })).toEqual({ ok: false, greshka: "Телефонът не изглежда верен." });
    // Телефон като число (без водещата нула) се приема: въпросникът може да го прати така.
    expect(kampaniaLiidOt({ ime: "Иван", telefon: 888123456 })).toMatchObject({ ok: true, liid: { telefon: "+359888123456" } });
    expect(kampaniaLiidOt({ ime: "Иван", telefon: { a: 1 } })).toEqual({ ok: false, greshka: "Телефонът не изглежда верен." });
  });
  it("грешен или прекалено дълъг имейл не спира заявката, просто не се записва", () => {
    expect(liid({ ...PALNA, imeil: "не-е-имейл" }).imeil).toBeNull();
    expect(liid({ ...PALNA, imeil: `${"a".repeat(200)}@firma.bg` }).imeil).toBeNull();
    expect(liid({ ...PALNA, imeil: 5 }).imeil).toBeNull();
  });
  it("отговорите: само къси текстове с прост ключ, до 12, до 500 знака; скобите и новите редове се махат", () => {
    const mnogo = Object.fromEntries(Array.from({ length: 20 }, (_, i) => [`v${i}`, `о${i}`]));
    expect(Object.keys(liid({ ...PALNA, otgovori: mnogo }).otgovori)).toHaveLength(12);
    const l = liid({
      ...PALNA,
      otgovori: { Task: "<b>Оферти</b>\nи договори", "лош ключ": "x", __proto__x: "y", prazno: "  ", chislo: 5, dalgo: "д".repeat(900) },
    });
    expect(l.otgovori.task).toBe("b Оферти /b и договори");
    expect(l.otgovori).not.toHaveProperty("лош ключ");
    expect(l.otgovori).not.toHaveProperty("__proto__x");
    expect(l.otgovori).not.toHaveProperty("prazno");
    // Числото е отговор („Колко души има в екипа“: 5), идва като текст.
    expect(l.otgovori.chislo).toBe("5");
    expect(l.otgovori.dalgo).toHaveLength(500);
    expect(liid({ ...PALNA, otgovori: ["a", "b"] }).otgovori).toEqual({});
    // Избор от няколко и число вместо текст: стават текст. Обект, празен списък и да/не отпадат.
    const razni = liid({ ...PALNA, telefon: 359888123456, otgovori: { task: ["Оферти", " Имейли ", 3, null, { a: 1 }], team: 5, vlozhen: { a: 1 }, prazno: [], da: true } });
    expect(razni.telefon).toBe("+359888123456");
    expect(razni.otgovori).toEqual({ task: "Оферти, Имейли, 3", team: "5" });
    expect(liid({ ...PALNA, otgovori: "task" }).otgovori).toEqual({});
  });
  it("дългите полета се режат; етикетът и utm са до 80 знака", () => {
    const l = liid({ ...PALNA, ime: "И".repeat(300), firma: "ф".repeat(300), ot: "о".repeat(200), utm_content: "c".repeat(200) });
    expect(l.ime).toHaveLength(120);
    expect(l.firma).toHaveLength(200);
    expect(l.sleda.ot).toHaveLength(80);
    expect(l.sleda.utm.utm_content).toHaveLength(80);
  });
  it("пробната заявка и скритото поле се разпознават; „true“ като текст не е проба", () => {
    expect(liid({ ...PALNA, test: true }).test).toBe(true);
    expect(liid({ ...PALNA, test: "true" }).test).toBe(false);
    expect(liid({ ...PALNA, website: "http://spam.example" }).robot).toBe(true);
    expect(liid({ ...PALNA, website: "  " }).robot).toBe(false);
  });
});

describe("текстовете за картона и известията", () => {
  it("етикетът: ot, после utm, накрая „без етикет“", () => {
    expect(kampaniaLiidEtiket(liid())).toBe("vsl");
    expect(kampaniaLiidEtiket(liid({ ...PALNA, ot: "" }))).toBe("facebook · VSL Cold");
    expect(kampaniaLiidEtiket(liid({ ime: "Иван", telefon: "0888123456" }))).toBe("без етикет");
  });
  it("съобщението започва с маркера, по който Ели не звъни", () => {
    const m = kampaniaSaobshtenie(liid());
    expect(m).toBe("Въпросникът на кампанията · vsl · automation.ivailopetev.com/");
    expect(m.startsWith(KAMPANIA_LIID)).toBe(true);
    expect(zvaniSamoChovek(m)).toBe(true);
    expect(zvaniSamoChovek(kampaniaSaobshtenie(liid({ ime: "Иван", telefon: "0888123456" })))).toBe(true);
  });
  it("отговорите: познатите ключове с въпроса, непознатите както са", () => {
    expect(kampaniaOtgovoriTekst({ task: "Оферти", team: "4–10 души", budget: "до 500" })).toBe(
      "• Коя задача отнема най-много време на екипа\n  Оферти\n• Колко души има в екипа\n  4–10 души\n• budget\n  до 500"
    );
    expect(kampaniaOtgovoriTekst({})).toBe("");
  });
  it("тялото: човекът, отговорите, откъде е и какво да прави екипът", () => {
    expect(kampaniaLiidBody(liid())).toBe(
      [
        "Въпросникът на кампанията · vsl · automation.ivailopetev.com/",
        "Иван Петров · +359888123456 · ivan@firma.bg · firma.bg",
        "",
        "• Коя задача отнема най-много време на екипа\n  Оферти\n• Колко души има в екипа\n  4–10 души",
        "",
        "Откъде: source: facebook · campaign: VSL Cold · клик от Facebook/Instagram",
        "След въпросника човекът избира час в календара на същата страница. Няма ли записана среща в картона, звъни се веднага.",
      ].join("\n")
    );
    const gol = kampaniaLiidBody(liid({ ime: "Мария", telefon: "0888123456" }));
    expect(gol).toContain("Мария · +359888123456\n\n(без отговори на въпросите)\n\nСлед въпросника");
    expect(gol).not.toContain("Откъде:");
  });
  it("редът за Telegram", () => {
    expect(kampaniaTelegramRed(liid())).toBe("📞 Нов лийд от кампанията: Иван Петров · +359888123456 · vsl");
  });
});

describe("новият източник е вписан навсякъде, където кодът решава по източник", () => {
  it("екипът вижда картона; продуктът е AI автоматизации; таблата го броят към сайта", () => {
    expect(KAMPANIA_IZVOR).toBe("kampania");
    expect(KAMPANIA_FORM_ID).toBe("kampania-vaprosnik");
    expect(iztochnikZaEkipa(KAMPANIA_IZVOR)).toBe(true);
    expect(produktOtIzvor(KAMPANIA_IZVOR)).toBe("ai_avtomatizacii");
    expect(izvorOt(KAMPANIA_IZVOR).kluch).toBe("sait");
    expect(podrobnoIme(KAMPANIA_IZVOR)).toBe("Въпросникът на кампанията");
    expect(proizhodOtIzvor(KAMPANIA_IZVOR)).toBe("sait");
    expect(sourceLabel(KAMPANIA_IZVOR, null)).toBe("въпросникът на кампанията");
  });
  it("готово първо изречение за този източник няма: сетърът не получава чужд скрипт", () => {
    expect(offerFor({ source: KAMPANIA_IZVOR })).toBeNull();
  });
});
