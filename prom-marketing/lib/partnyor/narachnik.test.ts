// @vitest-environment node
import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import path from "node:path";
import { PAKETI, PODDRAZHKA_MESECHNO, TAKSA_MARKETING, USLUGI } from "@/lib/site/targovci";
import * as N from "./narachnik";
import { VERTICAL_ORDER } from "@/app/demo/verticals";
import { readFileSync } from "node:fs";
import { DOGOVOR_VIDOVE, dogovorChlenove, eDogovorVid, vidZaUsluga, type DogovorVid } from "./tekstove";

const ROOT = path.resolve(__dirname, "../..");

/** Всички текстове на наръчника в един низ, за проверките на думите. */
function vsichkiTekstove(): string {
  const parts: string[] = [N.NARACHNIK_UVOD, N.KATALOG_UVOD, N.SISTEMI_UVOD, N.RITAM, N.PRAVILO_3, N.DEMOTA_UVOD];
  for (const q of N.VAPROSI_NUZHDA) parts.push(q.pitai, q.znak, q.predlagash);
  for (const a of N.AVTOMATIZACII) parts.push(N.cenaZaKatalog(a));
  for (const u of USLUGI) parts.push(N.imeNaUsluga(u), N.zaPartnyor(u.kakvo), N.zaPartnyor(u.zaKogo));
  for (const s of [...N.PARVA_SEDMICA, ...N.NAMIRANE, ...N.PROCES, ...N.NOMER_IME]) parts.push(s.zaglavie, s.tekst);
  for (const s of N.SKRIPTOVE) parts.push(s.zaglavie, s.koga, ...s.redove);
  for (const a of N.AVTOMATIZACII) parts.push(a.ime, a.kakvo, a.zaKogo, a.kazva, a.vapros);
  for (const b of N.BRANSHOVE) parts.push(b.bransh, b.bolka, b.predlagash);
  for (const q of N.SISTEMI_VAPROSI) parts.push(q.v, q.o);
  for (const k of N.KOI_VARIANT) parts.push(k.koga, k.predlagash);
  for (const u of PAKETI) parts.push(u.kakvo, u.zaKogo, u.obuchenie ?? "", u.sledTova ?? "", ...(u.niva ?? []).map((n) => n.koga));
  parts.push(N.SAOBSHTENIE_VARIANT_2);
  return parts.join("\n");
}

describe("наръчникът на партньора", () => {
  const t = vsichkiTekstove();

  it("без имена от екипа: за партньора има само Ивайло", () => {
    expect(t).not.toMatch(/Георги|Жоро|Джордж|Теодор|Тео(?![а-я])|Рей(?![а-я])|Сезер|Даниел|Дани(?![а-я])|Ресан/);
  });

  it("без дълго тире, без обещания и без „Petev.ai“ в текста", () => {
    expect(t).not.toMatch(/—/);
    expect(t).not.toMatch(/гарантира|№ ?1|100 ?%/i);
    expect(t).not.toMatch(/Petev\.ai/);
    expect(t).not.toMatch(/да се чуем/i);
  });

  it("цените са само от USLUGI (по id) и всяко id съществува", () => {
    const ids = new Set(USLUGI.map((u) => u.id));
    for (const a of N.AVTOMATIZACII) {
      if (a.cena !== null) expect(ids.has(a.cena), `${a.id} → ${a.cena}`).toBe(true);
    }
    // В текстовете на каталога няма числа с евро: цената идва от USLUGI.
    expect(N.AVTOMATIZACII.map((a) => a.kakvo).join(" ")).not.toMatch(/€|евро/);
  });

  it("демотата са само общите браншови страници, които ги има", () => {
    for (const [id, d] of Object.entries(N.DEMOTA)) {
      expect(d.pat, id).toMatch(/^\/demo\/[a-z0-9]+$/);
      expect(existsSync(path.join(ROOT, "app", d.pat, "page.tsx")), d.pat).toBe(true);
    }
    for (const a of N.AVTOMATIZACII) for (const d of a.demo) expect(d in N.DEMOTA).toBe(true);
    for (const b of N.BRANSHOVE) if (b.demo) expect(b.demo in N.DEMOTA).toBe(true);
    expect(N.demoUrl("hotel", "kamelia")).toBe("https://promarketing.pw/t/kamelia/demo/hotel");
  });

  it("каталогът и въпросите са пълни", () => {
    expect(N.AVTOMATIZACII.length).toBeGreaterThanOrEqual(15);
    expect(new Set(N.AVTOMATIZACII.map((a) => a.id)).size).toBe(N.AVTOMATIZACII.length);
    expect(N.BRANSHOVE.length).toBeGreaterThanOrEqual(12);
    expect(N.SISTEMI_VAPROSI.length).toBeGreaterThanOrEqual(12);
    expect(N.SKRIPTOVE.map((s) => s.id)).toEqual(["obazhdane", "na-zhivo", "viber-sled", "vrashtane"]);
  });

  it("готовите за копиране текстове нямат празни места [..]", () => {
    for (const s of N.SKRIPTOVE.filter((x) => x.zaKopirane)) expect(s.redove.join(" "), s.id).not.toMatch(/\[/);
  });

  it("демотата към партньора са неговата версия (/t/<slug>/demo/<бранш>) и маршрутът ги поддържа всичките", () => {
    const marshrut = readFileSync(path.join(ROOT, "app/t/[slug]/demo/[bransh]/page.tsx"), "utf8");
    for (const id of Object.keys(N.DEMOTA) as N.DemoId[]) {
      const b = N.demoBransh(id);
      expect(N.demoUrl(id, "kamelia"), id).toMatch(/^https:\/\/promarketing\.pw\/t\/kamelia\/demo\/[a-z0-9]+$/);
      expect((VERTICAL_ORDER as string[]).includes(b) || (b === "protokol" && /PROTOKOL = "protokol"/.test(marshrut)), b).toBe(true);
      const s = N.demoSaobshtenie(id, "kamelia");
      expect(s).toContain(N.demoUrl(id, "kamelia"));
      expect(s).not.toMatch(/\[|да се чуем|—/);
    }
    expect(N.DEMOTA_UVOD).toMatch(/звънят на теб/);
  });

  it("версията на партньора няма пътя към екипа: /booking и /model са само без kontakt", () => {
    const marshrut = readFileSync(path.join(ROOT, "app/t/[slug]/demo/[bransh]/page.tsx"), "utf8");
    expect(marshrut).not.toMatch(/\/booking|\/model|DemoViewTracker|@\/lib\/team/);
    const vd = readFileSync(path.join(ROOT, "app/demo/vertical-demo.tsx"), "utf8");
    expect(vd).toMatch(/kontakt \? \(\n\s*<a className="vd-back" href=\{vitrinaNaKontakt/);
    expect(vd).toMatch(/kontakt \? \(\n\s*<div className="vd-cta-row">\n\s*<a className="vd-cta" href=\{`tel:/);
    const ksr = readFileSync(path.join(ROOT, "app/demo/protokol/_ui/KakShteRaboti.tsx"), "utf8");
    expect(ksr).toMatch(/kontakt \? \(/);
  });

  it("цената в каталога: стартовият пакет или по оферта, все от 2 500 € без ДДС", () => {
    expect(N.cenaZaKatalog({ id: "telefon", cena: "start" })).toBe("В стартовия пакет, от 2 500 € без ДДС.");
    expect(N.cenaZaKatalog({ id: "sait", cena: "oshte" })).toBe("По оферта, от 2 500 € без ДДС.");
    expect(N.cenaZaKatalog({ id: "x", cena: null })).toBe("По оферта, след разговор с Ивайло.");
    expect(N.zaPartnyor("софтуерът Petev.ai — нещо")).toBe("софтуерът petevai.com, нещо");
    // Каталогът: автоматизациите са в стартовия пакет, сайтът и приложението са „след това“.
    const po = Object.fromEntries(N.AVTOMATIZACII.map((a) => [a.id, a.cena]));
    expect(po.sait).toBe("oshte");
    expect(po.prilozhenie).toBe("oshte");
    expect(po.marketing).toBe("marketing");
    expect(N.AVTOMATIZACII.filter((a) => a.cena === "start").length).toBeGreaterThanOrEqual(8);
  });

  it("2-та варианта започват от една и съща сума, а маркетингът има и месечна такса (24.12.2026)", () => {
    const start = USLUGI.find((u) => u.id === "start")!;
    const mk = USLUGI.find((u) => u.id === "marketing")!;
    expect(mk.niva?.map((n) => n.suma)).toEqual(start.niva?.map((n) => n.suma));
    expect([mk.minimum, mk.srok, mk.plashtane]).toEqual([start.minimum, start.srok, start.plashtane]);
    expect([start.mesechno, mk.mesechno]).toEqual([PODDRAZHKA_MESECHNO, TAKSA_MARKETING]);
    expect([PODDRAZHKA_MESECHNO, TAKSA_MARKETING]).toEqual([50, 1800]);
    expect(mk.sledTova).not.toBe(start.sledTova);
    expect(N.KOI_VARIANT.map((k) => k.predlagash).join(" ")).toMatch(/Започват от една и съща сума\. При „Маркетинг с AI“ после има такса 1 800 € на месец\./);
    expect(N.PROCES.find((s) => s.zaglavie.includes("Твоите проценти"))!.tekst).toMatch(/10 %, това са 180 € на месец/);
    expect(mk.obuchenie).toMatch(/Уроци всяка седмица няма/);
    // Готовото съобщение към клиента: на „Вие“, с подписа, без наши стари цени и без линк към екипа.
    expect(N.SAOBSHTENIE_VARIANT_2).toMatch(/Вие/);
    expect(N.SAOBSHTENIE_VARIANT_2).toMatch(/🌐 promarketing\.pw$/);
    expect(N.SAOBSHTENIE_VARIANT_2).not.toMatch(/booking|petevai|€/);
    expect(vidZaUsluga("marketing")).toBe("marketing");
    expect(N.cenaZaKatalog({ id: "marketing", cena: "marketing" })).toBe("В стартовия пакет „Маркетинг с AI“, от 2 500 € без ДДС и 1 800 € на месец.");
  });

  it("⛔ няма стари цени и продукти, които вече не продаваме", () => {
    expect(t).not.toMatch(/самообучение|Ели|абонамент за AI асистент|4 500|4 900|7 900|480|199/);
    expect(t).not.toMatch(/(^|[^\d ])500 €/m);
  });
});

describe("бързите договори", () => {
  const v = { firma: "Тест ЕООД", eik: "123", mol: "Иван", adres: "Русе", email: "", telefon: "", usluga: "Сайт", suma: "1 500", vid: "" };

  it("всяка услуга от USLUGI е в точно един вид договор", () => {
    for (const u of USLUGI) {
      const vidove = (Object.keys(DOGOVOR_VIDOVE) as DogovorVid[]).filter((k) => DOGOVOR_VIDOVE[k].uslugi.includes(u.id));
      expect(vidove, u.id).toHaveLength(1);
      expect(vidZaUsluga(u.id)).toBe(vidove[0]);
    }
    expect(vidZaUsluga("nyama-takava")).toBe("izrabotka");
    expect(vidZaUsluga(null)).toBe("izrabotka");
  });

  it("членовете са номерирани и носят данните", () => {
    for (const vid of Object.keys(DOGOVOR_VIDOVE) as DogovorVid[]) {
      const ch = dogovorChlenove(v, vid);
      expect(ch.length).toBeGreaterThanOrEqual(7);
      ch.forEach((c, i) => expect(c.zaglavie.startsWith(`${i + 1}. `)).toBe(true));
      const t = ch.map((c) => c.tekst).join(" ");
      expect(t).toContain("Сайт");
      expect(t).toContain("1 500");
      expect(t).toMatch(/GDPR/);
      expect(t).toMatch(/предварително/);
    }
  });

  it("видът си има своите членове", () => {
    const tekst = (vid: DogovorVid) => dogovorChlenove(v, vid).map((c) => c.zaglavie + " " + c.tekst).join(" ");
    expect(tekst("abonament")).toMatch(/30 дни/);
    expect(tekst("abonament")).toMatch(/Рекламният бюджет/);
    expect(tekst("obuchenie")).toMatch(/конкретен резултат не се обещава/);
    expect(tekst("izrabotka")).toMatch(/Приемане/);
    expect(tekst("izrabotka")).toMatch(/поне 12 месеца/);
    for (const vid of Object.keys(DOGOVOR_VIDOVE) as DogovorVid[]) {
      expect(tekst(vid), vid).toMatch(/Отговорност/);
      expect(tekst(vid), vid).toMatch(/Забава на плащане/);
      expect(tekst(vid), vid).toMatch(/чл\. 28/);
      expect(tekst(vid), vid).toMatch(/[Пп]рекратяване/);
    }
  });

  it("договорът за маркетинга е инсталация и месечна такса 1 800, без поддръжката от 50 евро (24.12.2026)", () => {
    const dogovor = (id: string) => dogovorChlenove({ ...v, suma: "2 500", usluga: N.imeNaUsluga(USLUGI.find((u) => u.id === id)!) }, vidZaUsluga(id));
    const mk = dogovor("marketing");
    const taksa = mk.find((c) => c.zaglavie.includes("Месечна такса"));
    expect(taksa?.tekst).toContain("месечна такса 1 800 евро без ДДС");
    expect(taksa?.tekst).toMatch(/Рекламният бюджет се плаща от Възложителя/);
    expect(mk.find((c) => c.zaglavie.includes("Цена"))?.tekst).toBe("Цената на инсталацията е 2 500 евро без ДДС. ДДС се начислява по закон.");
    expect(mk.map((c) => c.zaglavie + " " + c.tekst).join(" ")).not.toMatch(/месечна такса 50 евро|[Пп]оддръжка/);
    // началото и срокът не се измислят: стоят в офертата; таксата има изход с предизвестие
    expect(taksa?.tekst).toMatch(/Началото на таксата и минималният срок, ако има такъв, са според офертата/);
    expect(taksa?.tekst).toMatch(/писмено предизвестие от 30 дни/);
    expect(taksa?.tekst).not.toMatch(/След приемането/);
    expect(vidZaUsluga("marketing")).toBe("marketing");
    expect(DOGOVOR_VIDOVE.marketing.zaglavie).toBe("ДОГОВОР ЗА ИНСТАЛАЦИЯ И МЕСЕЧЕН МАРКЕТИНГ");
    expect(DOGOVOR_VIDOVE.izrabotka.uslugi).toEqual(["start", "oshte"]);
    // празен договор за маркетинг (без искане за проформа) също е с таксата, не с поддръжката
    const prazenMk = dogovorChlenove({ ...v, usluga: "", suma: "" }, "marketing").map((c) => c.zaglavie + " " + c.tekst).join(" ");
    expect(prazenMk).toContain("месечна такса 1 800 евро без ДДС");
    expect(prazenMk).not.toMatch(/месечна такса 50 евро/);
    for (const id of ["start", "oshte"]) {
      const t = dogovor(id).map((c) => c.zaglavie + " " + c.tekst).join(" ");
      expect(t, id).toMatch(/Поддръжка .*месечна такса 50 евро без ДДС/);
      expect(t, id).toContain("Цената е 2 500 евро без ДДС.");
      expect(t, id).not.toMatch(/Месечна такса|1 800/);
    }
  });

  it("празните полета остават за попълване", () => {
    const prazno = { firma: "", eik: "", mol: "", adres: "", email: "", telefon: "", usluga: "", suma: "", vid: "" };
    const t = dogovorChlenove(prazno).map((c) => c.tekst).join(" ");
    expect(t).toMatch(/_{10,}/);
    expect(t).toMatch(/Stripe/);
  });

  it("eDogovorVid пуска само известните видове", () => {
    expect(eDogovorVid("abonament")).toBe(true);
    expect(eDogovorVid("<script>")).toBe(false);
    expect(eDogovorVid(undefined)).toBe(false);
    expect(eDogovorVid("constructor")).toBe(false);
    expect(eDogovorVid("__proto__")).toBe(false);
    expect(eDogovorVid("toString")).toBe(false);
  });
});
