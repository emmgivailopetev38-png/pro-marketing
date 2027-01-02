import { readFileSync } from "node:fs";
import { join } from "node:path";
// @ts-expect-error компилираната библиотека вътре в Next е без типове; Vercel чете "source" със същата
import { pathToRegexp } from "next/dist/compiled/path-to-regexp";
import { describe, expect, it } from "vitest";
import { eChastenPat } from "@/lib/site/chastni-patishta";
import { fbcOtAdres, kampaniaOtAdres, kampaniaOtRaw, kampaniaPodrobno, otKampania } from "./kampania-rules";
import { otKadeZapisa } from "./public-booking-rules";
import { VGRADI, popalniOtSaobshtenie, sabitiaZaMeta } from "./vgradi-rules";

const SAIT = "https://promarketing.pw";
const koren = process.cwd();

describe("вграденият календар: следата от адреса на рамката", () => {
  it("ot, utm, кликът от Meta и страницата, в която е вграден", () => {
    const s = kampaniaOtAdres(`${SAIT}/kampania/vgradi?ot=vsl&utm_source=facebook&fbclid=IwAR123abcd&str=ivaylo-vsl.vercel.app%2F`);
    expect(s).toEqual({ ot: "vsl", utm: { utm_source: "facebook" }, fbclid: true, vgraden: true, stranica: "ivaylo-vsl.vercel.app/" });
    expect(kampaniaPodrobno(s!)).toBe("source: facebook · клик от Facebook/Instagram · вграден в ivaylo-vsl.vercel.app/");
  });
  it("без подадена страница пак личи, че е вграден; наклонена черта накрая не пречи", () => {
    const s = kampaniaOtAdres(`${SAIT}/kampania/vgradi/?ot=vsl`);
    expect(s).toEqual({ ot: "vsl", utm: {}, fbclid: false, vgraden: true });
    expect(kampaniaPodrobno(s!)).toBe("вграден календар");
  });
  it("самата /kampania не носи знака за вграждане, и когато някой добави str в адреса", () => {
    expect(kampaniaOtAdres(`${SAIT}/kampania?ot=vsl&str=x.com`)).toEqual({ ot: "vsl", utm: {}, fbclid: false });
  });
  it("страницата се чисти като всичко от адреса: без ъглови скоби, до 80 знака", () => {
    const s = kampaniaOtAdres(`${SAIT}/kampania/vgradi?str=${encodeURIComponent("<script>x.com/")}${"a".repeat(200)}`)!;
    expect(s.stranica).not.toMatch(/[<>]/);
    expect([...s.stranica!].length).toBeLessThanOrEqual(80);
  });
  it("записът се брои към календара на кампанията, не към уебинара", () => {
    for (const u of [`${SAIT}/kampania/vgradi`, `${SAIT}/kampania/vgradi?ot=/razgovor`, `${SAIT}/kampania/vgradi?str=x.com%2Frazgovor`]) {
      expect(otKampania(u)).toBe(true);
      expect(otKadeZapisa(u)).toBe("/kampania");
    }
  });
  it.each([`${SAIT}/kampania/vgradi-2`, `${SAIT}/kampania/vgradi/oshte`, `${SAIT}/x/kampania/vgradi`])("%s → не е календарът", (u) => {
    expect(kampaniaOtAdres(u)).toBeNull();
    expect(otKampania(u)).toBe(false);
  });
  it("следата се чете обратно от срещата със знака и страницата", () => {
    const raw = { kampania: { ot: "vsl", utm: {}, fbclid: false, vgraden: true, stranica: "ivaylo-vsl.vercel.app/" } };
    expect(kampaniaOtRaw(raw)).toEqual({ ot: "vsl", utm: {}, fbclid: false, vgraden: true, stranica: "ivaylo-vsl.vercel.app/" });
    expect(kampaniaOtRaw({ kampania: { ot: "vsl", utm: {}, fbclid: false, vgraden: "да", stranica: 5 } })).toEqual({ ot: "vsl", utm: {}, fbclid: false });
  });
});

describe("fbcOtAdres: кликът от рекламата, когато бисквитката липсва", () => {
  const SEGA = 1798800000000;
  it("от fbclid в адреса на вградения календар, във формата на Meta", () => {
    expect(fbcOtAdres(`${SAIT}/kampania/vgradi?ot=vsl&fbclid=IwAR1abc_DEF-23`, SEGA)).toBe(`fb.1.${SEGA}.IwAR1abc_DEF-23`);
  });
  it.each([
    ["без fbclid", `${SAIT}/kampania/vgradi?ot=vsl`],
    ["fbclid с чужди знаци", `${SAIT}/kampania/vgradi?fbclid=${encodeURIComponent("abc def<x>")}`],
    ["твърде къс", `${SAIT}/kampania/vgradi?fbclid=abc`],
    ["твърде дълъг", `${SAIT}/kampania/vgradi?fbclid=${"a".repeat(501)}`],
    ["самата /kampania: там бисквитката е наша", `${SAIT}/kampania?fbclid=IwAR1abcDEF23`],
    ["/booking", `${SAIT}/booking?fbclid=IwAR1abcDEF23`],
    ["не е адрес", "не е адрес"],
  ])("%s → нищо", (_, u) => {
    expect(fbcOtAdres(u, SEGA)).toBeNull();
  });
  it("празно и липсващо", () => {
    expect(fbcOtAdres(null, SEGA)).toBeNull();
    expect(fbcOtAdres(undefined, SEGA)).toBeNull();
  });
});

describe("popalniOtSaobshtenie: вече написаното на страницата с видеото", () => {
  it("четирите полета стигат до формата с нейните имена", () => {
    expect(popalniOtSaobshtenie({ tip: VGRADI.popalni, poleta: { ime: "  Мария   Иванова ", telefon: "0888 123 456", imeil: "maria@example.com", firma: "Мария ЕООД" } })).toEqual({
      name: "Мария Иванова",
      phone: "0888 123 456",
      email: "maria@example.com",
      business: "Мария ЕООД",
    });
  });
  it("празните и чуждите полета отпадат; дългото се реже", () => {
    const p = popalniOtSaobshtenie({ tip: VGRADI.popalni, poleta: { ime: "Иван", telefon: "  ", imeil: 5, firma: "Ф".repeat(500), parola: "x", website: "bot" } })!;
    expect(Object.keys(p).sort()).toEqual(["business", "name"]);
    expect(p.business).toHaveLength(200);
  });
  it("управляващи знаци и нови редове стават разстояние", () => {
    expect(popalniOtSaobshtenie({ tip: VGRADI.popalni, poleta: { ime: "Иван\n\tПетров\u0000" } })).toEqual({ name: "Иван Петров" });
  });
  it.each([null, undefined, "pm-kalendar:popalni", 5, {}, { tip: "друго", poleta: { ime: "Иван" } }, { tip: VGRADI.popalni }, { tip: VGRADI.popalni, poleta: "Иван" }, { tip: VGRADI.popalni, poleta: {} }])(
    "%j → не е съобщение за попълване",
    (d) => {
      expect(popalniOtSaobshtenie(d)).toBeNull();
    }
  );
});

describe("sabitiaZaMeta: номерата са същите като при записа от сървъра", () => {
  it("по номера на срещата", () => {
    expect(sabitiaZaMeta("b1")).toEqual({ schedule: "cal_sched_crm_b1", lead: "cal_lead_crm_b1", registraciya: "cal_crm_b1" });
  });
  it("lib/team/public-booking.ts и lib/cal/embed.ts още ги правят така", () => {
    const sarvar = readFileSync(join(koren, "lib/team/public-booking.ts"), "utf8");
    expect(sarvar).toContain("const uid = `crm_${booking.id}`;");
    for (const red of ['["Schedule", `cal_sched_${uid}`]', '["Lead", `cal_lead_${uid}`]', '["CompleteRegistration", `cal_${uid}`]']) expect(sarvar).toContain(red);
  });
});

describe("public/vgradi/kalendar.js: скриптът, който маркетингът слага на страницата", () => {
  const skript = readFileSync(join(koren, "public/vgradi/kalendar.js"), "utf8");
  it("говори със същите имена на съобщения като страницата в рамката", () => {
    for (const ime of Object.values(VGRADI)) expect(skript).toContain(`"${ime}"`);
  });
  it("рамката сочи към /kampania/vgradi и носи ot, utm полетата и fbclid", () => {
    expect(skript).toContain('"/kampania/vgradi?"');
    for (const p of ["ot", "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid"]) expect(skript).toContain(`"${p}"`);
  });
  it("име, телефон и имейл не влизат в адреса: минават само със съобщение до нашия сайт", () => {
    const adres = skript.slice(skript.indexOf("function adres("), skript.indexOf("function napravi("));
    expect(adres).not.toMatch(/ime|telefon|imeil|firma|chakashti/);
    expect(skript).toMatch(/postMessage\(\{ tip: "pm-kalendar:popalni", poleta: chakashti \}, SAIT\)/);
    expect(skript).not.toMatch(/postMessage\([^)]*"\*"\)/);
  });
  it("слуша само съобщения от нашия сайт и от своята рамка", () => {
    expect(skript).toContain("e.origin !== SAIT");
    expect(skript).toContain("ramki[i].ramka.contentWindow === e.source");
  });
  it("чист е като обикновен скрипт: без import, без бисквитки, без чужди адреси", () => {
    expect(() => new Function(skript)).not.toThrow();
    expect(skript).not.toMatch(/\bimport\b|document\.cookie|localStorage|XMLHttpRequest|eval\(/);
    // Една-единствена заявка, и тя към promarketing.pw: въпросникът към CRM-а (PMKalendar.liid, 02.01.2027).
    expect(skript.match(/fetch\(/g)).toHaveLength(1);
    expect(skript).toContain('w.fetch(SAIT + "/api/kampania/liid"');
    expect(skript).toContain('credentials: "omit"');
    const adresi = skript.match(/https?:\/\/[a-z0-9.-]+/gi) ?? [];
    expect([...new Set(adresi)]).toEqual(["https://promarketing.pw"]);
  });
});

describe("vercel.json: само вграденият календар може да стои в рамка на друг сайт", () => {
  const nastroiki = JSON.parse(readFileSync(join(koren, "vercel.json"), "utf8")) as { headers: Array<{ source: string; headers: Array<{ key: string; value: string }> }> };
  const zaglavki = (pat: string) => {
    const out = new Map<string, string>();
    for (const blok of nastroiki.headers) {
      if (!(pathToRegexp(blok.source) as RegExp).test(pat)) continue;
      for (const z of blok.headers) out.set(z.key.toLowerCase(), z.value);
    }
    return out;
  };
  it("/kampania/vgradi: без X-Frame-Options, с frame-ancestors", () => {
    const z = zaglavki("/kampania/vgradi");
    expect(z.has("x-frame-options")).toBe(false);
    expect(z.get("content-security-policy")).toBe("frame-ancestors https: http://localhost:*");
    expect(z.get("referrer-policy")).toBe("strict-origin-when-cross-origin");
    expect(z.get("permissions-policy")).toBeTruthy();
  });
  it("и с наклонена черта накрая (преди пренасочването) не получава X-Frame-Options", () => {
    expect(zaglavki("/kampania/vgradi/").has("x-frame-options")).toBe(false);
  });
  it.each(["/", "/kampania", "/booking", "/ekip/marketing", "/admin", "/kampania/drugo", "/kampania/vgradi-2", "/kampania/vgradi/oshte", "/x/kampania/vgradi", "/api/booking/kloozar", "/vgradi/kalendar.js"])("%s остава само за нашия сайт", (pat) => {
    const z = zaglavki(pat);
    expect(z.get("x-frame-options")).toBe("SAMEORIGIN");
    expect(z.has("content-security-policy")).toBe(false);
  });
});

describe("вграденият календар е без тракери и банер за бисквитки", () => {
  it("пътят е от частните; самата /kampania не е", () => {
    expect(eChastenPat("/kampania/vgradi")).toBe(true);
    expect(eChastenPat("/kampania")).toBe(false);
    expect(eChastenPat("/kampania/vgradino")).toBe(false);
  });
});
