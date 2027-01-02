import { CHASOVE, OBEKTI, PARVI_CHAS, SABITIA, ZAPISI, type Chas, type Obekt, type ObektId, type Sabitie, type Zapis } from "./danni";

/* Всяка сметка на страницата минава оттук: броячите, касите, чатът и отчетът ползват едни и същи функции. */

const NBSP = " ";

/** 1598 → „1 598“. Собствено форматиране, за да е еднакво на сървъра и в браузъра. */
export const broi = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);

export function pari(centove: number, znak = false) {
  const a = Math.abs(centove);
  const t = `${broi(Math.floor(a / 100))},${String(a % 100).padStart(2, "0")}${NBSP}€`;
  if (centove < 0) return `−${t}`;
  return znak && centove > 0 ? `+${t}` : t;
}

export const obektPo = (id: ObektId): Obekt => OBEKTI.find((o) => o.id === id) ?? OBEKTI[0];
export const kameraPo = (id: string) => OBEKTI.flatMap((o) => o.kameri.map((k) => ({ ...k, obekt: o }))).find((k) => k.id === id);

type Kolona = "minali" | "spreli" | "belejki" | "oborot" | "vBroi";
export const sbor = (ch: readonly Chas[], k: Kolona) => ch.reduce((s, x) => s + x[k], 0);

export interface Itog {
  minali: number;
  spreli: number;
  belejki: number;
  oborot: number;
  ochakvano: number;
  prebroeno: number;
  razlika: number;
}

export function itog(o: Obekt): Itog {
  const ochakvano = sbor(o.chasove, "vBroi");
  return {
    minali: sbor(o.chasove, "minali"),
    spreli: sbor(o.chasove, "spreli"),
    belejki: sbor(o.chasove, "belejki"),
    oborot: sbor(o.chasove, "oborot"),
    ochakvano,
    prebroeno: o.prebroeno,
    razlika: o.prebroeno - ochakvano,
  };
}

export function itogVsichki(): Itog {
  return OBEKTI.map(itog).reduce((a, b) => ({
    minali: a.minali + b.minali,
    spreli: a.spreli + b.spreli,
    belejki: a.belejki + b.belejki,
    oborot: a.oborot + b.oborot,
    ochakvano: a.ochakvano + b.ochakvano,
    prebroeno: a.prebroeno + b.prebroeno,
    razlika: a.razlika + b.razlika,
  }));
}

/** Колко е събрано до даден момент (в часове, 17.4 = 17:24): пълните часове плюс частта от текущия. */
export function doMomenta(o: Obekt, vreme: number, k: Kolona) {
  const i = Math.min(CHASOVE.length, Math.max(0, Math.floor(vreme - PARVI_CHAS)));
  const pulni = sbor(o.chasove.slice(0, i), k);
  if (i >= CHASOVE.length) return pulni;
  return pulni + Math.floor(o.chasove[i][k] * (vreme - PARVI_CHAS - i));
}

export const chasTekst = (vreme: number) => {
  const m = Math.floor(vreme * 60 + 1e-6);
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};

export const intervalTekst = (ot: number, chasa = 1) => `${ot}:00–${ot + chasa}:00`;

/** Най-силният час по минали: за един обект или за трите заедно. */
export function silenChas(obekti: readonly Obekt[]) {
  const po = CHASOVE.map((_, i) => obekti.reduce((s, o) => s + o.chasove[i].minali, 0));
  const max = Math.max(...po);
  return { chas: CHASOVE[po.indexOf(max)] as number, minali: max };
}

/** Двата поредни часа с най-много спрели: там има смисъл от втори човек. */
export function vtoriChovek() {
  const vs = OBEKTI.flatMap((o) =>
    CHASOVE.slice(0, -1).map((ot, i) => {
      const dva = o.chasove.slice(i, i + 2);
      return { obekt: o, ot: ot as number, spreli: sbor(dva, "spreli"), belejki: sbor(dva, "belejki"), opashka: Math.max(dva[0].opashka, dva[1].opashka) };
    }),
  );
  return vs.reduce((a, b) => (b.spreli > a.spreli ? b : a));
}

/** Сигналите за опашка при избрания праг: най-много един на час за обект. */
export function opashki(prag: number): Sabitie[] {
  return OBEKTI.flatMap((o) =>
    o.chasove.flatMap((c, i) => {
      if (c.opashka <= prag) return [];
      const chas = `${CHASOVE[i]}:${String(c.opashkaMin).padStart(2, "0")}`;
      const kamera = o.kameri.find((k) => k.vid === "prohod") ?? o.kameri[o.kameri.length - 1];
      return [
        {
          id: `opashka-${o.id}-${CHASOVE[i]}`,
          chas,
          obekt: o.id,
          zaglavie: `Опашка от ${c.opashka} души, над 4 минути`,
          tekst: `Прагът ти е ${prag} души. Съобщението дойде в ${chas}, докато още чакаха.`,
          vid: "nared" as const,
          kadar: { kamera: kamera.id, opashka: c.opashka, minavat: 1 },
        },
      ];
    }),
  );
}

export const vsichkiSabitia = (prag: number) => [...SABITIA, ...opashki(prag)].sort((a, b) => a.chas.localeCompare(b.chas));

/** Чекмедже без бележка или запис без човек пред касата се маркира за проверка. */
export const zaProverka = (z: Zapis) => z.vid === "chekmedje" || !z.chovek;
export const ostavat = (pregledani: readonly string[]) => SABITIA.filter((s) => s.vid === "proveri" && !pregledani.includes(s.id));
export const zapisiNa = (id: ObektId) => ZAPISI.filter((z) => z.obekt === id);
