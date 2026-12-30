import { describe, expect, it } from "vitest";
import { afiliatSnimkiLink } from "@/lib/leads/afiliat";
import {
  MAX_BELEZHKA, MAX_SNIMKA_BAITA, belezhkaAktivnost, belezhkaGreshka, broiSnimki, chistaBelezhka, eUuid, snimkaGreshka, snimkaPat, snimkiUrl,
  bazaZaKomisiona, eRobot, govoriliNa, kodOtBaitove, komisioni, kratkoIme, reshiLink, sledZakrilata, smetkaNa, statusNa, statusTekst,
  validenKod, vidimiDanni, zakrilaDo, type SdelkaVhod,
} from "./rules";

const s = (id: string, x: Partial<SdelkaVhod> = {}): SdelkaVhod => ({
  id, sastoyanie: "priet", stage: "won", spechelen_na: `2026-12-${id.padStart(2, "0")}T10:00:00Z`,
  baza_eur: 1500, procent: null, deal_value_eur: null, ...x,
});

describe("комисионна", () => {
  it("10 % до 4-тата, 12 % от 5-ата, по дата на спечелване", () => {
    const k = komisioni([s("6"), s("1"), s("5"), s("2"), s("4"), s("3")]);
    expect(["1", "2", "3", "4"].map((i) => k.get(i)?.suma)).toEqual([150, 150, 150, 150]);
    expect(k.get("5")?.suma).toBe(180);
    expect(k.get("6")).toMatchObject({ nomer: 6, procent: 0.12, suma: 180 });
  });
  it("дубликатът и незатворената сделка не се броят и не местят номера", () => {
    const k = komisioni([s("1", { sastoyanie: "dublikat" }), s("2", { stage: "offer_sent" }), s("3")]);
    expect(k.size).toBe(1);
    expect(k.get("3")?.nomer).toBe(1);
  });
  it("сумата в картона е с ДДС и се смята без него", () => {
    expect(bazaZaKomisiona({ baza_eur: null, deal_value_eur: 1800 })).toBe(1500);
    expect(komisioni([s("1", { baza_eur: null, deal_value_eur: 1800 })]).get("1")?.suma).toBe(150);
  });
  it("ръчната база и ръчният процент печелят", () => {
    const k = komisioni([s("1", { baza_eur: 2500, deal_value_eur: 9999, procent: 0.15 })]);
    expect(k.get("1")).toMatchObject({ baza: 2500, procent: 0.15, suma: 375 });
    expect(komisioni([s("1", { procent: 0 })]).get("1")?.suma).toBe(0);
  });
  it("без база сумата се уточнява", () => {
    expect(komisioni([s("1", { baza_eur: null })]).get("1")?.suma).toBeNull();
    expect(bazaZaKomisiona({ baza_eur: null, deal_value_eur: 0 })).toBeNull();
  });
});

describe("за изплащане", () => {
  it("начислено минус изплатено", () => {
    const k = komisioni([s("1"), s("2", { baza_eur: null })]);
    expect(smetkaNa(k.values(), [{ vid: "nachislenie", suma_eur: 5 }, { vid: "izplashtane", suma_eur: 100 }])).toEqual({
      nachisleno: 155, izplateno: 100, zaIzplashtane: 55, utochnyavat: 1, otEkipa: 0,
    });
  });
  it("парите от екипа влизат в начисленото и в „За изплащане“", () => {
    expect(smetkaNa(komisioni([s("1")]).values(), [{ vid: "izplashtane", suma_eur: 100 }], 75.5)).toEqual({
      nachisleno: 225.5, izplateno: 100, zaIzplashtane: 125.5, utochnyavat: 0, otEkipa: 75.5,
    });
  });
  it("никога под нула", () => {
    expect(smetkaNa([], [{ vid: "izplashtane", suma_eur: 20 }]).zaIzplashtane).toBe(0);
  });
});

describe("статус", () => {
  const b = { sastoyanie: "priet" as const, stage: "lead", followup_status: null, predstoyashta: null, minala: false };
  it("върви по пътя на сделката", () => {
    expect(statusNa(b)).toBe("chaka");
    expect(statusNa({ ...b, stage: "contacted" })).toBe("govorihme");
    expect(statusNa({ ...b, followup_status: "needs_call" })).toBe("chaka");
    expect(statusNa({ ...b, minala: true })).toBe("mina_sreshta");
    expect(statusNa({ ...b, minala: true, predstoyashta: "2026-12-28T12:00:00Z" })).toBe("sreshta");
    expect(statusNa({ ...b, stage: "offer_sent", minala: true })).toBe("oferta");
    expect(statusNa({ ...b, stage: "won", followup_status: "not_interested" })).toBe("zatvoren");
    expect(statusNa({ ...b, stage: "lost" })).toBe("otkaz");
    expect(statusNa({ ...b, followup_status: "not_interested" })).toBe("otkaz");
    expect(statusNa({ ...b, stage: "won", sastoyanie: "dublikat" })).toBe("dublikat");
  });
  it("датата на срещата е по София", () => {
    expect(statusTekst("sreshta", "2026-12-28T23:30:00Z")).toBe("📅 Записана среща 29.12");
  });
});

describe("линкът", () => {
  it("кодът е 6 до 10 малки букви и цифри", () => {
    expect(validenKod(kodOtBaitove(new Uint8Array([0, 255, 31, 32, 7, 9, 200])))).toBe(true);
    for (const x of ["ABCDEF", "abc", "abcdefghijk", "abc-def", "", null, "../../x"]) expect(validenKod(x)).toBe(false);
  });
  const v = { afiliatVklyuchen: true, afiliatPhoneKey: "888111222", kontaktPhoneKey: "888333444", novKarton: true, imaZapis: false };
  it("нов картон се приема, завареният е дубликат", () => {
    expect(reshiLink(v)).toBe("priet");
    expect(reshiLink({ ...v, novKarton: false })).toBe("dublikat");
  });
  it("самопрепоръка, спрян профил и вече записан: нищо", () => {
    expect(reshiLink({ ...v, kontaktPhoneKey: "888111222" })).toBe("nishto");
    expect(reshiLink({ ...v, afiliatVklyuchen: false })).toBe("nishto");
    expect(reshiLink({ ...v, imaZapis: true })).toBe("nishto");
    expect(reshiLink({ ...v, novKarton: false, imaZapis: true })).toBe("nishto");
  });
});

describe("лични данни", () => {
  const k = { person: "Иван Петров", company: "Фирма ООД", phone: "+359888123456", city: "Русе", industry: "строител", belezhka: "тайна" };
  it("през линк се вижда само „Иван П.“", () => {
    const d = vidimiDanni({ ...k, kak: "link" });
    expect(d).toEqual({ ime: "Иван П.", firma: null, telefon: null, grad: null, deynost: null, belezhka: null });
    expect(JSON.stringify(d)).not.toMatch(/Петров|888|Фирма|тайна/);
  });
  it("записаният от него е както го е въвел", () => {
    expect(vidimiDanni({ ...k, kak: "forma" }).telefon).toBe("+359888123456");
  });
  it("имейл или телефон вместо име не изтича", () => {
    expect(kratkoIme("ivan@abv.bg")).toBe("Клиент");
    expect(kratkoIme("0888123456")).toBe("Клиент");
    expect(kratkoIme(null)).toBe("Клиент");
  });
});

describe("датите", () => {
  const now = new Date("2026-12-22T23:00:00Z"); // 23.12 в София
  it("закрила 90 дни", () => expect(zakrilaDo(now)).toBe("2027-03-23"));
  it("разговорът не е в бъдещето", () => {
    expect(govoriliNa("2026-12-20", now)).toBe("2026-12-20");
    expect(govoriliNa("2027-01-20", now)).toBe("2026-12-23");
    expect(govoriliNa("глупост", now)).toBe("2026-12-23");
  });
});

describe("закрилата 90 дни в сметката", () => {
  const vhod = (x: Partial<SdelkaVhod>) => s("1", { baza_eur: null, deal_value_eur: 1800, spechelen_na: "2026-06-01T10:00:00Z", ...x });
  it("спечелен след срока: сумата се уточнява и не влиза в „За изплащане“", () => {
    const k = komisioni([vhod({ zakrila_do: "2026-04-01" })]);
    expect(k.get("1")).toMatchObject({ nomer: 1, suma: null, sledZakrila: true });
    expect(smetkaNa(k.values(), [])).toMatchObject({ nachisleno: 0, zaIzplashtane: 0, utochnyavat: 1 });
  });
  it("спечелен в срока (и в последния му ден) се начислява", () => {
    expect(komisioni([vhod({ zakrila_do: "2026-06-01" })]).get("1")?.suma).toBe(150);
    expect(komisioni([vhod({ zakrila_do: null })]).get("1")?.suma).toBe(150);
  });
  it("ръчната база значи, че Ивайло е решил", () => {
    expect(sledZakrilata({ baza_eur: 1000, spechelen_na: "2026-06-01T10:00:00Z", zakrila_do: "2026-04-01" })).toBe(false);
    expect(komisioni([vhod({ zakrila_do: "2026-04-01", baza_eur: 1000 })]).get("1")?.suma).toBe(100);
    expect(komisioni([vhod({ zakrila_do: "2026-04-01", baza_eur: 0 })]).get("1")?.suma).toBe(0);
  });
});

describe("роботи и хора пред /r/<код>", () => {
  it("прегледите на линкове и роботите не взимат бисквитка", () => {
    for (const ua of [null, "", "facebookexternalhit/1.1", "WhatsApp/2.23.20 A", "TelegramBot (like TwitterBot)", "LinkedInBot/1.0", "Slackbot-LinkExpanding 1.0", "Mozilla/5.0 (compatible; Discordbot/2.0)", "SkypeUriPreview Preview/0.5", "Pinterest/0.2 (+https://www.pinterest.com/bot.html)", "curl/8.4.0"]) {
      expect(eRobot(ua)).toBe(true);
    }
  });
  it("вградените браузъри на приложенията са хора", () => {
    for (const ua of [
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [LinkedInApp]/9.29.1",
      "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/440.0.0.0;]",
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 310.0.0.0",
      "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36 [Pinterest/Android]",
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15",
    ]) {
      expect(eRobot(ua)).toBe(false);
    }
  });
});

describe("бележки за бизнеса", () => {
  const a = { id: "11111111-1111-4111-8111-111111111111", full_name: " Мария Колева ", city: "Русе", phone: "+359888123456" };
  const id = "22222222-2222-4222-8222-222222222222";
  it("текстът се чисти: краища, празни редове, дължина", () => {
    expect(chistaBelezhka("  6 души са.  \r\n\r\n\r\n\r\nРешава собственикът.  \n")).toBe("6 души са.\n\nРешава собственикът.");
    expect(chistaBelezhka(null)).toBe("");
    expect(chistaBelezhka("а".repeat(MAX_BELEZHKA + 50))).toHaveLength(MAX_BELEZHKA);
  });
  it("без текст и без снимка не минава; със снимка минава и празна", () => {
    expect(belezhkaGreshka("")).toBeTruthy();
    expect(belezhkaGreshka("ок")).toBeTruthy();
    expect(belezhkaGreshka("12345 67890")).toBeTruthy();
    expect(belezhkaGreshka("Имат 2 обекта в Русе.")).toBeNull();
    expect(belezhkaGreshka("", 1)).toBeNull();
    expect(belezhkaGreshka("ок", 2)).toBeNull();
  });
  it("в картона влиза с името на афилиейта и текста, без да се брои за работа на екипа", () => {
    const r = belezhkaAktivnost(a, { id, tekst: "Имат 2 обекта.", created_at: "2026-12-26T10:00:00Z" });
    expect(r.title).toBe("📝 Бележка за бизнеса от афилиейт Мария Колева (Русе)");
    expect(r.body).toBe("Имат 2 обекта.");
    expect(r.created_by).toBe("Афилиейт Мария Колева");
    expect(r.occurred_at).toBe("2026-12-26T10:00:00Z");
    expect(r.metadata).toMatchObject({ kind: "belezhka", note: "Имат 2 обекта.", belezhka_id: id, afiliat_id: a.id });
    expect(r.metadata.url).toBeUndefined();
  });
  it("със снимки: броят е в текста, а линкът към тях е в metadata.url", () => {
    const r = belezhkaAktivnost({ ...a, city: null }, { id, tekst: "", snimki: 3 });
    expect(r.title).toBe("📝 Бележка за бизнеса от афилиейт Мария Колева");
    expect(r.body).toBe("📎 3 снимки");
    expect(r.metadata).toMatchObject({ snimki: 3, url: snimkiUrl(id), note: "📎 3 снимки" });
    expect(belezhkaAktivnost(a, { id, tekst: "Вижте менюто.", snimki: 1 }).body).toBe("Вижте менюто.\n📎 1 снимка");
  });
});

describe("снимки към бележката", () => {
  const u = "33333333-3333-4333-8333-333333333333";
  it("само JPG, PNG и WebP до 8 MB", () => {
    expect(snimkaGreshka("image/jpeg", 500_000)).toBeNull();
    expect(snimkaGreshka("image/png", MAX_SNIMKA_BAITA)).toBeNull();
    expect(snimkaGreshka("image/webp", MAX_SNIMKA_BAITA + 1)).toBeTruthy();
    expect(snimkaGreshka("image/heic", 1000)).toBeTruthy();
    expect(snimkaGreshka("application/pdf", 1000)).toBeTruthy();
    expect(snimkaGreshka("image/svg+xml", 1000)).toBeTruthy();
    expect(snimkaGreshka("", 1000)).toBeTruthy();
    expect(snimkaGreshka("image/jpeg", 0)).toBeTruthy();
    expect(snimkaGreshka("image/jpeg", Number.NaN)).toBeTruthy();
  });
  it("пътят е афилиейт/клиент/снимка и не приема чужди части", () => {
    expect(snimkaPat(u, u, u, "image/png")).toBe(`${u}/${u}/${u}.png`);
    expect(snimkaPat(u, u, u, "image/jpeg")).toMatch(/\.jpg$/);
    expect(snimkaPat("../x", u, u, "image/png")).toBeNull();
    expect(snimkaPat(u, u, `${u}/../../a`, "image/png")).toBeNull();
    expect(snimkaPat(u, u, u, "text/html")).toBeNull();
  });
  it("uuid и броят с думи", () => {
    expect(eUuid(u)).toBe(true);
    expect(eUuid(`${u} `)).toBe(false);
    expect(eUuid(null)).toBe(false);
    expect(broiSnimki(1)).toBe("1 снимка");
    expect(broiSnimki(4)).toBe("4 снимки");
  });
});

describe("линкът към снимките в картона", () => {
  const id = "22222222-2222-4222-8222-222222222222";
  it("само наш адрес и само от бележка на афилиейт", () => {
    expect(afiliatSnimkiLink({ kind: "belezhka", url: snimkiUrl(id) })).toBe(snimkiUrl(id));
    expect(afiliatSnimkiLink({ kind: "belezhka", url: `${snimkiUrl(id)}/../x` })).toBeNull();
    expect(afiliatSnimkiLink({ kind: "belezhka", url: "javascript:alert(1)" })).toBeNull();
    expect(afiliatSnimkiLink({ kind: "drugo", url: snimkiUrl(id) })).toBeNull();
    expect(afiliatSnimkiLink(null)).toBeNull();
  });
  it("бележка със снимки от belezhkaAktivnost дава минаващ линк", () => {
    const r = belezhkaAktivnost({ id, full_name: "Мария", city: null, phone: "+359888123456" }, { id, tekst: "", snimki: 2 });
    expect(afiliatSnimkiLink(r.metadata)).toBe(snimkiUrl(id));
  });
});
