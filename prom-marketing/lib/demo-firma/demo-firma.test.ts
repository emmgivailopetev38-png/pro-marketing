import { describe, expect, it } from "vitest";
import { ZAPITVANIYA, GRAFIK_DNES, SROKOVE, zapisani } from "./advokat";
import { FIRMI, izgledZa, linkZapisvane, namiFirma } from "./firmi";
import { LICA, REDA_LICA, namiChip } from "./lica";
import { ARTIKULI, KOLICHKI, NOSHTNI_VAPROSI, PORACHKI } from "./magazin";
import { BEZ_DOKUMENTI, VAPROSI_KLIENTI, VSICHKI_FIRMI } from "./schetovodstvo";
import { datum, ddsSrok, dniDo, mesecDokumenti, slovoDni } from "./vreme";

const DNES = new Date(2026, 11, 10);
const PREDI = { uauGotovo: false };
const SLED = { uauGotovo: true };

describe("slug → фирма", () => {
  it("познатите примерни slug-ове дават фирмата и лицето ѝ", () => {
    expect(namiFirma("test-schetovodstvo")?.bransh).toBe("schetovodstvo");
    expect(namiFirma("test-magazin")?.bransh).toBe("magazin");
    expect(namiFirma("test-advokat")?.bransh).toBe("advokat");
    expect(izgledZa("test-advokat").nachalnoLice).toBe("advokat");
  });

  it("главни букви и кодиране в адреса не пречат", () => {
    expect(namiFirma("TEST-Magazin")?.slug).toBe("test-magazin");
    expect(namiFirma("test%2Dmagazin")?.slug).toBe("test-magazin");
  });

  it("непознат или странен slug → общият вид, без грешка", () => {
    for (const s of ["nyama-takava", "", undefined, null, "<script>", "%E0%A4%A", "a/b", "x".repeat(200)]) {
      const iz = izgledZa(s);
      expect(iz.firma).toBeNull();
      expect(iz.nachalnoLice).toBe("schetovodstvo");
    }
  });

  it("името никога не идва от адреса", () => {
    const iz = izgledZa("ivan-ivanov-eood");
    expect(iz.firma).toBeNull();
    for (const f of FIRMI) expect(f.ime.toLowerCase()).not.toContain(f.slug);
    const otAdresa = "Измамна Фирма";
    expect(namiFirma(otAdresa)).toBeNull();
  });

  it("линкът за записване: общ и личен", () => {
    expect(linkZapisvane(null)).toBe("/booking?utm_source=demo-firma");
    expect(linkZapisvane(namiFirma("test-magazin"))).toBe("/booking?utm_source=demo-firma&k=test-magazin");
  });
});

describe("всяко лице има всички екрани", () => {
  for (const b of REDA_LICA) {
    const l = LICA[b];
    it(b, () => {
      expect(l.bransh).toBe(b);
      expect(l.otchet(PREDI, DNES).length).toBeGreaterThanOrEqual(4);
      const sab = l.uau.sabitiya("Фирма", "Град");
      expect(sab.length).toBeGreaterThanOrEqual(2);
      expect(sab[0].ot).toBe("klient");
      expect(sab.at(-1)?.ot).not.toBe(undefined);
      expect(l.uau.rezultat(DNES, "Град").length).toBeGreaterThanOrEqual(4);
      expect(l.napomnyaniya.varianti("Фирма", PREDI, DNES)).toHaveLength(2);
      expect(l.vaprosi.chipove.length).toBeGreaterThanOrEqual(2);
      expect(l.vaprosi.chipove.some((c) => c.predava)).toBe(true);
      expect(l.roli.roli).toHaveLength(3);
      expect(l.poluchavate).toHaveLength(5);
    });

    it(`${b}: часовете в „уау“ лентата вървят напред`, () => {
      const chasove = l.uau.sabitiya("Фирма", "Град").map((s) => s.chas);
      expect([...chasove].sort()).toEqual(chasove);
    });

    it(`${b}: всеки чип отговаря на собствения си текст`, () => {
      for (const c of l.vaprosi.chipove) expect(namiChip(l, c.vapros)).toBe(c);
      expect(namiChip(l, "qwerty")).toBeNull();
    });
  }
});

describe("числата в отчета = сборовете от масивите", () => {
  it("счетоводство, преди и след „уау“", () => {
    const predi = LICA.schetovodstvo.otchet(PREDI, DNES).map((r) => r.tekst);
    const pratili = VSICHKI_FIRMI - BEZ_DOKUMENTI.length;
    expect(predi[0]).toBe(`Документи за месеца: ${pratili} от ${VSICHKI_FIRMI} фирми`);
    expect(predi[1]).toBe(`Напомнено на ${BEZ_DOKUMENTI.length}`);
    expect(predi[2]).toBe("ДДС до 14 декември: 4 дни");
    const otg = VAPROSI_KLIENTI.filter((v) => v.otgovoren).length;
    expect(predi[3]).toBe(`Въпроси от клиенти: ${VAPROSI_KLIENTI.length} (отговорени ${otg})`);
    const sled = LICA.schetovodstvo.otchet(SLED, DNES).map((r) => r.tekst);
    expect(sled[0]).toBe(`Документи за месеца: ${pratili + 1} от ${VSICHKI_FIRMI} фирми`);
    expect(LICA.schetovodstvo.napomnyaniya.spisak?.(SLED)).toHaveLength(BEZ_DOKUMENTI.length - 1);
  });

  it("магазин", () => {
    const r = LICA.magazin.otchet(PREDI, DNES).map((x) => x.tekst);
    expect(r[0]).toBe(`Нови поръчки: ${PORACHKI.length}`);
    expect(r[1]).toBe(`Пратени: ${PORACHKI.filter((p) => p.pratena).length}`);
    expect(r[2]).toContain(`${NOSHTNI_VAPROSI.length} (отговорени ${NOSHTNI_VAPROSI.length})`);
    expect(r[3]).toBe(`Свършва: ${ARTIKULI.filter((a) => a.nalichnost <= a.prag).length} артикула`);
    expect(r[4]).toBe(`Изоставени колички: ${KOLICHKI.length} (напомнено на ${KOLICHKI.length})`);
    expect([...NOSHTNI_VAPROSI.map((v) => v.chas)].sort()).toEqual(NOSHTNI_VAPROSI.map((v) => v.chas));
  });

  it("адвокат, преди и след „уау“", () => {
    const r = LICA.advokat.otchet(PREDI, DNES).map((x) => x.tekst);
    expect(r[0]).toBe(`Запитвания след 18:00: ${ZAPITVANIYA.length} (отговорени ${ZAPITVANIYA.length})`);
    expect(r[1]).toBe(`Записани консултации: ${zapisani(PREDI)}`);
    expect(zapisani(SLED)).toBe(zapisani(PREDI) + 1);
    expect(LICA.advokat.otchet(SLED, DNES)[1].tekst).toBe(`Записани консултации: ${zapisani(SLED)}`);
    const zas = GRAFIK_DNES.filter((g) => g.vid === "zasedanie").length;
    expect(r[2]).toBe(`Днес: ${zas} заседания, ${GRAFIK_DNES.length - zas} срещи`);
    expect(r[3]).toBe(`Срокове тази седмица: ${SROKOVE.filter((s) => s.tazySedmica).length}`);
    expect([...GRAFIK_DNES.map((g) => g.chas)].sort()).toEqual(GRAFIK_DNES.map((g) => g.chas));
  });
});

describe("датите", () => {
  it("срокът за ДДС е следващото 14-о", () => {
    expect(datum(ddsSrok(new Date(2026, 11, 14)))).toBe("14.12.2026");
    expect(datum(ddsSrok(new Date(2026, 11, 15)))).toBe("14.01.2027");
    expect(dniDo(new Date(2026, 11, 15), ddsSrok(new Date(2026, 11, 15)))).toBe(30);
    expect(mesecDokumenti(new Date(2026, 11, 15)).ime).toBe("декември");
    expect(mesecDokumenti(new Date(2026, 11, 10)).ime).toBe("ноември");
    // фактурата не е с бъдеща дата; срокът се мести, когато 14-о е почивен ден
    expect(mesecDokumenti(new Date(2026, 11, 15)).den28).toBe("14.12.2026");
    expect(mesecDokumenti(new Date(2026, 11, 10)).den28).toBe("28.11.2026");
    expect(datum(ddsSrok(new Date(2027, 1, 1)))).toBe("15.02.2027");
    expect(datum(ddsSrok(new Date(2027, 1, 15)))).toBe("15.02.2027");
    expect(datum(ddsSrok(new Date(2027, 1, 16)))).toBe("15.03.2027");
    // на самия ден на срока пише „днес“, не „0 дни“
    expect(slovoDni(dniDo(new Date(2026, 11, 14), ddsSrok(new Date(2026, 11, 14))))).toBe("днес");
    expect(slovoDni(dniDo(new Date(2027, 1, 15), ddsSrok(new Date(2027, 1, 15))))).toBe("днес");
    expect(slovoDni(dniDo(new Date(2027, 1, 14), ddsSrok(new Date(2027, 1, 14))))).toBe("1 ден");
  });
});

describe("текстът", () => {
  const vsichko = REDA_LICA.map((b) => {
    const l = LICA[b];
    return JSON.stringify(l) +
      l.otchet(SLED, DNES).map((r) => r.tekst).join() +
      l.uau.sabitiya("Ф", "Г").map((s) => s.tekst).join() +
      JSON.stringify(l.uau.rezultat(DNES, "Г")) +
      JSON.stringify(l.napomnyaniya.varianti("Ф", SLED, DNES)) +
      l.vaprosi.chipove.map((c) => c.otgovor(SLED, DNES)).join();
  }).join("\n");

  it("няма забранени думи и знаци", () => {
    for (const z of ["—", "€", "лв", "оферта", "на живо", "гледат", "гарантира", "Petev.ai", "Тео "]) {
      expect(vsichko).not.toContain(z);
    }
  });

  it("редът за данните е честен и го има при трите лица", () => {
    expect(vsichko).not.toContain("остават при Вас");
    for (const l of Object.values(LICA)) expect(l.doverie).toContain("Данните на клиентите Ви са Ваши");
  });
});
