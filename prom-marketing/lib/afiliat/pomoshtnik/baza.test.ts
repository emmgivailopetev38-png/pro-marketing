// @vitest-environment node
/* Цялата база наведнъж: здрава ли е структурата и стига ли всеки въпрос до вярната тема. */
import { describe, expect, it } from "vitest";
import { KLIENTI_BRANSHOVE } from "@/lib/site/targovci-klienti";
import { KOMISIONA, KOMISIONA_POVISHENA, MIN_CENA, PODDRAZHKA_MESECHNO, TAKSA_MARKETING, USLUGI } from "@/lib/site/targovci";
import { POSTOVE, SAOBSHTENIA } from "@/lib/afiliat/tekstove";
import { pomoshtnik as p } from "./index";
import { ZABRANENO } from "./proverka/zabraneno";
import { DVOIKI, KAPANI, VUN } from "./proverka/kapani";
import { DVUSMISLENI, EDRI, KORPUS } from "./proverka/korpus";
import { KRAINA } from "./proverka/kraina";
import { NOVI, type Red } from "./proverka/novi";
import { NOVI_2 } from "./proverka/novi-2";
import { SLEPI_1, SLEPI_1_RODNINI } from "./proverka/slepi-1";
import { SLEPI_2, SLEPI_2_RODNINI } from "./proverka/slepi-2";
import { SLEPI_3, SLEPI_3_RODNINI } from "./proverka/slepi-3";
import { OSTATATSI } from "./proverka/ostatatsi";
import { OBUCHENIE_PROBA, OBUCHENIE_ZAMKI } from "./proverka/obuchenie";
import { SLEPI_4, SLEPI_4_RODNINI } from "./proverka/slepi-4";
import { TEMI } from "./temi";
import { BEZ_LINK, GOST, KLUCH_DANNI, KLUCH_NERAZBRAN, KLUCH_NESIGUREN, NACHALO, type Chisla, type KlientKratko, type Kontekst, type Otgovor, type Rezultat } from "./tipove";

const LINK = "https://promarketing.pw/r/primer";
const NULA: Chisla = { klienti: 0, vPregovori: 0, zatvoreni: 0, procent: 10, nachisleno: 0, izplateno: 0, zaIzplashtane: 0, posledni: [], linkove: 1, klikove: 0 };
const VLYAZAL: Kontekst = { vlyazal: true, ime: "Мария", imeCyalo: "Мария Примерова", grad: "Русе", linkPrezentacia: LINK, linkNachalo: "https://promarketing.pw/r/primer2", chisla: NULA };

const STATUSI = ["chaka", "govorihme", "sreshta", "mina_sreshta", "oferta", "otkaz", "zatvoren", "dublikat"];
const klient = (vid: string, komisiona: number | null = null): KlientKratko => ({ ime: "Ана П.", vid, status: "Статус", komisiona });
const sKlienti = (posledni: KlientKratko[]): Kontekst => ({
  ...VLYAZAL,
  chisla: { ...NULA, klienti: posledni.length, vPregovori: 1, zatvoreni: 1, nachisleno: 4000, izplateno: 0, zaIzplashtane: 4000, klikove: 9, linkove: 3, posledni },
});
const HORA: [string, Kontekst][] = [
  ["гост", GOST],
  ["влязъл без числа", { ...VLYAZAL, chisla: null }],
  ["влязъл на нула", VLYAZAL],
  ["влязъл с кликове", { ...VLYAZAL, chisla: { ...NULA, klikove: 7 } }],
  ...STATUSI.map((v): [string, Kontekst] => [`с клиент „${v}“`, sKlienti([klient(v)])]),
  ["с всички статуси", sKlienti([...STATUSI.map((v) => klient(v)), klient("zatvoren", 4000)])],
];
const BRANSHOVE = [null, ...KLIENTI_BRANSHOVE.map((b) => b.id)];

/** Всеки отговор на всяка тема: за всеки човек, с всеки бранш, първи и втори път. */
const VSICHKI: { kade: string; kluch: string; k: Kontekst; otg: Otgovor }[] = TEMI.flatMap((x) =>
  HORA.flatMap(([koy, k]) =>
    BRANSHOVE.flatMap((bransh) => {
      const s = { ...NACHALO, bransh };
      const kade = `${x.kluch} · ${koy} · ${bransh ?? "без бранш"}`;
      const red = [{ kade, kluch: x.kluch, k, otg: x.otgovor(k, s, "") }];
      if (x.otgovorPak) red.push({ kade: `${kade} · пак`, kluch: x.kluch, k, otg: x.otgovorPak(k, { ...s, posledno: x.kluch }, "") });
      return red;
    }),
  ),
);

const tekstove = (otg: Otgovor): string[] => [
  ...otg.blokove.flatMap((b) => {
    switch (b.vid) {
      case "tekst": return [b.tekst];
      case "spisak": return b.redove;
      case "gotov": return [b.ime, b.tema ?? "", b.tekst];
      case "chisla": return b.redove.flatMap((r) => [r.etiket, r.stoinost]);
      default: return [b.etiket];
    }
  }),
  ...otg.butoni.map((b) => b.tekst),
];
/** Едно изречение за всяко различно нарушение, а не хиляди повторения. */
const nyama = (losho: string[]) => expect([...new Set(losho)].slice(0, 12)).toEqual([]);

const REGISTAR = `
  kak-raboti parvi-stapki registracia vhod-parola smyana-danni spryan-profil taksi otkazvane sled-zapisa koga-zvanite kade-rabotite izvestia obikolka greshki-ekran obuchenie dogovor-partnyor
  kolko-poluchavam varhu-kakvo koga-plashtate kak-plashtate mesechno na-chasti-vrashtane kolko-moga smetachka moite-pari danaci bankova-smetka
  moyat-link link-sreshta link-za-chas kak-raboti-linkat link-ne-raboti nov-link klikove devetdeset-dni reklama-s-linka
  zapishi-klient kakvo-vpisvam kogo-ne dublikat statusi moite-klienti belezhki chiy-e-klientat klient-otkaza sebe-si na-sreshtata zapishi-sreshta
  saobshtenia postove imeil imeil-pravila videa-otzivi snimki-otzivi materiali promyana-tekst demota
  kade-tarsya kanali grupi-spam samo-pisane zvanene kolko-na-den plan-za-denya
  kak-se-predstavyam kak-zapochvam kakvo-da-pitam kakvo-ne-obeshtavam vazrazhenia klient-pita-cena klient-iska-oferta klient-iska-demo
  kakvo-prodavame ceni paket-start paket-marketing poddrazhka ai-plan test-period garancia srok-vnedryavane plashtane-klient sait-prilozhenie akademia rechnik podhodyashti-firmi
  zdravei kak-si blagodarya dovizhdane ai-li-si kakvo-mozhesh chovek reshava-ivailo moyat-ekip ekskluzivnost logo-materiali konkurenti poveritelnost oplakvane tehnicheski-problem da ne drugo
  nyamam-opit darzhaven-sluzhitel pensioner-maichinstvo pod-18 dvama-edin-profil dokument-partnyor zaplata stara-obyava povtorna-pokupka kolko-stavat-klienti faktura-firma drugo-ustroistvo
  kaza-che-e-ot-men dvama-edin-klient klient-ne-vdiga preporachah-predi vapros-ili-link kontakti-na-firmi skript-obazhdane pritesnyavam-se nyamam-prodazhba kak-se-ucha
  kolko-obyasnyavam napregnato klient-se-strahuva mozhete-li-tova otstapka az-kazvam-cena kazvam-li-procenta s-kakvo-po-dobri ai-act koi-prodava
  kompyutar onlain ima-sistema na-koi-ai petevai obshtina-uchilishte`.trim().split(/\s+/);

describe("структурата на базата", () => {
  it("ключовете са уникални, а регистърът е пълен", () => {
    const klyuchove = TEMI.map((x) => x.kluch);
    expect(klyuchove.filter((x, i) => klyuchove.indexOf(x) !== i)).toEqual([]);
    const ochakvani = [...REGISTAR, ...SAOBSHTENIA.map((g) => `sa-${g.id}`), ...POSTOVE.map((g) => `post-${g.id}`), ...KLIENTI_BRANSHOVE.map((b) => `bransh-${b.id}`)];
    expect(ochakvani.filter((x) => !klyuchove.includes(x))).toEqual([]);
    expect(TEMI.filter((x) => x.bransh).map((x) => x.kluch).sort()).toEqual(expect.arrayContaining(KLIENTI_BRANSHOVE.map((b) => `bransh-${b.id}`).sort()));
  });

  it("етикетите и бутоните са до 30 знака", () => {
    nyama(TEMI.filter((x) => !x.etiket.trim() || x.etiket.length > 30).map((x) => x.kluch));
    nyama(VSICHKI.flatMap((v) => v.otg.butoni.filter((b) => !b.tekst.trim() || b.tekst.length > 30).map((b) => `${v.kluch}: ${b.tekst}`)));
  });

  it("всеки бутон води някъде: до съществуваща тема или с действие", () => {
    nyama(VSICHKI.flatMap((v) => v.otg.butoni.filter((b) => (b.kam ? !p.temaPoKluch(b.kam) : !b.deistvie)).map((b) => `${v.kluch} → ${b.kam ?? b.tekst}`)));
  });

  it("най-много 6 бутона и един главен, без два еднакви", () => {
    nyama(VSICHKI.filter((v) => v.otg.butoni.length > 6 || v.otg.butoni.filter((b) => b.glaven).length > 1).map((v) => v.kade));
    nyama(VSICHKI.filter((v) => new Set(v.otg.butoni.map((b) => b.tekst)).size !== v.otg.butoni.length).map((v) => v.kade));
  });

  it("всеки отговор казва нещо и няма празен блок", () => {
    nyama(VSICHKI.filter((v) => !v.otg.blokove.some((b) => (b.vid === "tekst" && b.tekst.trim()) || (b.vid === "spisak" && b.redove.some((r) => r.trim())))).map((v) => v.kade));
    nyama(VSICHKI.filter((v) => v.otg.blokove.some((b) => ("redove" in b ? b.redove.length === 0 : "tekst" in b && !b.tekst.trim()))).map((v) => v.kade));
    nyama(VSICHKI.filter((v) => tekstove(v.otg).some((x) => /undefined|NaN|\[object|\{LINK\}/.test(x))).map((v) => v.kade));
  });

  it("готовият текст е за пращане само с истински линк", () => {
    const gotovi = VSICHKI.flatMap((v) => v.otg.blokove.flatMap((b) => (b.vid === "gotov" ? [{ ...v, b }] : [])));
    expect(gotovi.length).toBeGreaterThan(100);
    // по tipove.ts: false стои, когато в текста липсва линкът. Репликите „Кажи му“ нямат място за линк, затова са отделно.
    const sLink = gotovi.filter(({ b }) => b.tekst.includes("promarketing.pw/r/") || b.tekst.includes(BEZ_LINK));
    nyama(sLink.filter(({ k, b }) => b.gotovZaPrashtane !== k.vlyazal).map((v) => v.kade));
    nyama(sLink.filter(({ k, b }) => k.vlyazal && !b.tekst.includes(LINK)).map((v) => v.kade));
    // постовете и съобщенията след „да“ носят линка; първото съобщение (sa-vapros) и първото писмо са само въпрос
    const bez = gotovi.filter((v) => !sLink.includes(v) && !(/^(?:sa-vapros|imeil)$/.test(v.kluch) && /презентация\?/.test(v.b.tekst)));
    nyama(bez.filter(({ kluch, b }) => b.kanal !== "chat" || /^(sa|post)-|^(saobshtenia|postove|imeil)$/.test(kluch)).map((v) => v.kade));
  });
});

describe("какво никога не се казва", () => {
  const redove = [...new Map(VSICHKI.flatMap((v) => tekstove(v.otg).map((x) => [x, v.kluch] as const))).entries(), ...TEMI.map((x) => [x.etiket, x.kluch] as const)];

  it.each(ZABRANENO)("%s", (_, re) => nyama(redove.filter(([x]) => re.test(x)).map(([x, kl]) => `${kl}: ${x}`)));

  it("никъде няма цена под минимума", () => {
    const ceni = [MIN_CENA, TAKSA_MARKETING, PODDRAZHKA_MESECHNO, ...USLUGI.flatMap((u) => [u.cena, u.mesechno, ...(u.niva ?? []).map((n) => n.suma)])];
    const komisioni = ceni.flatMap((c) => [c * KOMISIONA, c * KOMISIONA_POVISHENA]);
    // примерите в „Моите пари“: половин комисионна (плащане на две части) и три сделки на минимума
    const primeri = [(MIN_CENA * KOMISIONA) / 2, MIN_CENA * KOMISIONA * 3];
    // AI планът на клиента: 20–100 € на месец, плаща се на платформата
    const mozhe = new Set([PODDRAZHKA_MESECHNO, TAKSA_MARKETING, 20, 100, 0, ...komisioni, ...primeri]);
    const losho = redove.flatMap(([x, kl]) =>
      [...x.matchAll(/(\d[\d\s\u00a0\u202f]*(?:[.,]\d+)?)\s*(?:€|евро)/g)]
        .map((m) => Number(m[1].replace(/[\s\u00a0\u202f]/g, "").replace(",", ".")))
        .filter((n) => n < MIN_CENA && !mozhe.has(n))
        .map((n) => `${kl}: ${n} · ${x}`),
    );
    nyama(losho);
  });
});

/** Ключове на готови отговори извън темите. */
const IZVAN_TEMI: string[] = [KLUCH_DANNI, KLUCH_NERAZBRAN, KLUCH_NESIGUREN];

const pitai = (tekst: string): Rezultat => p.otgovori({ tekst }, NACHALO, VLYAZAL);
const stiga = (tekst: string, dopustimi: string[]) => expect(dopustimi, `„${tekst}“ → ${pitai(tekst).tema}`).toContain(pitai(tekst).tema);

describe("въпросите стигат до вярната тема", () => {
  const korpus = Object.entries(KORPUS).flatMap(([edra, l]) => l.map((x): [string, string] => [x, edra.split("+").flatMap((e) => EDRI[e.trim()]).join(" ")]));

  it("корпусът е цял", () => expect(korpus.length + DVUSMISLENI.length).toBe(336));
  it("допустимите ключове съществуват", () => {
    const vsichki = [...korpus, ...KRAINA, ...OBUCHENIE_PROBA, ...OBUCHENIE_ZAMKI, ...OSTATATSI, ...NOVI, ...NOVI_2, ...SLEPI_1, ...SLEPI_1_RODNINI, ...SLEPI_2, ...SLEPI_2_RODNINI, ...SLEPI_3, ...SLEPI_3_RODNINI, ...SLEPI_4, ...SLEPI_4_RODNINI, ...KAPANI, ...VUN, ...DVOIKI.flatMap(([a, ka, b, kb]): Red[] => [[a, ka], [b, kb]])].flatMap(([, l]) => l.split(" "));
    nyama(vsichki.filter((x) => !IZVAN_TEMI.includes(x) && !p.temaPoKluch(x)));
  });
  it.each(korpus)("корпус: „%s“", (x, l) => stiga(x, l.split(" ")));
  it.each(DVUSMISLENI)("двусмислено: „%s“ (%s) → %s", (x, _, kl) => stiga(x, [kl]));
  it.each(KRAINA)("крайна проверка: „%s“", (x, l) => stiga(x, l.split(" ")));
  it.each([...NOVI, ...NOVI_2])("ново: „%s“", (x, l) => stiga(x, l.split(" ")));
  it.each(OSTATATSI)("остатък: „%s“", (x, l) => stiga(x, l.split(" ")));
  it.each([...OBUCHENIE_PROBA, ...OBUCHENIE_ZAMKI])("обучението: „%s“", (x, l) => stiga(x, l.split(" ")));
  it.each([...SLEPI_1, ...SLEPI_1_RODNINI, ...SLEPI_2, ...SLEPI_2_RODNINI, ...SLEPI_3, ...SLEPI_3_RODNINI, ...SLEPI_4, ...SLEPI_4_RODNINI])("сляпа проба: „%s“", (x, l) => stiga(x, l.split(" ")));
  it.each(KAPANI)("капан: „%s“", (x, l) => stiga(x, l.split(" ")));
});

describe("близко звучащото не се бърка", () => {
  it.each(DVOIKI)("„%s“ (%s) не е „%s“ (%s)", (a, ka, b, kb) => {
    const [A, B] = [ka.split(" "), kb.split(" ")];
    expect(A.filter((x) => B.includes(x))).toEqual([]);
    stiga(a, A);
    stiga(b, B);
    expect(B).not.toContain(pitai(a).tema);
    expect(A).not.toContain(pitai(b).tema);
  });
});

describe("извън програмата няма уверен отговор", () => {
  it.each(VUN)("„%s“", (x, l) => {
    const r = pitai(x);
    stiga(x, l.split(" "));
    if (r.tema === KLUCH_NERAZBRAN || r.tema === KLUCH_NESIGUREN) expect(r.razbran).toBe(false);
  });
});
