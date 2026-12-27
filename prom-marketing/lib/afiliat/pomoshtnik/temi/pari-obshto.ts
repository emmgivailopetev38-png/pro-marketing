/* Общото за темите за парите: бутоните, редовете с числа и сметачката. Числата са от lib/site/targovci.ts. */

import { skelet } from "@/lib/chatbot/gotovi/skelet";
import { evro, KOMISIONA, KOMISIONA_POVISHENA, komisiona, MIN_CENA, PAKETI, PRAG_POVISHENA, START } from "@/lib/site/targovci";
import { IVAILO, kam, o, stranica } from "../blokove";
import { razberi, smetniGrupi, type Grupa, type Smetnato } from "../smetni";
import { sDdsNachalo, sDdsRed } from "../smetka-dds";
import type { Blok, Buton, Chisla, Kontekst, Otgovor } from "../tipove";

export const PITAI: Buton = { ...IVAILO, glaven: true };
export const KOLKO = kam("Колко получавам", "kolko-poluchavam");
export const KOGA = kam("Кога получавам парите", "koga-plashtate");
export const KAK = kam("Как се изплаща", "kak-plashtate");
export const SMETNI = kam("Сметни ми комисионната", "smetachka");
export const MOITE = kam("Моите пари", "moite-pari");
export const MESECHNO = kam("Месечната комисионна", "mesechno");
export const DOGOVOR = kam("Има ли договор с мен", "dogovor-partnyor");
export const CENI = stranica("Цени и моите %", "/afiliat/ceni");
export const NACHALO_STR = stranica("Виж сумите", "/afiliat");

export const pr = (d: number): string => `${Math.round(d * 1000) / 10}`.replace(".", ",") + " %";
export const OSNOVEN = pr(KOMISIONA);
export const VISOK = pr(KOMISIONA_POVISHENA);
/** Двете цени на стартовия пакет: минимумът и за по-голяма фирма. */
export const NIVA = (START.niva ?? []).map((n) => n.suma);
/** Кога се превежда, дума по дума от USLOVIA (lib/afiliat/tekstove.ts); pari.test.ts го сверява. */
export const DO_KOGA = "до 10-о число на следващия месец, след като клиентът плати";
export const BEZ_DDS = "Сумите са без ДДС.";
export const red = (etiket: string, stoinost: string) => ({ etiket, stoinost });
export const chisla = (redove: { etiket: string; stoinost: string }[]): Blok => ({ vid: "chisla", redove });
export const sdelki = (n: number): string => (n === 1 ? "1 сделка" : `${n} сделки`);

/** Колко сделки остават на основния процент, преди да тръгне по-високият. */
export function doPoVisokiya(c: Chisla): string {
  const ostavat = PRAG_POVISHENA - 1 - c.zatvoreni;
  if (ostavat <= 0) return `Следващата ти сделка е на ${VISOK}.`;
  return `Още ${sdelki(ostavat)} на ${OSNOVEN}, после ставаш на ${VISOK}.`;
}

/* ── Сметачката ─────────────────────────────────────────────────────────────── */

export function primerNaPaketite(k: Kontekst): Otgovor {
  return o(
    [
      `От най-малката сделка, ${evro(MIN_CENA)}, твоите са ${evro(komisiona(MIN_CENA))}. Напиши ми друга сума и ще я сметна, например „3 сделки по ${NIVA[1] ?? MIN_CENA}“.`,
      chisla([
        ...NIVA.map((s) => red(`Сделка за ${evro(s)}`, `${evro(komisiona(s))} · от ${PRAG_POVISHENA}-ата ${evro(komisiona(s, KOMISIONA_POVISHENA))}`)),
        ...PAKETI.filter((p) => p.mesechno > 0).map((p) => red(p.kratko ?? p.ime, `и ${evro(komisiona(p.mesechno))} на месец`)),
      ]),
      `${BEZ_DDS} Месечното е ${OSNOVEN} от това, което клиентът ни плаща всеки месец.`,
    ],
    [k.vlyazal && CENI, KOLKO, KOGA, MESECHNO],
  );
}

export const redZaGrupa = (g: Smetnato): { etiket: string; stoinost: string } => red(`${sdelki(g.broi)} ${g.broi === 1 ? "за" : "по"} ${evro(g.suma)}`, evro(g.komisiona));

const leva = (n: number): string => evro(n).replace("€", "лв.");
/** „5 000 лв. са 2 556,46 €“ за всяка сума, написана в левове. */
const prevarnati = (grupi: Grupa[]): string =>
  grupi
    .flatMap((g) => (g.leva === undefined || g.suma === null ? [] : [`${leva(g.leva)} са ${evro(g.sDds ?? g.suma)}`]))
    .join(", ");

export function smetachka(k: Kontekst, vapros: string): Otgovor {
  // „защо 12“: пита за процента, а не за 12 сделки
  if (/(?:^| )za6to(?: |$)/.test(skelet(vapros)))
    return o(
      `Процентът е ${OSNOVEN} за първите ${PRAG_POVISHENA - 1} затворени сделки и ${VISOK} за всяка от ${PRAG_POVISHENA}-ата нататък. Първите ${PRAG_POVISHENA - 1} си остават на ${OSNOVEN}.`,
      [KOLKO, KOGA, k.vlyazal && MOITE],
    );
  const r = razberi(vapros);
  if (r.smeseni) return o("Напиши ми сумата само в евро и ще я сметна.", [KOLKO, KOGA, MESECHNO]);
  if (r.grupi.length === 0) return primerNaPaketite(k);
  const zatvoreni = k.chisla?.zatvoreni ?? 0;
  const s = smetniGrupi(r, zatvoreni);
  const obshto = Math.round(s.reduce((x, g) => x + g.komisiona, 0) * 100) / 100;

  if (r.mesechno) {
    return o(
      [
        sDdsRed(r.grupi),
        `Това са ${evro(obshto)} на месец за теб, докато клиентът плаща.`,
        r.leva && prevarnati(r.grupi) && `Цените ни са в евро: ${prevarnati(r.grupi)}.`,
        chisla(s.map((g) => red(`${OSNOVEN} от ${evro(g.suma)}${g.broi > 1 ? ` при ${g.broi} клиенти` : ""}`, `${evro(g.komisiona)} на месец`))),
        `${BEZ_DDS} От AI плана комисионна няма.`,
      ],
      [MESECHNO, KOLKO, KOGA],
    );
  }

  const broi = s.reduce((x, g) => x + g.broi, 0);
  const podMinimuma = s.some((g) => g.podMinimuma);
  const edna = s.length === 1 && broi === 1;
  const g = s[0];
  // Написал е 12 % или сделката е пета: водещото число е неговото
  const iskaVisokiya = r.procent !== null && r.procent / 100 === KOMISIONA_POVISHENA;
  const procentTuk = iskaVisokiya ? KOMISIONA_POVISHENA : r.procent !== null && r.procent / 100 === KOMISIONA && r.nomer === null ? KOMISIONA : g.poProcent[0].procent;

  // Под минимума сметката е от минимума, затова превръщането стои отделно от комисионната
  const evroRed = r.leva && prevarnati(r.grupi) ? `Цените ни са в евро${edna && !podMinimuma && !r.sDds ? ". " : ": "}${prevarnati(r.grupi)}` : null;
  // „4 680 € с ДДС са 3 900 € без ДДС, твоите 10 % са 390 €“: при една сделка всичко е в едно изречение
  const ddsVUvoda = r.sDds && edna && !podMinimuma;
  const uvod = ddsVUvoda
    ? `${sDdsNachalo(r.grupi)}, твоите ${pr(procentTuk)} са ${evro(komisiona(g.suma, procentTuk))}.`
    : edna && evroRed && !podMinimuma
    ? `${evroRed} и от тях твоите ${pr(procentTuk)} са ${evro(komisiona(g.suma, procentTuk))}.`
    : edna
    ? `От сделка за ${evro(g.suma)} твоите ${pr(procentTuk)} са ${evro(komisiona(g.suma, procentTuk))}.`
    : r.ili
      ? "Ето твоето от всяка поотделно:"
      : `От ${broi} сделки комисионната е общо ${evro(obshto)}.`;

  const redove = edna
    ? [red(`${OSNOVEN}, първите ${PRAG_POVISHENA - 1} сделки`, evro(komisiona(g.suma))), red(`${VISOK}, от ${PRAG_POVISHENA}-ата нататък`, evro(komisiona(g.suma, KOMISIONA_POVISHENA)))]
    : [
        ...s.flatMap((x) => (x.poProcent.length > 1 ? x.poProcent.map((p) => red(`${sdelki(p.broi)} по ${evro(x.suma)} на ${pr(p.procent)}`, evro(p.komisiona))) : [redZaGrupa(x)])),
        // при една група с един процент сборът е същият ред
        ...(r.ili || (s.length === 1 && s[0].poProcent.length === 1) ? [] : [red("Общо", evro(obshto))]),
      ];

  // Решение 75 (Ивайло, 27.12.2026)
  const drugProcent = r.procent !== null && r.procent / 100 !== KOMISIONA && !iskaVisokiya;
  return o(
    [
      evroRed && (ddsVUvoda || !edna || podMinimuma) && `${evroRed}.`,
      !ddsVUvoda && sDdsRed(r.grupi),
      podMinimuma && `Под ${evro(MIN_CENA)} не продаваме, затова смятам от ${evro(MIN_CENA)}.`,
      drugProcent && `Условията са еднакви за всички: ${OSNOVEN}, а от ${PRAG_POVISHENA}-ата затворена сделка ${VISOK}. Смятам с тях.`,
      uvod,
      chisla(redove),
      [
        BEZ_DDS,
        !edna && zatvoreni > 0 && r.nomer === null && (zatvoreni === 1 ? "Броя ги след твоята 1 затворена сделка." : `Броя ги след твоите ${zatvoreni} затворени сделки.`),
        r.grupi.every((x) => x.suma === null) && `Взех най-малката сделка, ${evro(MIN_CENA)}.`,
      ]
        .filter(Boolean)
        .join(" "),
    ],
    [k.vlyazal ? CENI : KOLKO, KOGA, MESECHNO, k.vlyazal && MOITE],
  );
}

export const CIFRI = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];
/** В скелета „ч“ е 4, а „ш“ е 6: „4*“ би хванало „чакам“, затова след тях трябва цифра или край. */
export const CHISLO = CIFRI.flatMap((c) => (c === "4" || c === "6" ? [`${c}!`, ...["0", ...CIFRI].map((x) => `${c}${x}*`)] : [`${c}*`]));
/** Числа с поне 2 цифри („39*“ е и 3900): „12 % от 5-ата“ не е сметка. */
export const DVE_CIFRI = CIFRI.flatMap((a) => ["0", ...CIFRI].map((b) => a + b));
export const sCifra = (frazi: string[], cifri = CHISLO): string[] => frazi.flatMap((f) => cifri.map((c) => f.replace("#", c)));
/** Голо число: не бива да хваща „90“ (дните) и процентите. */
export const GOLI = DVE_CIFRI.filter((x) => !["10", "12", "50", "90"].includes(x)).map((x) => `${x}*`);
export const SUMI = DVE_CIFRI.map((x) => `${x}*`);

/* ── Темите ─────────────────────────────────────────────────────────────────── */
