// @vitest-environment node
/**
 * Общите блокове, събрани в три пробни образеца: проект, месечни услуги, потребител.
 * Хваща препратка към липсващ член и непознато поле, преди авторът на истинския образец да стигне до тях.
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { sglobiDogovor } from "../podgotovka-rules";
import { POLETA_AKADEMIA, POLETA_CENA_PROEKT, POLETA_MESECHNI, POLE_DOP_UGOVORKI, POLE_SROK_PROEKT, poletaKlient } from "../poleta";
import { proveriObrazec } from "../proverka-rules";
import { chuzhdZnak, pochisti } from "../schema";
import { kanonichenTekst } from "../sglobi-rules";
import { KLIENTI_BIZNES, type Danni, type Obrazec } from "../tipove";
import * as O from "./obshti";
import { PRIMEREN_KONTEKST, primerDanni } from "./primer";

const RABOTNA = "/private/tmp/claude-501/s/927991633793/scratchpad";
const PAPKA = process.env.DOGOVOR_TEKST_DIR || path.join(existsSync(RABOTNA) ? RABOTNA : tmpdir(), "dogovori-tekst");

const obsht = { versia: "proba", ime: "Пробен договор", za_kogo: "проба" };
const AGENT = { pole: "usluga_agent", e: true };
const MARKETING = { pole: "usluga_marketing", e: true };

const PROEKT: Obrazec = {
  ...obsht,
  vid: "sistema",
  klienti: KLIENTI_BIZNES,
  poleta: [...poletaKlient(KLIENTI_BIZNES), ...POLETA_CENA_PROEKT, POLE_SROK_PROEKT, ...O.POLETA_OBSHTI_BIZNES, POLE_DOP_UGOVORKI],
  spisaci: [{ klyuch: "obhvat", etiket: "Обхват", min: 1, max: 30 }, { klyuch: "kriterii", etiket: "Проверки", min: 1, max: 30 }],
  blokove: [
    ...O.SHAPKA,
    O.CHLEN_SROK_PROEKT, O.CHLEN_CENA_PROEKT, O.CHLEN_PLASHTANE, O.CHLEN_ZABAVA, O.chlenSadeistvie([{ tekst: "пробна точка;" }]), O.CHLEN_DOSTAVCHICI, O.CHLEN_REZULTAT,
    O.CHLEN_PRIEMANE, O.CHLEN_GARANCIA_DEFEKTI, O.CHLEN_PROMENI, O.CHLEN_PRAVA, O.CHLEN_DANNI_KLIENT, O.CHLEN_POVERITELNOST, O.CHLEN_LICHNI_DANNI,
    O.chlenAi([O.AI_ROLYA.gotov_instrument, O.AI_ROLYA.po_porachka]), O.CHLEN_AI_AGENT, O.chlenOtgovornost("proekt"), O.chlenPrekratyavane("proekt"), O.chlenPosledici("proekt"),
    ...O.KRAI,
    ...O.prilozhenieSpecifikacia({ kriterii: true, ne_vlizat: [{ tekst: "Пробно изключение." }] }), ...O.PRILOZHENIE_LICHNI_DANNI, ...O.PRILOZHENIE_PROTOKOL,
  ],
  saglasia: [...O.SAGLASIA_OBSHTI, O.SAGLASIE_REFERENCIA],
};
const MESECHNI: Obrazec = {
  ...obsht,
  vid: "mesechni",
  klienti: KLIENTI_BIZNES,
  poleta: [...poletaKlient(KLIENTI_BIZNES), ...POLETA_MESECHNI, ...O.POLETA_OBSHTI_BIZNES, POLE_DOP_UGOVORKI],
  spisaci: [{ klyuch: "obhvat", etiket: "Обхват", min: 1, max: 30 }],
  blokove: [
    ...O.SHAPKA,
    O.CHLEN_SROK_MESECHNI, O.CHLEN_CENA_MESECHNI, O.CHLEN_PLASHTANE, O.CHLEN_ZABAVA, O.CHLEN_INDEKSACIA, O.chlenSadeistvie(), O.CHLEN_DOSTAVCHICI, O.CHLEN_REZULTAT,
    O.CHLEN_DANNI_KLIENT, O.CHLEN_POVERITELNOST, O.CHLEN_LICHNI_DANNI,
    O.chlenAi([O.sAko(O.AI_ROLYA.nash_produkt, AGENT), O.sAko(O.AI_ROLYA.marketing, MARKETING)], { obuchenie: false }), O.sAko(O.CHLEN_AI_AGENT, AGENT), O.sAko(O.CHLEN_AI_SADARZHANIE, MARKETING),
    O.chlenOtgovornost("mesechni"), O.chlenPrekratyavane("mesechni"), O.chlenPosledici("mesechni"),
    ...O.KRAI,
    ...O.prilozhenieSpecifikacia(), ...O.PRILOZHENIE_LICHNI_DANNI,
  ],
  saglasia: O.SAGLASIA_OBSHTI,
};
const POTREBITEL: Obrazec = {
  ...obsht,
  vid: "akademia_fl",
  klienti: ["fizichesko_lice"],
  poleta: [...poletaKlient(["fizichesko_lice"]), ...POLETA_AKADEMIA, POLE_DOP_UGOVORKI],
  spisaci: [],
  blokove: [...O.SHAPKA, ...O.KRAI],
  saglasia: O.SAGLASIA_OBSHTI,
};

const VARIANTI: Danni[] = [
  {},
  { dop_ugovorki: "Примерна уговорка" },
  { lice_kontakt: "Анна Примерова", ne_vklyuchva: "Снимки", danni_dostavchici: "Пример ООД, хостинг, България" },
  { shema_plashtane: "tri_vnoski" },
  { evropeisko_finansirane: true },
  { vies_proveren: false },
  { usluga_agent: true, usluga_marketing: false },
  { usluga_agent: false, usluga_marketing: false },
  { cena_vnedryavane: 500 },
  { plateno_predi: 200 },
];

const PROBI = { proekt: PROEKT, mesechni: MESECHNI, potrebitel: POTREBITEL };
const tekst = (o: Obrazec, k = o.klienti[0], v: Danni = {}, targovec: string | null = "Петър Примеров") => {
  const poznati = Object.fromEntries(Object.entries(v).filter(([kl]) => o.poleta.some((p) => p.klyuch === kl)));
  const { danni, greshki } = pochisti(o, primerDanni(o, k, poznati));
  expect(greshki, JSON.stringify(v)).toEqual({});
  return kanonichenTekst(sglobiDogovor(o, danni, { ...PRIMEREN_KONTEKST, targovec }));
};

describe("общите блокове", () => {
  for (const [ime, o] of Object.entries(PROBI)) {
    it(`${ime}: ключовете са познати и се сглобява за всеки клиент`, () => {
      expect(proveriObrazec(o)).toEqual([]);
      for (const k of o.klienti)
        for (const v of VARIANTI.filter((x) => k !== "firma_izvan_es" || !x.shema_plashtane))
          for (const t of [tekst(o, k, v), tekst(o, k, v, null)]) {
            expect(t).not.toMatch(/\{\{|\}\}|undefined|\bnull\b|NaN|\[object|ЗАГОТОВКА|………/);
            expect(chuzhdZnak(t)).toBeNull();
          }
      mkdirSync(PAPKA, { recursive: true });
      writeFileSync(path.join(PAPKA, `obshti-${ime}.txt`), tekst(o));
      const blanka = kanonichenTekst(sglobiDogovor(o, { poleta: {}, spisaci: {} }, { blanka: true }));
      expect(blanka).toContain("Допълнителни уговорки");
      writeFileSync(path.join(PAPKA, `obshti-${ime}-blanka.txt`), blanka);
    });
  }

  it("ДДС текстът следва вида на клиента", () => {
    expect(tekst(PROEKT, "targovec")).toContain("ДДС 20 %");
    expect(tekst(PROEKT, "firma_es")).toContain("обратно начисляване");
    expect(tekst(PROEKT, "firma_es", { vies_proveren: false })).toContain("ДДС 20 %");
    expect(tekst(MESECHNI, "firma_izvan_es")).not.toContain("обратно начисляване");
  });

  it("платеното преди подписа се приспада само когато е вписано", () => {
    for (const o of [PROEKT, MESECHNI]) {
      expect(tekst(o)).not.toContain("Преди подписването");
      expect(tekst(o, "targovec", { plateno_predi: 200 })).toMatch(/Преди подписването, на 21\.12\.2026 г\., .* 200,00 €.*приспада/);
    }
  });

  it("потребителят не получава бизнес уговорки", () => {
    const t = tekst(POTREBITEL);
    expect(t).not.toMatch(/Възложител|неустойка|гр\. Русе\.|заменя предишните/);
    expect(t).toContain("Комисията за защита на потребителите");
  });

  it("без търговец няма потвърждаване на представител", () => {
    for (const o of [PROEKT, MESECHNI, POTREBITEL]) {
      expect(tekst(o)).toMatch(/още веднъж/);
      expect(tekst(o, o.klienti[0], {}, null)).not.toMatch(/още веднъж|Представителят/);
    }
  });

  it("числата по подразбиране идват само от stoinosti.ts", () => {
    // цифра до мерна дума, писана на ръка в текста на блок
    expect(JSON.stringify(Object.values(PROBI).map((o) => o.blokove)).match(/\d+ ?(%|€|дни|ден|работни|месец|година|години|часа)/g)).toBeNull();
  });
});
