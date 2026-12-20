// Материалите на варианта: класът избира артикула, отметките избират марката.
// Essential: артикулът от варианта, после Premium. Premium: обратно.
// Взима се първият с разрешена марка (или без марка); при смяна има бележка.

import { imeMarka, produkt, variant, type Produkt, type Vid } from "./danni";
import type { MatKlyuch, MaterialInfo, Vhod } from "./tipove";

// Слотовете, които сметката и 3D-то ползват (продукт за всеки).
export type Izbor = {
  pod: Produkt;
  podBanya: Produkt;
  plochkiStena: Produkt;
  boyaStena: Produkt;
  boyaTavan: Produkt;
  grund: Produkt;
  akcent: Produkt;
  frontDolen: Produkt;
  frontGoren: Produkt;
  korpus: Produkt;
  dekor: Produkt;
  plot: Produkt;
  vrata: Produkt;
  smesitelMivka: Produkt;
  smesitelDush: Produkt;
  smesitelKuhnya: Produkt;
  ramkaWc: Produkt;
  wc: Produkt;
  kuhnyaMivka: Produkt;
  panta: Produkt;
  chekmedzhe: Produkt;
  podlozhka: Produkt;
  pervaz: Produkt;
  lepilo: Produkt;
  fuga: Produkt;
  hidro: Produkt;
};

export const IMENA_SLOT: Record<keyof Izbor, string> = {
  pod: "Подът",
  podBanya: "Плочките за пода",
  plochkiStena: "Плочките за стените",
  boyaStena: "Боята на стените",
  boyaTavan: "Боята за тавана",
  grund: "Грундът",
  akcent: "Стената зад леглото",
  frontDolen: "Долните фронтове",
  frontGoren: "Горните фронтове",
  korpus: "Корпусите",
  dekor: "Мебелите по поръчка",
  plot: "Плотът",
  vrata: "Вратите",
  smesitelMivka: "Смесителят на мивката",
  smesitelDush: "Душът",
  smesitelKuhnya: "Смесителят в кухнята",
  ramkaWc: "Структурата за тоалетната",
  wc: "Тоалетната",
  kuhnyaMivka: "Кухненската мивка",
  panta: "Пантите",
  chekmedzhe: "Чекмеджетата",
  podlozhka: "Подложката",
  pervaz: "Первазът",
  lepilo: "Лепилото",
  fuga: "Фугата",
  hidro: "Хидроизолацията",
};

// Подредбата на кандидатите за един артикул според класа.
export function kandidati(id: string, klas: Vhod["klas"]): Produkt[] {
  const p = produkt(id);
  const pr = p.premium ? produkt(p.premium) : null;
  const red = klas === "premium" && pr ? [pr, p] : pr ? [p, pr] : [p];
  return red;
}

// Артикул по клас и отметки, без бележка (за мивките и огледалата по размер).
export function vzemi(id: string, vhod: Vhod): Produkt {
  const mahnati = new Set(vhod.bezMarki);
  const ks = kandidati(id, vhod.klas);
  return ks.find((p) => !p.marka || !mahnati.has(p.marka)) ?? ks[0];
}

// Кой артикул от варианта отива във всеки слот (за Essential).
export function slotove(vhod: Vhod): [keyof Izbor, string][] {
  const v = variant(vhod.variant);
  return [
    ["pod", vhod.kuche === "da" ? v.podVinil : v.podDarvo],
    ["podBanya", v.plochkiPod],
    ["plochkiStena", v.plochkiStena],
    ["boyaStena", v.boyaStena],
    ["boyaTavan", "boya-tavan"],
    ["grund", "boya-grund"],
    ["akcent", v.akcent],
    ["frontDolen", v.frontDolen],
    ["frontGoren", v.frontGoren],
    ["korpus", v.korpus],
    ["dekor", v.dekor],
    ["plot", v.plot],
    ["vrata", v.vrata],
    ["smesitelMivka", v.smesitelMivka],
    ["smesitelDush", v.smesitelDush],
    ["smesitelKuhnya", v.smesitelKuhnya],
    ["ramkaWc", v.ramkaWc],
    ["wc", "bs-wc"],
    ["kuhnyaMivka", "kuhnya-mivka"],
    ["panta", "by-panta"],
    ["chekmedzhe", "by-chekmedzhe"],
    ["podlozhka", "podlozhka"],
    ["pervaz", "pervaz"],
    ["lepilo", "lepilo"],
    ["fuga", "fuga"],
    ["hidro", "hidro"],
  ];
}

export function izberi(vhod: Vhod): { izbor: Izbor; marki: string[] } {
  const mahnati = new Set(vhod.bezMarki);
  const marki: string[] = [];

  const slot = (k: keyof Izbor, id: string): Produkt => {
    const ks = kandidati(id, vhod.klas);
    const parvi = ks[0];
    const ok = ks.find((p) => !p.marka || !mahnati.has(p.marka));
    if (ok && ok.id === parvi.id) return ok;
    if (ok) {
      marki.push(`${IMENA_SLOT[k]}: ${imeMarka(parvi)} е махната → ${imeMarka(ok)} „${ok.ime}“`);
      return ok;
    }
    const n = `${IMENA_SLOT[k]}: ${imeMarka(parvi)} е махната, друга марка за това няма → остава „${parvi.ime}“`;
    if (!marki.includes(n)) marki.push(n);
    return parvi;
  };

  const izbor = Object.fromEntries(slotove(vhod).map(([k, id]) => [k, slot(k, id)])) as Izbor;
  return { izbor, marki };
}

const SIVO: Vid = { tip: "plosko", cvyat: "#cfcac2", grub: 0.6 };

function otProdukt(p: Produkt): MaterialInfo {
  return { produktId: p.id, ime: p.ime, marka: imeMarka(p), vid: p.vid ?? SIVO };
}

const plat = (ime: string, cvyat: string, grub = 0.9): MaterialInfo => ({ ime, vid: { tip: "plosko", cvyat, grub } });

export function sglobiMateriali(vhod: Vhod, izbor: Izbor): Record<MatKlyuch, MaterialInfo> {
  const v = variant(vhod.variant);
  const wc = izbor.wc;
  return {
    pod: otProdukt(izbor.pod),
    podBanya: otProdukt(izbor.podBanya),
    plochkiStena: otProdukt(izbor.plochkiStena),
    boyaStena: otProdukt(izbor.boyaStena),
    boyaTavan: otProdukt(izbor.boyaTavan),
    akcent: otProdukt(izbor.akcent),
    frontDolen: otProdukt(izbor.frontDolen),
    frontGoren: otProdukt(izbor.frontGoren),
    korpus: otProdukt(izbor.korpus),
    dekor: otProdukt(izbor.dekor),
    plot: otProdukt(izbor.plot),
    vrata: otProdukt(izbor.vrata),
    metalSmesitel: otProdukt(izbor.smesitelMivka),
    metalMebeli: { ime: "Метал на мебелите", vid: { tip: "plosko", cvyat: v.metalMebeli, grub: 0.42 } },
    keramika: { produktId: wc.id, ime: "Бяла санитарна керамика", marka: imeMarka(wc), vid: wc.vid ?? { tip: "keramika", cvyat: "#f7f7f4" } },
    staklo: { ime: "Стъкло 8 мм", vid: { tip: "plosko", cvyat: "#dfe9ec", grub: 0.05 } },
    uredi: { ime: "Уреди: тъмно стъкло и инокс", vid: { tip: "plosko", cvyat: "#26282b", grub: 0.28 } },
    ogledalo: { ime: "Огледало", vid: { tip: "plosko", cvyat: "#d4dbde", grub: 0.03 } },
    divan: plat("Текстил на дивана", v.tekstil.divan),
    zavivka: plat("Завивка", v.tekstil.zavivka),
    vazglavnici: plat("Възглавници", v.tekstil.vazglavnici),
    kilim: plat("Килим", v.tekstil.kilim, 0.95),
    zavesi: plat("Завеси", v.tekstil.zavesi, 0.88),
  };
}
