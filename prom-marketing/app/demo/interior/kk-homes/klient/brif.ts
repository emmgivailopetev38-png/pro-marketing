// Сглобяването на брифа от отговорите: чисти функции без състояние.
// Правилата за противоречията се смятат наново при всяка промяна на отговор.

import { BROY, NE_ZNAM, PRIMERNI, VAPROSI, sVaprosi, type Otgovori, type Vapros } from "./vaprosi";

const ID_3D = "/demo/interior/kk-homes";

export const STILOVE: Record<string, { ime: string; opis: string; mostra: string[] }> = {
  A: { ime: "Топъл дъб", opis: "Светъл дъб, топло бяло, бежово.", mostra: ["#d9bf94", "#f1ede4", "#cdc6ba"] },
  B: { ime: "Графит и орех", opis: "Тъмен орех, графит, черни акценти.", mostra: ["#4a3426", "#2e3033", "#141414"] },
  C: { ime: "Неокласика", opis: "Бели стени с рамки от лайсни, паркет рибена кост, мрамор, бежово капитонирано легло.", mostra: ["#f4f1ea", "#c9b48d", "#e3ddd0"] },
};

export function izbrani(a: Otgovori, id: string): string[] {
  return a[id] ?? [];
}
export const ima = (a: Otgovori, id: string, v: string) => izbrani(a, id).includes(v);
export const parvi = (a: Otgovori, id: string) => izbrani(a, id)[0];

function malko(s: string): string {
  return /^[А-ЯA-Z](?![А-ЯA-Z]| ·)/.test(s) ? s[0].toLowerCase() + s.slice(1) : s;
}

/** Текстът на избраното, с малка буква в началото. */
export function t(a: Otgovori, id: string): string {
  const v = VAPROSI.find((x) => x.id === id);
  const ids = izbrani(a, id);
  if (!v || ids.length === 0) return "без отговор";
  if (ids.includes(NE_ZNAM)) return "още не е решено";
  return ids.map((i) => malko(v.opcii.find((o) => o.id === i)?.t ?? i)).join(", ");
}

export function otgovorena(a: Otgovori, id: string): boolean {
  return izbrani(a, id).length > 0;
}
export const broiOtgovoreni = (a: Otgovori) => VAPROSI.filter((v) => otgovorena(a, v.id)).length;
export const broiSekcia = (a: Otgovori, sek: string) => sVaprosi(sek).filter((v) => otgovorena(a, v.id)).length;
export const sekciaGotova = (a: Otgovori, sek: string) => broiSekcia(a, sek) === sVaprosi(sek).length;
export const vsichkoGotovo = (a: Otgovori) => broiOtgovoreni(a) === BROY;

/** Липсващите отговори се допълват с примерните; своите остават. */
export function dopalni(a: Otgovori): Otgovori {
  const r: Otgovori = { ...PRIMERNI };
  for (const v of VAPROSI) if (otgovorena(a, v.id)) r[v.id] = a[v.id];
  return r;
}

export type Protivorechie = { id: string; zaglavie: string; tekst: string; predlozhenie: string };

export function protivorechiya(a: Otgovori): Protivorechie[] {
  const r: Protivorechie[] = [];
  const vana = ima(a, "dush_vana", "vana") || ima(a, "dush_vana", "dvete");
  if (vana && ima(a, "razmer", "180x160")) {
    r.push({
      id: "vana",
      zaglavie: "Иска вана, а банята е 1,80 × 1,60 м",
      tekst: "Вана 170 × 70 заема почти цялата стена и не оставя място за мивка и пералня.",
      predlozhenie: "Предложение: душ 90 × 90 със стъклена преграда и ниша с LED.",
    });
  }
  if (ima(a, "ostrov", "ostrov") && ima(a, "gotvene", "pochti_ne")) {
    r.push({
      id: "ostrov",
      zaglavie: "Иска остров, а почти не готви",
      tekst: "Островът взема най-много място и почти не се ползва за готвене.",
      predlozhenie: "Предложение: полуостров с 2 стола към дневната.",
    });
  }
  if (ima(a, "lyubimci", "kuche") && ima(a, "pod", "svetal")) {
    r.push({
      id: "kuche",
      zaglavie: "Има куче и иска светъл под",
      tekst: "По светъл под драскотините от ноктите се виждат най-много.",
      predlozhenie: "Предложение: матов паркет с износоустойчив лак на тон по-тъмен.",
    });
  }
  if (ima(a, "peralnya", "banya") && ima(a, "razmer", "180x160")) {
    r.push({
      id: "peralnya",
      zaglavie: "Иска пералня в банята, а тя е 1,80 × 1,60 м",
      tekst: "Пред пералнята трябват поне 0,7 м свободно място, а в такава баня няма откъде.",
      predlozhenie: "Предложение: пералнята в килера, в банята остава ниша за кошница.",
    });
  }
  if (parvi(a, "stil") === "B" && ima(a, "ne_haresva", "tamni")) {
    r.push({
      id: "tamni",
      zaglavie: "Избира „Графит и орех“ и отбелязва тъмните стени като нехаресани",
      tekst: "Стил B е тъмен по замисъл и стените му са графитени.",
      predlozhenie: "Предложение: графитът остава на пода и кухнята, стените са топло бели.",
    });
  }
  return r;
}

/** Въпросите, които остават за срещата: без отговор или с „още не знам“. */
export function ostavat(a: Otgovori): Vapros[] {
  return VAPROSI.filter((v) => !otgovorena(a, v.id) || ima(a, v.id, NE_ZNAM));
}

const NACHALNI = { variant: "A", banya: "300x200", gotvene: "ponyakoga", gosti: "petak", kuche: "ne" };

/** Връзката към 3D демото по договора: id-та от danni.ts, липсващото е началната стойност. */
export function url3d(a: Otgovori): string {
  const p = new URLSearchParams();
  p.set("ot", "klient");
  const s = parvi(a, "stil");
  p.set("variant", s === "A" || s === "B" || s === "C" ? s : NACHALNI.variant);
  const b = parvi(a, "razmer");
  p.set("banya", b === "300x200" || b === "240x180" || b === "180x160" ? b : NACHALNI.banya);
  const g = parvi(a, "gotvene");
  p.set("gotvene", g === "pochti_ne" || g === "ponyakoga" || g === "vseki_den" ? g : NACHALNI.gotvene);
  const gs = parvi(a, "gosti");
  p.set("gosti", gs === "ryadko" || gs === "petak" ? gs : NACHALNI.gosti);
  p.set("kuche", ima(a, "lyubimci", "kuche") ? "da" : "ne");
  return `${ID_3D}?${p.toString()}`;
}

export type Staia = { ime: string; ikona: string; redove: string[] };

export function resheniaPoStai(a: Otgovori): Staia[] {
  const gotvi = t(a, "gotvene");
  return [
    { ime: "Дневна и трапеза", ikona: "🛋", redove: [
      `Диван: ${t(a, "divan")}. ТВ: ${t(a, "tv")}.`,
      `Маса: ${t(a, "masa")}. Гости: ${t(a, "gosti")}.`,
      `Стени: ${t(a, "steni")}. Лайсни: ${t(a, "lajsni")}.`,
    ] },
    { ime: "Кухня", ikona: "🍳", redove: [
      `Готвене: ${gotvi}. Кухненски остров: ${t(a, "ostrov")}.`,
      `Вградени: ${t(a, "uredi")}. Съдомиялна: ${t(a, "sudomiyalna")}.`,
      `Фурна: ${t(a, "furna_pos")}. Плот: ${t(a, "plot")}. Шкафове: ${t(a, "drazhki")}.`,
    ] },
    { ime: "Спалня", ikona: "🛏", redove: [
      `Легло: ${t(a, "leglo")}. Табла: ${t(a, "tabla")}.`,
      `Гардероб: ${t(a, "garderob_sp")}. Нощни шкафчета: ${t(a, "nosht")}.`,
    ] },
    { ime: "Детска или гости", ikona: "🧸", redove: ima(a, "staya_za", "ne")
      ? [`Трета стая: ${t(a, "staya_za")}.`]
      : [`Трета стая: ${t(a, "staya_za")}.`, `Легло: ${t(a, "leglo_d")}. Бюро: ${t(a, "byuro")}. Играчки: ${t(a, "igrachki")}.`] },
    { ime: "Баня", ikona: "🚿", redove: [
      `Размер по план: ${t(a, "razmer")}. Душ или вана: ${t(a, "dush_vana")}.`,
      `Пералня: ${t(a, "peralnya")}. Тоалетна: ${t(a, "toaletna")}.`,
      `Плочки: ${t(a, "plochki")}. Огледало: ${t(a, "ogledalo")}. Ниши в душа: ${t(a, "nishi")}.`,
    ] },
    { ime: "Антре и килер", ikona: "🚪", redove: [
      `Антре: ${t(a, "antre_neshta")}. Обувки: ${t(a, "obuvki")}.`,
      `Килер: ${t(a, "kiler")}. Какво държи: ${t(a, "kiler_cel")}.`,
    ] },
    { ime: "Техника и осветление", ikona: "💡", redove: [
      `Климатик: ${t(a, "klimatici")}. Умен дом: ${t(a, "umen_dom")}.`,
      `Осветление: ${t(a, "svetlini")}. Контакти: ${t(a, "kontakti")}. LED по тавана: ${t(a, "led")}.`,
    ] },
  ];
}

export function kartaNaKlienta(a: Otgovori): string[] {
  return [
    `Цел: ${t(a, "tsel")}. Нанасяне: ${t(a, "vlizane")}.`,
    `Хора: ${t(a, "hora")}. Деца: ${t(a, "deca")}. Любимци: ${t(a, "lyubimci")}.`,
    `Работа от вкъщи: ${t(a, "rabota")}. Решава: ${t(a, "reshava")}.`,
    `Бюджет за обзавеждането (примерно): ${t(a, "byudzhet")}.`,
    `Най-важно: ${t(a, "prioritet")}. Не харесва: ${t(a, "ne_haresva")}.`,
  ];
}
