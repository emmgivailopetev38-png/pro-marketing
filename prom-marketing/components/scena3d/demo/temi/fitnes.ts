/* Фитнес: пътеки, силова рамка, пейка, дъмбели и входът с карта. */
import type { Scena } from "../osnova/dvigatel";
import type { Stroitel } from "../osnova/stroitel";
import { ogledalo, tabela, telefon } from "../osnova/ekrani";
import { staya, spotove, oblicovka } from "../detayli/arhitektura";
import { totem } from "../detayli/tehnika";
import { chovek } from "../detayli/hora";

const CH = "#24282c", ZH = "#e2a11f";

function pateka(s: Stroitel) {
  s.kutiya("boya", CH, 0.8, 0.16, 1.75, 0, 0.03, 0, { b: 0.03 });
  s.kutiya("mat", "#121416", 0.52, 0.012, 1.5, 0, 0.188, 0.05);
  for (const x of [-0.35, 0.35]) { s.kutiya("metal", "#9aa0a4", 0.09, 0.02, 1.6, x, 0.19, 0.03); s.kutiya("metal", "#7e858a", 0.06, 1.12, 0.1, x, 0.1, -0.72, { rx: -0.1 }); s.traba("mat", CH, [[x, 0.98, -0.8], [x, 1.0, -0.35], [x, 0.9, -0.2]], 0.02); }
  s.v(0, 1.16, -0.8, { rx: -0.35 }, () => { s.kutiya("boya", CH, 0.72, 0.34, 0.06, 0, 0, 0, { b: 0.02 }); s.kutiya("svetlo", "#5fd0a5", 0.4, 0.2, 0.004, 0, 0.08, 0.032); });
}

function disk(s: Stroitel, r: number, cv: string, x: number, y: number, z: number) {
  s.v(x, y, z, { rz: Math.PI / 2 }, () => { s.cil("mat", cv, r, r, 0.045, 0, -0.022, 0); s.cil("metal", "#aeb4b8", 0.05, 0.05, 0.052, 0, -0.026, 0); s.strug("mat", "#3c4246", [[r * 0.55, -0.026], [r * 0.82, -0.026], [r * 0.82, 0.026], [r * 0.55, 0.026]]); });
}

function ramka(s: Stroitel) {
  for (const x of [-0.6, 0.6]) {
    for (const z of [-0.6, 0.55]) s.kutiya("boya", CH, 0.08, 2.3, 0.08, x, 0, z);
    for (const y of [0, 2.22]) s.kutiya("boya", CH, 0.08, 0.08, 1.2, x, y, -0.025);
    for (let i = 0; i < 14; i++) s.cil("mat", "#0c0d0e", 0.012, 0.012, 0.006, x, 0.4 + i * 0.12, 0.589, { rx: Math.PI / 2, seg: 10 });
    s.kutiya("boya", ZH, 0.1, 0.1, 0.16, x, 1.28, 0.63);
    s.kutiya("boya", ZH, 0.07, 0.05, 0.62, x, 0.72, 0.25);
    disk(s, 0.23, "#1b1e20", x * 1.43, 1.4, 0.64); disk(s, 0.19, "#a5322b", x * 1.52, 1.4, 0.64);
  }
  for (const z of [-0.6, 0.55]) s.kutiya("boya", CH, 1.28, 0.08, 0.08, 0, 2.22, z);
  s.cil("hrom", "#d8dcdf", 0.016, 0.016, 2.1, 0, 0.35, 0.64, { rz: Math.PI / 2 });
}

function peyka(s: Stroitel) {
  s.kutiya("plat", "#1f2326", 0.3, 0.09, 1.2, 0, 0.39, 0, { b: 0.035 });
  s.kutiya("boya", ZH, 0.07, 0.07, 1.0, 0, 0.32, 0);
  for (const z of [-0.45, 0.45]) { s.kutiya("boya", CH, 0.06, 0.33, 0.06, 0, 0, z); s.kutiya("boya", CH, 0.46, 0.05, 0.07, 0, 0, z); }
}

function dambeli(s: Stroitel, w: number) {
  for (const x of [-w / 2, w / 2]) { s.kutiya("boya", CH, 0.06, 0.95, 0.07, x, 0, -0.15); s.kutiya("boya", CH, 0.06, 0.05, 0.5, x, 0, 0); }
  for (let r = 0; r < 3; r++) s.v(0, 0.22 + r * 0.3, 0.06 - r * 0.08, { rx: 0.25 }, () => {
    s.kutiya("boya", CH, w, 0.03, 0.3);
    for (let i = 0; i < 5; i++) { const x = -w / 2 + 0.14 + i * ((w - 0.28) / 4), q = 0.062 + (2 - r) * 0.012; for (const z of [-0.075, 0.075]) s.cil("mat", "#17191b", q, q, 0.09, x, 0.06, z, { rx: Math.PI / 2, seg: 6 }); s.cil("hrom", "#cdd2d5", 0.016, 0.016, 0.12, x, 0.045, 0, { rx: Math.PI / 2, seg: 10 }); }
  });
}

export default function fitnes(s: Stroitel): Scena {
  staya(s, {
    W: 6.2, D: 4.4, H: 2.9, pod: "asfalt", podCv: "#6a7076",
    zad: { cv: "#e8e5de", perv: "#2a2e31", fn: () => {
      for (let i = 0; i < 3; i++) s.risunka(ogledalo(), 1.12, 1.9, 0.8 + i * 1.15, 1.2, 0.012, {}, false);
      s.risunka(tabela("FITNESS", "#22272b", "#f0b638", 1024, 192), 1.9, 0.36, 5.0, 2.5, 0.02, {}, false);
      oblicovka(s, "boya", ZH, 0.02, 3.6, 2.35, 0.09, 0.02);
      s.v(2.2, 2.75, 1.0, 0, () => spotove(s, 3.6, 6));
    } },
    lyava: { cv: "#d5d9da", perv: "#22262a", otvori: [{ x: 0.45, w: 1.0, h: 2.15, vid: "vrata", cv: "#3a4147", otvorena: 0.9 }, { x: 2.1, w: 1.9, y: 0.8, h: 1.6, ram: "#22262a" }] },
  });
  for (const x of [-2.2, -1.1]) s.v(x, 0, -1.1, 0, () => pateka(s));
  s.v(-1.1, 0.2, -1.1, Math.PI, () => chovek(s, { poza: "varvi", cv: "#d2552f", pan: "#22272b", kosa: "#241912" }));
  s.v(1.0, 0, -1.25, 0, () => { ramka(s); });
  s.v(1.0, 0, 0.3, 0, () => { s.kutiya("mat", "#2a2f33", 1.8, 0.014, 1.7, 0, 0, -0.1); peyka(s); });
  s.v(2.5, 0, -1.75, 0, () => dambeli(s, 1.05));
  s.v(-1.9, 0, 1.25, Math.PI / 2, () => { // входът с четец
    for (const x of [-0.55, 0.55]) { s.kutiya("metal", "#b9bfc3", 0.22, 0.98, 0.95, x, 0, 0, { b: 0.03 }); s.kutiya("lak", "#15181a", 0.2, 0.012, 0.7, x, 0.98, 0); }
    s.kutiya("svetlo", "#3ecf86", 0.12, 0.006, 0.12, 0.55, 0.993, 0.25);
    const kr = s.grupa(0.42, 0.74, 0, (q) => { for (let i = 0; i < 3; i++) q.v(0, 0, 0, { rx: (i * Math.PI * 2) / 3 }, () => q.cil("hrom", "#dfe3e5", 0.02, 0.02, 0.62, -0.32, -0.12, 0.05, { rz: Math.PI / 2, rx: 0 })); });
    s.dvizhi((t) => { const q = Math.min(1, Math.max(0, ((t % 5) / 5 - 0.3) * 4)); kr.rotation.x = q * q * (3 - 2 * q) * ((Math.PI * 2) / 3); });
  });
  s.v(-0.85, 0, 1.3, -Math.PI / 2, () => chovek(s, { poza: "telefon", cv: "#5d7f98", pan: "#2b3136" }));
  s.v(2.2, 0, 1.3, 0.55, () => totem(s, telefon({ akc: "#1f9d63", naslov: "Достъп", izvestie: ["Одобрен", "Картата е активна"], redove: ["Молбата е приета", "Плащането е отметнато", "Вратата отваря с QR"], buton: "Влез" })));
  return { etiketi: [{ t: "Вход с карта", p: [-1.9, 1.1, 1.3] }, { t: "Залата", p: [1.0, 2.4, -1.0] }, { t: "Одобрен", p: [2.2, 1.82, 1.3] }], fokus: [-1.4, 0.9, 1.0] };
}
