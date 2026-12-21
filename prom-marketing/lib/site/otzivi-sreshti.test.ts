import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import danni from "./otzivi-sreshti.json";
import {
  CHESTEN_RED,
  SRESHTI_GRUPI,
  SRESHTI_KLIPOVE,
  VID_LABEL,
  imeZaSvalyane,
  mediaFail,
  poGrupi,
  saobshtenieGrupa,
  saobshtenieKlip,
  saobshtenieVsichki,
  samoOtzivi,
  tekstGrupa,
  tekstKlip,
  tekstVsichki,
  vreme,
} from "./otzivi-sreshti";
import { ZAB, ZAB_TEKST } from "./otzivi-sreshti-zab";

const saobshtenia = [
  ...SRESHTI_KLIPOVE.map(saobshtenieKlip),
  ...SRESHTI_GRUPI.map((g) => saobshtenieGrupa(g)),
  saobshtenieVsichki(),
];

describe("отзивите от срещите · списъкът", () => {
  it("70 клипа, уникални id, всеки с група, етикет и цитат", () => {
    expect(SRESHTI_KLIPOVE).toHaveLength(70);
    expect(new Set(SRESHTI_KLIPOVE.map((k) => k.id)).size).toBe(70);
    const grupi = new Set(SRESHTI_GRUPI.map((g) => g.kluch));
    for (const k of SRESHTI_KLIPOVE) {
      expect(grupi.has(k.grupa), k.id).toBe(true);
      expect(k.etiket.length, k.id).toBeGreaterThan(2);
      expect(k.citati.length, k.id).toBeGreaterThan(0);
      expect(k.citati[0].trim().length, k.id).toBeGreaterThan(5);
      expect(Object.keys(VID_LABEL)).toContain(k.vid);
      expect(k.sek, k.id).toBeGreaterThan(0);
      expect(k.id).toMatch(/^[a-z0-9-]+$/);
    }
  });

  it("броят в групите съвпада с клиповете", () => {
    for (const g of SRESHTI_GRUPI) {
      expect(SRESHTI_KLIPOVE.filter((k) => k.grupa === g.kluch).length, g.kluch).toBe(g.broi);
    }
    expect(SRESHTI_GRUPI.reduce((s, g) => s + g.broi, 0)).toBe(70);
  });

  it("за всеки клип има обложка public/otzivi-sreshti/<id>.jpg", () => {
    const papka = path.resolve(__dirname, "../../public/otzivi-sreshti");
    for (const k of SRESHTI_KLIPOVE) expect(fs.existsSync(path.join(papka, `${k.id}.jpg`)), k.id).toBe(true);
  });

  it("в групата отзивите са отгоре; дългите отзиви са 10", () => {
    for (const { klipove } of poGrupi()) {
      const red = klipove.map((k) => ({ otziv: 0, moment: 1, reakcia: 2 })[k.vid]);
      expect(red).toEqual([...red].sort((a, b) => a - b));
    }
    expect(samoOtzivi()).toHaveLength(10);
  });

  it("vreme: 81 → 1:21, 8 → 0:08", () => {
    expect(vreme(81)).toBe("1:21");
    expect(vreme(8)).toBe("0:08");
  });
});

describe("медията · белият списък", () => {
  it("пуска само <id>.mp4 и <id>-leko.mp4 на клип от списъка", () => {
    const id = SRESHTI_KLIPOVE[0].id;
    expect(mediaFail(`${id}.mp4`)).toMatchObject({ vid: "video", path: `otzivi-sreshti/${id}.mp4` });
    expect(mediaFail(`${id}-leko.mp4`)).toMatchObject({ vid: "leko", path: `otzivi-sreshti/${id}-leko.mp4` });
  });

  it("чужд файл → null", () => {
    for (const f of [
      "obuchenie-crm.mp4",
      "otziv-kati-9x16.mp4",
      "../obuchenie-crm.mp4",
      `${SRESHTI_KLIPOVE[0].id}.jpg`,
      `${SRESHTI_KLIPOVE[0].id}.MP4`,
      `${SRESHTI_KLIPOVE[0].id}.mp4/../x`,
      "nyama-takav-01-otziv.mp4",
      "",
    ]) {
      expect(mediaFail(f), f).toBeNull();
    }
  });

  it("името за сваляне е на кирилица, без имена", () => {
    const k = SRESHTI_KLIPOVE.find((x) => x.id === "krediten-konsultant-00-otziv")!;
    expect(imeZaSvalyane(k)).toBe("Отзив от среща · кредитен консултант 1.mp4");
    for (const x of SRESHTI_KLIPOVE) {
      expect(imeZaSvalyane(x)).toMatch(/^Отзив от среща · .+ \d+\.mp4$/);
      expect(imeZaSvalyane(x)).not.toMatch(ZAB);
    }
    expect(new Set(SRESHTI_KLIPOVE.map(imeZaSvalyane)).size).toBe(70);
  });
});

describe("готовите съобщения", () => {
  it("до 2 изречения, голият линк на отделен ред, подписът на последния ред", () => {
    for (const s of saobshtenia) {
      const redove = s.split("\n");
      expect(redove).toHaveLength(3);
      expect(redove[1]).toMatch(/^https:\/\/promarketing\.pw\/otzivi\/sreshti(\/grupa)?(\/[a-z0-9-]+)?$/);
      expect(redove[2]).toBe("🌐 promarketing.pw");
      expect(redove[0].match(/[.?!](\s|$)/g)?.length ?? 0).toBeLessThanOrEqual(2);
      expect(redove[0]).not.toMatch(/google\.com\/url|http/);
    }
  });

  it("всеки вид: един клип, група, всички", () => {
    expect(saobshtenieKlip(SRESHTI_KLIPOVE[0])).toContain("https://promarketing.pw/otzivi/sreshti/krediten-konsultant-00-otziv");
    expect(saobshtenieGrupa(SRESHTI_GRUPI[1])).toContain("https://promarketing.pw/otzivi/sreshti/grupa/terapevt");
    expect(saobshtenieVsichki()).toContain("\nhttps://promarketing.pw/otzivi/sreshti\n");
    expect(saobshtenieVsichki()).toContain("70 кратки видеа");
  });
});

describe("забранени думи", () => {
  it("регексът хваща имена и градове (и с кирилски граници)", () => {
    expect("Иво от Плевен").toMatch(ZAB);
    expect("каза Нели.").toMatch(ZAB);
    expect("Нелина").not.toMatch(ZAB);
    expect("Ивайло Петев").not.toMatch(ZAB);
  });

  it("JSON-ът (етикети, имена на групи, цитати) е чист", () => {
    const tekst = [
      ...danni.grupi.map((g) => g.ime),
      ...danni.klipove.flatMap((k) => [k.etiket, ...k.citati]),
    ];
    for (const t of tekst) expect(t, t).not.toMatch(ZAB);
  });

  it("публичните текстове и съобщенията са чисти", () => {
    const tekst = [
      CHESTEN_RED,
      ...Object.values(VID_LABEL),
      ...SRESHTI_KLIPOVE.map(tekstKlip),
      ...SRESHTI_GRUPI.map((g) => tekstGrupa(g)),
      tekstVsichki(),
      ...saobshtenia,
    ];
    for (const t of tekst) {
      expect(t, t).not.toMatch(ZAB);
      expect(t, t).not.toMatch(ZAB_TEKST);
    }
  });
});
