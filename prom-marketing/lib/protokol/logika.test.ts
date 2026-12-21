import { describe, it, expect } from "vitest";
import { createHash } from "node:crypto";
import { FIRMI, OBSHTA_FIRMA, nameriFirma, protokolEtiket, sobstvenoIme, type Obekt } from "./firmi";
import {
  broiZadalzhitelni,
  dnesSofia,
  dniDo,
  formatDatumChas,
  formatNomer,
  icsSgani,
  imeNaFail,
  izgradiIcs,
  izgradiIzgled,
  kanonichenTekst,
  kratakUA,
  lipsvashtiPoletaObekt,
  lipsvashtiProverki,
  markirovka,
  mesecGodina,
  prazniProverki,
  razdeliUdebeleno,
  sha256Hex,
  sledvashtNomer,
  sledvashtoObsluzhvane,
  stabilenJson,
  vsichkoIzpravno,
  type ObektDanni,
  type ProtokolSadarzhanie,
  type ProtokolZapis,
} from "./logika";
import { PROVERKI } from "./sadarzhanie";

const tisoft = FIRMI.tisoft;

function obektDanni(o: Obekt): ObektDanni {
  const { vazli, ...danni } = o;
  void vazli;
  return danni;
}
const obekt = tisoft.obekti[1]; // Търговски обект — с пожарогасителна система

function sadarzhanie(promeni: Partial<ProtokolSadarzhanie> = {}): ProtokolSadarzhanie {
  const { vazli, ...danni } = obekt;
  const p = vsichkoIzpravno(prazniProverki(), "3M", { status: null, zabelezhka: "" });
  return {
    firma: "tisoft",
    nomer: 1,
    datum: "2026-12-07",
    vid: "3M",
    obekt: danni,
    proverki: p.proverki,
    pozharogasitelna: p.pozharogasitelna ?? { status: null, zabelezhka: "" },
    vazli,
    sistemataRaboti: "normalno",
    zabelezhki: "",
    sledvashto: "2027-03-07",
    snimka: null,
    tehnik: { id: "tihomir-titev", ime: "Тихомир Титев" },
    podpisalVazlozhitel: "Георги Петров",
    ...promeni,
  };
}

function zapis(s: ProtokolSadarzhanie): ProtokolZapis {
  return {
    versia: 1,
    sadarzhanie: s,
    podpisVazlozhitel: "data:image/png;base64,AAAA",
    podpisIzpalnitel: "data:image/png;base64,BBBB",
    sazdadenNa: "2026-12-07T12:32:15.000Z",
    odit: {
      hash: sha256Hex(kanonichenTekst(s)),
      ustroistvo: "Chrome 131 · Android 14",
      vazlozhitel: { vreme: "2026-12-07T12:31:58.000Z", nachin: "ekran" },
      izpalnitel: { vreme: "2026-12-07T12:32:15.000Z", avtomatichen: true },
    },
  };
}

describe("следващо обслужване", () => {
  it("1М → +1 месец, 3М → +3, ГО → +12", () => {
    expect(sledvashtoObsluzhvane("2026-12-07", "1M")).toBe("2027-01-07");
    expect(sledvashtoObsluzhvane("2026-12-07", "3M")).toBe("2027-03-07");
    expect(sledvashtoObsluzhvane("2026-12-07", "GO")).toBe("2027-12-07");
  });

  it("краят на месеца не прескача в следващия", () => {
    expect(sledvashtoObsluzhvane("2027-01-31", "1M")).toBe("2027-02-28");
    expect(sledvashtoObsluzhvane("2028-01-31", "1M")).toBe("2028-02-29");
    expect(sledvashtoObsluzhvane("2026-11-30", "3M")).toBe("2027-02-28");
    expect(sledvashtoObsluzhvane("2028-02-29", "GO")).toBe("2029-02-28");
  });

  it("месец и година за протокола; невалидна дата → празно", () => {
    expect(mesecGodina("2027-01-07")).toEqual({ mesec: "януари", godina: "2027" });
    expect(sledvashtoObsluzhvane("2026-13-01", "1M")).toBe("");
    expect(dniDo("2027-01-07", "2026-12-07")).toBe(31);
    expect(dniDo("2026-12-01", "2026-12-07")).toBe(-6);
  });

  it("датата и часът са в София, не в зоната на сървъра", () => {
    expect(dnesSofia(new Date("2026-12-07T23:30:00Z"))).toBe("2026-12-08");
    expect(formatDatumChas("2026-12-07T12:32:10Z")).toBe("07.12.2026 в 14:32:10 ч.");
    expect(formatDatumChas("2026-07-01T21:05:00Z")).toBe("02.07.2026 в 00:05:00 ч.");
  });
});

describe("номерът на протокола", () => {
  it("пореден на устройството, с водещи нули", () => {
    expect(sledvashtNomer(null)).toBe(1);
    expect(sledvashtNomer(undefined)).toBe(1);
    expect(sledvashtNomer("повреден")).toBe(1);
    expect(sledvashtNomer(41)).toBe(42);
    expect(sledvashtNomer("7")).toBe(8);
    expect(formatNomer(1)).toBe("0001");
    expect(formatNomer(42)).toBe("0042");
    expect(formatNomer(12345)).toBe("12345");
  });
});

describe("колоните НПр | 1М | 3М | ГО", () => {
  it("✓ и забележка → колоната на вида, НПр → НПр", () => {
    expect(markirovka("ok", "3M")).toEqual({ npr: false, "1M": false, "3M": true, GO: false });
    expect(markirovka("zab", "GO")).toEqual({ npr: false, "1M": false, "3M": false, GO: true });
    expect(markirovka("npr", "1M")).toEqual({ npr: true, "1M": false, "3M": false, GO: false });
    expect(markirovka(null, "1M")).toEqual({ npr: false, "1M": false, "3M": false, GO: false });
  });

  it("задължителните редове са тези от образеца: 1М — 7, 3М — 18, ГО — 22", () => {
    expect(PROVERKI).toHaveLength(22);
    expect(broiZadalzhitelni("1M")).toBe(7);
    expect(broiZadalzhitelni("3M")).toBe(18);
    expect(broiZadalzhitelni("GO")).toBe(22);
  });

  it("„Всичко е изправно“ отмята само задължителните и не пипа вече отбелязаното", () => {
    const start = prazniProverki();
    start["d14-printer"] = { status: "npr", zabelezhka: "" };
    start["d11-dostapnost"] = { status: "zab", zabelezhka: "шкаф пред бутона" };
    const r = vsichkoIzpravno(start, "1M", null);
    expect(r.proverki["d11-funkcionirane"].status).toBe("ok");
    expect(r.proverki["d14-printer"].status).toBe("npr");
    expect(r.proverki["d11-dostapnost"]).toEqual({ status: "zab", zabelezhka: "шкаф пред бутона" });
    expect(r.proverki["d12-avtomatichni"].status).toBeNull(); // не се изисква при 1М
    expect(lipsvashtiProverki(r.proverki, "1M", null)).toEqual([]);
    expect(lipsvashtiProverki(r.proverki, "3M", null)).toContain("d12-avtomatichni");
  });

  it("Д1.7 при ГО получава подточките, пожарогасенето — отметка", () => {
    const r = vsichkoIzpravno(prazniProverki(), "GO", { status: null, zabelezhka: "" });
    expect(r.proverki["d17-dopalnitelni"].podtochki).toEqual({
      asansyori: "ok",
      vrati: "ok",
      ventilacia: "ok",
      "magnitni-ventili": "ok",
      dayleri: "ok",
    });
    expect(r.pozharogasitelna?.status).toBe("ok");
    expect(lipsvashtiProverki(prazniProverki(), "1M", { status: null, zabelezhka: "" })).toContain("pozharogasitelna");
  });

  it("празните задължителни полета на обекта", () => {
    const o = obektDanni(tisoft.obekti[0]);
    expect(lipsvashtiPoletaObekt(o)).toEqual([]);
    expect(lipsvashtiPoletaObekt({ ...o, vazlozhitel: " ", imaPozharogasitelna: true, tsentralaPozharogasitelna: "" })).toEqual([
      "Възложител",
      "Централа на пожарогасенето",
    ]);
  });
});

describe("SHA-256 и каноничното съдържание", () => {
  it("известните вектори + кирилица = node:crypto", () => {
    expect(sha256Hex("")).toBe("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
    expect(sha256Hex("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    const t = "Протокол № 0001 · „ТИСОФТ НЕТ“ ООД · 🔥 " + "ж".repeat(200);
    expect(sha256Hex(t)).toBe(createHash("sha256").update(t, "utf8").digest("hex"));
  });

  it("подредбата на ключовете не мени текста, съдържанието — да", () => {
    expect(stabilenJson({ b: 1, a: [{ d: 2, c: 3 }] })).toBe(stabilenJson({ a: [{ c: 3, d: 2 }], b: 1 }));
    const a = sadarzhanie();
    const b = sadarzhanie({ zabelezhki: "  " }); // само интервали = празно
    expect(kanonichenTekst(a)).toBe(kanonichenTekst(b));
    expect(kanonichenTekst(sadarzhanie({ zabelezhki: "сменена батерия" }))).not.toBe(kanonichenTekst(a));
    expect(kanonichenTekst(sadarzhanie({ nomer: 2 }))).not.toBe(kanonichenTekst(a));
  });
});

describe("изгледът на протокола", () => {
  it("отметките отиват в колоната на вида, редовете без изискване остават празни", () => {
    const iz = izgradiIzgled(zapis(sadarzhanie()), tisoft);
    expect(iz.zaglavie).toBe("ПРОТОКОЛ ЗА АБОНАМЕНТНО ОБСЛУЖВАНЕ № 0001");
    expect(iz.vidove.map((v) => v.izbran)).toEqual([false, true, false]);
    const red = (id: string) => iz.sistema.redove.find((r) => r.id === id)!;
    expect(red("d12-avtomatichni").kletki["3M"]).toEqual({ stil: "req", otmetka: true });
    expect(red("d12-avtomatichni").kletki["1M"]).toEqual({ stil: "opt", otmetka: false });
    expect(red("d15-radiosignal").kletki["3M"].otmetka).toBe(false); // не се изисква при 3М
    expect(iz.pozharogasitelna.ima).toBe(true);
    expect(iz.pozharogasitelna.red.kletki["3M"].otmetka).toBe(true);
  });

  it("изпълнителят е фирмата от конфига, не КМД ИНЖЕНЕРИНГ", () => {
    const iz = izgradiIzgled(zapis(sadarzhanie()), tisoft);
    const tekst = iz.vavedenie.map((s) => s.t).join("");
    expect(tekst).toContain("от представители на фирма „ТИСОФТ НЕТ“ ООД");
    expect(tekst).toContain("Днес 07.12.2026 г., на основание сключен договор № 02/2026 (пример)");
    expect(tekst).not.toContain("КМД");
    expect(iz.izpalnitel).toMatchObject({ ime: "Тихомир Титев", firma: "„ТИСОФТ НЕТ“ ООД" });
    const obshto = izgradiIzgled(zapis(sadarzhanie({ firma: "obshto" })), OBSHTA_FIRMA);
    expect(obshto.vavedenie.map((s) => s.t).join("")).toContain("„Вашата фирма“ ООД");
  });

  it("забележките се събират, неизправност маха „двустранен протокол“", () => {
    const s = sadarzhanie({ sistemataRaboti: "neizpravnosti", zabelezhki: "Сменена батерия 12V 7Ah\n" });
    s.proverki = { ...s.proverki, "d14-printer": { status: "zab", zabelezhka: "няма хартия" } };
    const iz = izgradiIzgled(zapis(s), tisoft);
    expect(iz.raboti).toEqual({ normalno: false, zabelezhki: ["Д1.4: няма хартия", "Сменена батерия 12V 7Ah"] });
    expect(iz.dvustranen.otmetka).toBe(false);
    expect(iz.sistema.redove.find((r) => r.id === "d14-printer")?.zabelezhka).toBe("няма хартия");
  });

  it("без пожарогасене блокът остава като в образеца, с НПр", () => {
    const iz = izgradiIzgled(zapis(sadarzhanie({ obekt: obektDanni(tisoft.obekti[0]) })), tisoft);
    expect(iz.pozharogasitelna.ima).toBe(false);
    expect(iz.pozharogasitelna.red.kletki.npr.otmetka).toBe(true);
  });

  it("одитната следа: кой, кога, устройство, SHA-256 и едно правно изречение", () => {
    const iz = izgradiIzgled(zapis(sadarzhanie()), tisoft);
    expect(iz.odit.redove.join(" ")).toContain("За Възложителя: Георги Петров · подписа на 07.12.2026 в 14:31:58 ч.");
    expect(iz.odit.redove.join(" ")).toContain("подписът е положен автоматично на 07.12.2026 в 14:32:15 ч.");
    expect(iz.odit.hash).toMatch(/^[0-9a-f]{64}$/);
    expect(iz.odit.pravno).toBe("Подписан с обикновен електронен подпис (Регламент (ЕС) № 910/2014, чл. 25).");
  });

  it("Д1.7 винаги с подточките в реда, както в образеца: „…“, при проверка ✓ или НПр", () => {
    const d17 = (iz: ReturnType<typeof izgradiIzgled>) => iz.sistema.redove.find((r) => r.id === "d17-dopalnitelni")!;
    // 3М — Д1.7 не се изисква, редът пак носи „асансьори… / врати… / …“
    expect(d17(izgradiIzgled(zapis(sadarzhanie()), tisoft)).podtochki?.map((p) => p.status)).toEqual(["prazno", "prazno", "prazno", "prazno", "prazno"]);
    const s = sadarzhanie({ vid: "GO", sledvashto: "2027-12-07" });
    s.proverki = {
      ...s.proverki,
      "d17-dopalnitelni": { status: "ok", zabelezhka: "", podtochki: { asansyori: "npr", vrati: "ok", ventilacia: "ok", "magnitni-ventili": "ok", dayleri: "ok" } },
    };
    expect(d17(izgradiIzgled(zapis(s), tisoft)).podtochki).toEqual([
      { ime: "асансьори", status: "npr" },
      { ime: "врати", status: "ok" },
      { ime: "вентилация", status: "ok" },
      { ime: "магнитни вентили", status: "ok" },
      { ime: "дайлери", status: "ok" },
    ]);
  });

  it("удебеляването от образеца", () => {
    expect(razdeliUdebeleno("Проверка на **Ръчни** бутони")).toEqual([
      { t: "Проверка на ", b: false },
      { t: "Ръчни", b: true },
      { t: " бутони", b: false },
    ]);
  });
});

describe("файлове и напомняне", () => {
  it("името на PDF-а е на латиница", () => {
    expect(imeNaFail(1, "Административна сграда (пример)")).toBe("Protokol-0001-Administrativna-sgrada-primer.pdf");
    expect(imeNaFail(12, "Щастие „Юг“")).toBe("Protokol-0012-Shtastie-Yug.pdf");
  });

  it(".ics: целодневно на датата, екранирани запетаи, редове ≤ 75 байта", () => {
    const ics = izgradiIcs({
      uid: "0001-20270107@protokoli",
      data: "2027-01-07",
      zaglavie: "Абонаментно обслужване, Търговски обект (пример)",
      mesto: "гр. Силистра, бул. „Примерен“ 25",
      opisanie: "Централа UniPOS FS5200\nКонтакт: Георги Петров, 0888 000 002",
      sega: new Date("2026-12-07T12:00:00Z"),
    });
    expect(ics).toContain("DTSTART;VALUE=DATE:20270107");
    expect(ics).toContain("DTEND;VALUE=DATE:20270108");
    expect(ics).toContain("DTSTAMP:20261207T120000Z");
    for (const red of ics.split("\r\n")) expect(new TextEncoder().encode(red).length).toBeLessThanOrEqual(75);
    // разгънато обратно дава същия текст
    const razganato = ics.replace(/\r\n /g, "");
    expect(razganato).toContain("SUMMARY:Абонаментно обслужване\\, Търговски обект (пример)");
    expect(razganato).toContain("DESCRIPTION:Централа UniPOS FS5200\\nКонтакт: Георги Петров\\, 0888 000 002");
    expect(icsSgani("а".repeat(80)).split("\r\n ")[0]).toHaveLength(37);
  });

  it("кратко устройство за одита", () => {
    expect(
      kratakUA("Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
    ).toBe("Chrome 131 · Android 14");
    expect(
      kratakUA("Mozilla/5.0 (iPhone; CPU iPhone OS 17_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Mobile/15E148 Safari/604.1")
    ).toBe("Safari 17.1 · iOS 17.1");
  });

  it("фирмите и етикетът в картона", () => {
    expect(nameriFirma("tisoft")?.ime).toBe("„ТИСОФТ НЕТ“ ООД");
    expect(nameriFirma("obshto")).toBe(OBSHTA_FIRMA);
    expect(nameriFirma("toString")).toBeNull();
    expect(protokolEtiket("tisoft")).toBe("Протоколи · ТИСОФТ НЕТ");
    expect(protokolEtiket()).toBe("Протоколи (пожароизвестяване)");
    expect(sobstvenoIme("Тихомир Титев")).toBe("Тихомир");
    expect(sobstvenoIme("Техник 1 (пример)")).toBe("Техник 1");
  });
});

describe("бланката на фирмата", () => {
  it("ТИСОФТ НЕТ: истинските данни горе, кратък ред долу на всяка страница", () => {
    const iz = izgradiIzgled(zapis(sadarzhanie()), tisoft);
    expect(iz.blanka.ime).toBe("„ТИСОФТ НЕТ“ ООД");
    expect(iz.blanka.redove).toEqual([
      "гр. Силистра, ул. „Тутракан“ 1",
      "ЕИК 118558106 · ДДС № BG118558106",
      "тел. 086 822 127 · tisoftnet@abv.bg",
    ]);
    expect(iz.kolontitul).toBe("„ТИСОФТ НЕТ“ ООД · Силистра · 086 822 127");
    expect(iz.izpalnitel.telefon).toBe("0888 325 382");
  });

  it("общото демо остава неутрално — без данни на истинска фирма", () => {
    const iz = izgradiIzgled(zapis(sadarzhanie({ firma: "obshto", tehnik: { id: "tehnik-1", ime: "Техник 1 (пример)" } })), OBSHTA_FIRMA);
    expect(iz.blanka.neutralna).toBe(true);
    expect(iz.blanka.redove).toEqual(["Тук стоят адресът, ЕИК, телефонът и имейлът на фирмата ви."]);
    expect(iz.kolontitul).toBe("„Вашата фирма“ ООД");
    expect(JSON.stringify(iz)).not.toMatch(/ТИСОФТ|promarketing|petevai/i);
  });

  it("примерните обекти на ТИСОФТ НЕТ са с техните централи", () => {
    expect(tisoft.obekti.map((o) => o.tsentrala)).toEqual(["Teletek IRIS", "UniPOS FS5200", "Teletek SIMPO"]);
    expect(tisoft.obekti.every((o) => o.ime.includes("(пример)") && o.email.endsWith("@example.com"))).toBe(true);
  });
});
