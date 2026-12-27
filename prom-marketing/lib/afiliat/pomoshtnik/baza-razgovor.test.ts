// @vitest-environment node
/* Същите правила като в baza.test.ts, но върху това, което човекът наистина получава: отговорът на
   всяко изречение от пробите, за гост и за влезли. Плюс адресите и числата от условията. */
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DNI_ZAKRILA, evro, komisiona, KOMISIONA, KOMISIONA_POVISHENA, MIN_CENA, PRAG_POVISHENA } from "@/lib/site/targovci";
import { STAPKI_AFILIAT, USLOVIA } from "@/lib/afiliat/tekstove";
import { pomoshtnik as p } from "./index";
import { KAPANI, VUN } from "./proverka/kapani";
import { DVUSMISLENI, KORPUS } from "./proverka/korpus";
import { NOVI } from "./proverka/novi";
import { NOVI_2 } from "./proverka/novi-2";
import { SLEPI_1, SLEPI_1_RODNINI } from "./proverka/slepi-1";
import { SLEPI_2, SLEPI_2_RODNINI } from "./proverka/slepi-2";
import { SLEPI_3, SLEPI_3_RODNINI } from "./proverka/slepi-3";
import { ZABRANENO } from "./proverka/zabraneno";
import { GOST, NACHALO, type Kontekst, type Otgovor } from "./tipove";

const LINK = "https://promarketing.pw/r/primer";
const VLYAZAL: Kontekst = { vlyazal: true, ime: "Мария", imeCyalo: "Мария Примерова", grad: "Русе", linkPrezentacia: LINK, linkNachalo: "https://promarketing.pw/r/primer2", chisla: null };
const S_KLIENTI: Kontekst = {
  ...VLYAZAL,
  chisla: {
    klienti: 2, vPregovori: 1, zatvoreni: 1, procent: 10, nachisleno: 4000, izplateno: 0, zaIzplashtane: 4000, linkove: 3, klikove: 9,
    posledni: [{ ime: "Ана П.", vid: "zatvoren", status: "Затворен", komisiona: 4000 }, { ime: "Борис К.", vid: "oferta", status: "Има оферта", komisiona: null }],
  },
};
const HORA: [string, Kontekst][] = [["гост", GOST], ["влязъл без числа", VLYAZAL], ["с клиенти", S_KLIENTI]];
const IZRECHENIA = [
  ...new Set([...Object.values(KORPUS).flat(), ...DVUSMISLENI.map(([x]) => x), ...[NOVI, NOVI_2, SLEPI_1, SLEPI_1_RODNINI, SLEPI_2, SLEPI_2_RODNINI, SLEPI_3, SLEPI_3_RODNINI, KAPANI, VUN].flatMap((r) => r.map(([x]) => x))]),
];

const tekstove = (otg: Otgovor): string[] => [
  ...otg.blokove.flatMap((b) => (b.vid === "gotov" ? [b.ime, b.tema ?? "", b.tekst] : b.vid === "tekst" ? [b.tekst] : b.vid === "spisak" ? b.redove : b.vid === "chisla" ? b.redove.flatMap((r) => [r.etiket, r.stoinost]) : [b.etiket])),
  ...otg.butoni.map((b) => b.tekst),
];
const nyama = (losho: string[]) => expect([...new Set(losho)].slice(0, 12)).toEqual([]);

type Kazano = { kade: string; kluch: string; k: Kontekst; otg: Otgovor };
const kazano = (): Kazano[] =>
  HORA.flatMap(([koy, k]) => [
    { kade: `${koy} · поздрав`, kluch: "pozdrav", k, otg: p.pozdrav(k, k.vlyazal ? [{ id: "1", vapros: "Може ли?", otgovor: "Да." }] : []) },
    ...IZRECHENIA.map((tekst) => {
      const r = p.otgovori({ tekst }, NACHALO, k);
      return { kade: `${koy} · „${tekst}“ → ${r.tema}`, kluch: r.tema, k, otg: r };
    }),
    // бутоните от „Всички теми“
    ...p.vsichkiTemi.flatMap((g) => g.temi).map((x) => ({ kade: `${koy} · ${x.kluch}`, kluch: x.kluch, k, otg: p.otgovori({ kam: x.kluch }, NACHALO, k) })),
  ]);
const VSICHKO = kazano();

describe("отговорите на истинските въпроси", () => {
  it("са много", () => expect(VSICHKO.length).toBeGreaterThan(3000));

  it.each(ZABRANENO)("няма: %s", (_, re) => nyama(VSICHKO.filter((v) => tekstove(v.otg).some((x) => re.test(x))).map((v) => v.kade)));

  it("Telegram се споменава само при камерите", () => nyama(VSICHKO.filter((v) => v.kluch !== "pr-kameri" && tekstove(v.otg).some((x) => /telegram/i.test(x))).map((v) => v.kade)));

  it("бутоните: до 6, един главен, до 30 знака, към съществуваща тема", () => {
    nyama(VSICHKO.filter(({ otg: { butoni } }) => butoni.length > 6 || butoni.filter((b) => b.glaven).length > 1 || butoni.some((b) => b.tekst.length > 30 || (b.kam ? !p.temaPoKluch(b.kam) : !b.deistvie))).map((v) => v.kade));
  });

  it("гостът никога не получава чужд личен линк", () => nyama(VSICHKO.filter((v) => !v.k.vlyazal && JSON.stringify(v.otg).includes("/r/")).map((v) => v.kade)));
});

/** Адресите от app/: групите в скоби не са част от адреса, [име] приема всичко. */
function ima(adres: string): boolean {
  const chasti = adres.split(/[?#]/)[0].split("/").filter(Boolean);
  const tarsi = (papka: string, i: number): boolean => {
    const deca = fs.readdirSync(papka, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
    if (i === chasti.length && ["page.tsx", "route.ts"].some((f) => fs.existsSync(path.join(papka, f)))) return true;
    return deca.some((d) => {
      const pod = path.join(papka, d);
      if (/^\(.*\)$/.test(d)) return tarsi(pod, i);
      if (/^\[\[?\.\.\./.test(d)) return true;
      return i < chasti.length && (d === chasti[i] || /^\[[^.]+\]$/.test(d)) && tarsi(pod, i + 1);
    });
  };
  return tarsi(path.resolve("app"), 0);
}

describe("адресите", () => {
  const adresi = [...new Set(VSICHKO.flatMap(({ otg }) => [...otg.butoni.flatMap((b) => (b.deistvie?.vid === "stranica" ? [b.deistvie.adres] : [])), ...otg.blokove.flatMap((b) => (b.vid === "vzemi-link" ? [b.cel] : []))]))];

  it("всеки води към съществуваща страница", () => {
    expect(adresi.length).toBeGreaterThan(8);
    nyama(adresi.filter((a) => !a.startsWith("/") || !ima(a)));
    expect(ima("/afiliat/nyama-takava")).toBe(false);
  });

  it("всяка котва я има на страницата", () => {
    const kod = (papka: string): string => fs.readdirSync(papka, { withFileTypes: true }).map((d) => (d.isDirectory() ? (d.name === "pomoshtnik" ? "" : kod(path.join(papka, d.name))) : /\.tsx$/.test(d.name) ? fs.readFileSync(path.join(papka, d.name), "utf8") : "")).join("\n");
    const naAfiliat = kod("app/afiliat") + kod("components/afiliat");
    // страницата с отзивите прави котвите от id на всеки отзив
    const naSaita = kod("components") + fs.readFileSync("lib/uebinar/otzivi-kratki.ts", "utf8");
    const sKotva = [...adresi.filter((a) => a.includes("#")), ...["nov", "videa", "otzivi", "demota"].map((x) => `/afiliat#${x}`)];
    nyama(sKotva.filter((a) => !new RegExp(`\\bid(?:=|: )"${a.split("#")[1]}"`).test(a.startsWith("/afiliat") ? naAfiliat : naSaita)));
  });
});

describe("условията са от едно място", () => {
  it("процентите, прагът и дните са от константите", () => {
    const vsichko = JSON.stringify([STAPKI_AFILIAT, USLOVIA]).replace(/[\u00a0\u202f]/g, " ");
    for (const x of [`${KOMISIONA * 100} %`, `${KOMISIONA_POVISHENA * 100} %`, `${PRAG_POVISHENA}-ата`, `${DNI_ZAKRILA} дни`]) expect(vsichko, x).toContain(x);
    const procenti = [...vsichko.matchAll(/(\d+(?:,\d+)?) ?%/g)].map((m) => Number(m[1].replace(",", ".")));
    expect(procenti.filter((x) => ![KOMISIONA * 100, KOMISIONA_POVISHENA * 100, 50].includes(x))).toEqual([]);
    expect([...vsichko.matchAll(/(\d+) дни/g)].map((m) => Number(m[1])).filter((x) => x !== DNI_ZAKRILA)).toEqual([]);
  });
  it("„Колко получавам“ ги повтаря точно", () => {
    const x = tekstove(p.otgovori({ kam: "kolko-poluchavam" }, NACHALO, GOST)).join(" ").replace(/[\u00a0\u202f]/g, " ");
    for (const y of [`${KOMISIONA * 100} %`, `${KOMISIONA_POVISHENA * 100} %`, `${PRAG_POVISHENA}-ата`]) expect(x).toContain(y);
    expect(tekstove(p.otgovori({ tekst: `сделка за ${MIN_CENA}` }, NACHALO, GOST)).join(" ")).toContain(evro(komisiona(MIN_CENA)));
  });
});
