// Материалите на варианта: първият продукт от разрешена марка; бележка при смяна.

import { KATEGORII, marka, produkt, variant, type Produkt, type Vid } from "./danni";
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
  podlozhka: Produkt;
  pervaz: Produkt;
  lepilo: Produkt;
  fuga: Produkt;
  hidro: Produkt;
};

const IMENA_SPISAK: Record<"podBanya" | "plochkiStena" | "korpus" | "dekor", string> = {
  plochkiStena: "Плочки за стените",
  podBanya: "Плочки за пода",
  korpus: "Корпуси",
  dekor: "Мебели по поръчка",
};

export function izberi(vhod: Vhod): { izbor: Izbor; marki: string[] } {
  const v = variant(vhod.variant);
  const mahnati = new Set(vhod.bezMarki);
  const marki: string[] = [];
  const ostanali = new Set<string>();

  const otSpisak = (k: keyof typeof IMENA_SPISAK, ids: string[]): Produkt => {
    const ps = ids.map(produkt);
    const ok = ps.find((p) => !mahnati.has(p.marka));
    const parvi = ps[0];
    if (ok && ok.id === parvi.id) return ok;
    if (ok) {
      marki.push(`${IMENA_SPISAK[k]}: ${marka(parvi.marka).ime} е махната → ${marka(ok.marka).ime} „${ok.ime}“`);
      return ok;
    }
    const imena = [...new Set(ps.map((p) => marka(p.marka).ime))].join(" и ");
    marki.push(`${IMENA_SPISAK[k]}: ${imena} са махнати, друга марка няма → остава ${marka(parvi.marka).ime} „${parvi.ime}“`);
    return parvi;
  };
  const edin = (id: string): Produkt => {
    const p = produkt(id);
    if (mahnati.has(p.marka)) ostanali.add(p.marka);
    return p;
  };

  const izbor: Izbor = {
    pod: edin(vhod.kuche === "da" ? v.podVinil : v.podDarvo),
    podBanya: otSpisak("podBanya", v.plochkiPod),
    plochkiStena: otSpisak("plochkiStena", v.plochkiStena),
    boyaStena: edin(v.boyaStena),
    boyaTavan: edin("vitex-tavan"),
    grund: edin("vitex-grund"),
    akcent: edin(v.akcent),
    frontDolen: edin(v.frontDolen),
    frontGoren: edin(v.frontGoren),
    korpus: otSpisak("korpus", v.korpus),
    dekor: otSpisak("dekor", v.dekorMebeli),
    plot: edin(v.plot),
    vrata: edin(v.vrata),
    smesitelMivka: edin(v.smesitelMivka),
    smesitelDush: edin(v.smesitelDush),
    smesitelKuhnya: edin(v.smesitelKuhnya),
    ramkaWc: edin(v.ramkaWc),
    podlozhka: edin("ktx-podlozhka"),
    pervaz: edin("ktx-pervaz"),
    lepilo: edin("baumit-lepilo"),
    fuga: edin("baumit-fuga"),
    hidro: edin("baumit-hidro"),
  };
  for (const m of ostanali) {
    const mk = marka(m as Produkt["marka"]);
    marki.push(`${mk.ime} („${KATEGORII[mk.kategoria]}“): за този вариант няма заместител в каталога → остава ${mk.ime}`);
  }
  return { izbor, marki };
}

const SIVO: Vid = { tip: "plosko", cvyat: "#cfcac2", grub: 0.6 };

function otProdukt(p: Produkt): MaterialInfo {
  return { produktId: p.id, ime: p.ime, marka: marka(p.marka).ime, vid: p.vid ?? SIVO };
}

const plat = (ime: string, cvyat: string, grub = 0.9): MaterialInfo => ({ ime, vid: { tip: "plosko", cvyat, grub } });

export function sglobiMateriali(vhod: Vhod, izbor: Izbor): Record<MatKlyuch, MaterialInfo> {
  const v = variant(vhod.variant);
  const wc = produkt("vitra-wc");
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
    keramika: { produktId: wc.id, ime: "Бяла санитарна керамика", marka: marka(wc.marka).ime, vid: wc.vid ?? { tip: "keramika", cvyat: "#f7f7f4" } },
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
