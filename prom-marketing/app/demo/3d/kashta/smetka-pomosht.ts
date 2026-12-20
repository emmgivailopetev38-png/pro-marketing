// Количествата за сметката, смятани от геометрията на проекта (без твърди площи).

import { RAZMERI, TAVAN, VISOCHINA_PLOCHKI, type Pravoagalnik, type StaiaId } from "./danni";
import { mebelR } from "./proekt-osnova";
import type { Mebel, Proekt, ProektStaia } from "./tipove";

const r2 = (n: number) => Math.round(n * 100) / 100;

// Обиколката на стая от частите ѝ (общите ръбове на Г-образния килер не се броят).
export function obikolka(s: ProektStaia): number {
  let p = s.chasti.reduce((a, c) => a + 2 * (c.x1 - c.x0 + (c.y1 - c.y0)), 0);
  for (let i = 0; i < s.chasti.length; i++)
    for (let j = i + 1; j < s.chasti.length; j++) p -= 2 * obshtRab(s.chasti[i], s.chasti[j]);
  return r2(p);
}

function obshtRab(a: Pravoagalnik, b: Pravoagalnik): number {
  const E = 1e-6;
  const pres = (a0: number, a1: number, b0: number, b1: number) => Math.max(0, Math.min(a1, b1) - Math.max(a0, b0));
  if (Math.abs(a.x1 - b.x0) < E || Math.abs(b.x1 - a.x0) < E) return pres(a.y0, a.y1, b.y0, b.y1);
  if (Math.abs(a.y1 - b.y0) < E || Math.abs(b.y1 - a.y0) < E) return pres(a.x0, a.x1, b.x0, b.x1);
  return 0;
}

export type StaiaStena = { id: StaiaId; ime: string; obik: number; otvori: number; vrati: number; plosht: number };

// За всяка стая: обиколка, площ на отворите (кв. м) и ширина на вратите (м).
export function staiSteni(p: Proekt): StaiaStena[] {
  return p.stai.map((s) => {
    const ot = p.otvori.filter((o) => o.mezhdu[0] === s.id || o.mezhdu[1] === s.id);
    return {
      id: s.id,
      ime: s.ime,
      obik: obikolka(s),
      otvori: r2(ot.reduce((a, o) => a + o.sh * o.v, 0)),
      vrati: r2(ot.filter((o) => o.sil < 0.01).reduce((a, o) => a + o.sh, 0)), // всичко, което стига до пода
      plosht: s.plosht,
    };
  });
}

// ───────── кухнята: плоскости от модулите ─────────

const K = RAZMERI;
const DK = K.kuhnyaD - 0.04; // корпусът без фронта и фугата
const DG = K.gorniD - 0.02;

export type KuhnyaPlosti = {
  korpus: number; // кв. м
  frontDolen: number;
  frontGoren: number;
  vrati: number; // врати с панти
  chekmedzheta: number;
  dalzhina: number; // по стената, л. м
  plot: number; // л. м плот, с острова
  ostrov: number; // л. м остров
  opis: { dolni: number; gorni: number; koloni: number };
};

export function kuhnyaPlosti(mebeli: Mebel[]): KuhnyaPlosti {
  const r: KuhnyaPlosti = { korpus: 0, frontDolen: 0, frontGoren: 0, vrati: 0, chekmedzheta: 0, dalzhina: 0, plot: 0, ostrov: 0, opis: { dolni: 0, gorni: 0, koloni: 0 } };
  for (const m of mebeli) {
    const w = m.sh;
    if (m.vid === "kuhnyaDolen") {
      r.opis.dolni++;
      r.dalzhina += w;
      r.plot += w;
      r.korpus += 2 * K.korpusV * DK + 2 * w * DK + 2 * w * 0.1;
      r.frontDolen += w * K.cokal;
      const pv = m.podvid;
      if (pv === "furna") r.frontDolen += w * 0.15;
      else r.frontDolen += w * K.korpusV;
      if (pv === "chekmedzheta") r.chekmedzheta += 3;
      else if (pv === "kotlon") r.chekmedzheta += 2;
      else if (pv === "mivka" || pv === "shkaf") r.vrati += w >= 0.8 ? 2 : 1;
      else if (pv === "hladilnikPodPlot") r.vrati += 1;
    } else if (m.vid === "kolona") {
      r.opis.koloni++;
      r.dalzhina += w;
      r.korpus += 2 * m.v * DK + 4 * w * DK;
      r.frontGoren += m.podvid === "kolonaFurna" ? w * (m.v - 0.6) : w * m.v;
      r.vrati += 2;
    } else if (m.vid === "kuhnyaGoren") {
      r.opis.gorni++;
      const chast = m.podvid === "absorbator" ? 0.5 : 1;
      r.korpus += chast * (2 * K.korpusV * DG + 3 * w * DG);
      r.frontGoren += m.podvid === "shkaf" ? w * K.korpusV : w * K.korpusV * 0.5;
      r.vrati += m.podvid === "shkaf" && w >= 0.8 ? 2 : 1;
    } else if (m.vid === "ostrov") {
      const n = Math.max(1, Math.round(m.sh / 0.6));
      r.ostrov += m.sh;
      r.plot += m.sh;
      r.korpus += n * (2 * K.korpusV * DK + 2 * 0.6 * DK + 2 * 0.6 * 0.1);
      r.frontDolen += m.sh * (K.korpusV + K.cokal) + (m.sh + 2 * m.d) * (m.v - K.plot);
      r.chekmedzheta += 2 * n;
    }
  }
  return {
    ...r,
    korpus: r2(r.korpus),
    frontDolen: r2(r.frontDolen),
    frontGoren: r2(r.frontGoren),
    dalzhina: r2(r.dalzhina),
    plot: r2(r.plot),
    ostrov: r2(r.ostrov),
  };
}

// ───────── мебелите по поръчка ─────────

export type MebelPlosti = { plosht: number; lm: number; panti: number; spisak: string[] };

const IMENA: Partial<Record<Mebel["vid"], string>> = {
  garderob: "гардероб",
  shkafKoridor: "шкаф в коридора",
  tvShkaf: "ТВ шкаф",
  noshtnoShkafche: "нощно шкафче",
  biuro: "бюро",
  polica: "етажерка",
};

export function mebeliPlosti(mebeli: Mebel[]): MebelPlosti {
  let plosht = 0;
  let lm = 0;
  let panti = 0;
  const broi = new Map<string, number>();
  for (const m of mebeli) {
    const ime = IMENA[m.vid];
    if (!ime) continue;
    const { sh, d, v } = m;
    lm += sh;
    broi.set(ime, (broi.get(ime) ?? 0) + 1);
    if (m.vid === "biuro") plosht += sh * d + 2 * (v - 0.02) * d + sh * 0.3;
    else if (m.vid === "polica") plosht += 2 * v * d + Math.round(v / 0.35) * sh * d;
    else {
      const polici = m.vid === "garderob" ? 3 + Math.ceil(sh / 1.2) - 1 : 1;
      plosht += 2 * v * d + 2 * sh * d + polici * sh * d + sh * v;
      // гардероб: четен брой врати (~0,5–0,6 м), по 4 панти на врата над 2 м
      if (m.vid === "garderob") panti += Math.max(2, 2 * Math.round(sh / 1.1)) * (v > 2 ? 4 : v > 1.6 ? 3 : 2);
      if (m.vid === "shkafKoridor") panti += Math.ceil(sh / 0.6) * 2;
    }
  }
  const spisak = [...broi.entries()].map(([ime, n]) => (n > 1 ? `${n} × ${ime}` : ime));
  return { plosht: r2(plosht), lm: r2(lm), panti, spisak };
}

// ───────── банята и WC: плочки по стените до VISOCHINA_PLOCHKI ─────────

export const S_PLOCHKI_PO_STENITE: StaiaId[] = ["banya", "wc"];

export function banyaPlosti(p: Proekt) {
  const E = 1e-6;
  let obik = 0;
  let vrataPl = 0;
  let otvoriNadPlochki = 0;
  for (const id of S_PLOCHKI_PO_STENITE) {
    const s = p.stai.find((x) => x.id === id) as ProektStaia;
    obik += obikolka(s);
    for (const o of p.otvori.filter((x) => x.mezhdu[0] === id || x.mezhdu[1] === id)) {
      const dolu = Math.max(0, Math.min(o.sil + o.v, VISOCHINA_PLOCHKI) - o.sil);
      vrataPl += o.sh * dolu;
      otvoriNadPlochki += o.sh * Math.max(0, o.sil + o.v - Math.max(o.sil, VISOCHINA_PLOCHKI));
    }
  }
  const plochkiSteni = r2(obik * VISOCHINA_PLOCHKI - vrataPl);
  const nadPlochki = r2(obik * (TAVAN - VISOCHINA_PLOCHKI) - otvoriNadPlochki);
  // хидроизолация: подът на банята и WC + стените около душа до 2,00 м
  const b = p.stai.find((s) => s.id === "banya") as ProektStaia;
  const wc = p.stai.find((s) => s.id === "wc") as ProektStaia;
  const dush = p.mebeli.find((m) => m.vid === "dush");
  let dushSteni = 0;
  if (dush) {
    const r = mebelR(dush);
    const ch = b.chasti.find((c) => r.x0 >= c.x0 - E && r.x1 <= c.x1 + E && r.y0 >= c.y0 - E && r.y1 <= c.y1 + E) ?? b.r;
    if (Math.abs(r.y0 - ch.y0) < E || Math.abs(r.y1 - ch.y1) < E) dushSteni += r.x1 - r.x0;
    if (Math.abs(r.x0 - ch.x0) < E || Math.abs(r.x1 - ch.x1) < E) dushSteni += r.y1 - r.y0;
  }
  return {
    obik: r2(obik),
    vrataPl: r2(vrataPl),
    plochkiSteni,
    nadPlochki,
    hidroPod: r2(b.plosht + wc.plosht),
    hidroDush: r2(dushSteni * 2.0),
    dushSteni: r2(dushSteni),
  };
}
