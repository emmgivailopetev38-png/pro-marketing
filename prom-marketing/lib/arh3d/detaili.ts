// Архитектурните детайли по стаите: корнизи, тънки завеси, радиатори,
// ключове и контакти, картини, осветителни тела, LED под горните шкафове.
// Поставят се само на свободно място: всеки детайл се сверява с отворите и мебелите.

import * as THREE from "three";
import { Formi, kutM } from "./formi";
import { chastiNa, otpechatakM, vRect, type AMebel, type AProekt, type AStena, type Lampa, type Pravo } from "./tipove";

type Strana = "minus" | "plus";
export type Detaili = { vatre: Formi; tavan: Formi; lampi: Lampa[] };

const vMokro = (p: AProekt, id: string) => p.stai.find((s) => s.id === id)?.pod === "plochki";
const eSpalnya = (id: string) => /spaln|detsk/.test(id);

// Координати по лицето на стена: a по дължината, d навън от стената към стаята.
export type Lice = { w: AStena; strana: Strana; staia: string; hor: boolean; c: number; k: 1 | -1; a0: number; a1: number };

export function litsa(p: AProekt): Lice[] {
  const out: Lice[] = [];
  for (const w of p.steni) {
    const hor = w.os === "h";
    for (const strana of ["minus", "plus"] as const) {
      const staia = w.lice[strana];
      if (!staia) continue;
      const st = p.stai.find((s) => s.id === staia);
      if (!st) continue;
      const k = strana === "minus" ? -1 : 1;
      const c = strana === "minus" ? (hor ? w.r.y0 : w.r.x0) : hor ? w.r.y1 : w.r.x1;
      // само частта, която наистина гледа към пода на стаята
      for (const ch of chastiNa(st)) {
        const rab = hor ? (k < 0 ? ch.y1 : ch.y0) : k < 0 ? ch.x1 : ch.x0;
        if (Math.abs(rab - c) > 0.03) continue;
        const a0 = Math.max(hor ? w.r.x0 : w.r.y0, hor ? ch.x0 : ch.y0);
        const a1 = Math.min(hor ? w.r.x1 : w.r.y1, hor ? ch.x1 : ch.y1);
        if (a1 - a0 > 0.12) out.push({ w, strana, staia, hor, c, k, a0, a1 });
      }
    }
  }
  return out;
}

export function kutL(f: Formi, l: Lice, mat: string, a0: number, a1: number, y0: number, y1: number, d0: number, d1: number, r = 0, seg = 2) {
  const c0 = Math.min(l.c + l.k * d0, l.c + l.k * d1);
  const c1 = Math.max(l.c + l.k * d0, l.c + l.k * d1);
  if (l.hor) f.kut(mat, a0, y0, c0, a1, y1, c1, r, seg);
  else f.kut(mat, c0, y0, a0, c1, y1, a1, r, seg);
}

function zona(l: Lice, a0: number, a1: number, dalb: number): Pravo {
  const c0 = Math.min(l.c, l.c + l.k * dalb);
  const c1 = Math.max(l.c, l.c + l.k * dalb);
  return l.hor ? { x0: a0, x1: a1, y0: c0, y1: c1 } : { x0: c0, x1: c1, y0: a0, y1: a1 };
}

const presicha = (a: Pravo, b: Pravo) => a.x0 < b.x1 - 0.005 && a.x1 > b.x0 + 0.005 && a.y0 < b.y1 - 0.005 && a.y1 > b.y0 + 0.005;

// Свободно ли е парчето от стената (височина y0..y1, дълбочина dalb)?
export function svobodno(p: AProekt, l: Lice, a0: number, a1: number, y0: number, y1: number, dalb = 0.12, otvorM = 0.1): boolean {
  if (a0 < l.a0 + 0.02 || a1 > l.a1 - 0.02) return false;
  for (const o of l.w.otvori) {
    const m = o.vid === "prozorec" || o.vid === "balkonska" ? otvorM + 0.32 : otvorM;
    if (a0 < o.do + m && a1 > o.ot - m && y0 < o.sil + o.v + 0.1 && y1 > o.sil) return false;
  }
  const z = zona(l, a0, a1, dalb);
  for (const m of p.mebeli) {
    if (m.vid === "kilim") continue;
    if (m.z >= y1 - 0.01 || m.z + m.v <= y0 + 0.01) continue;
    if (presicha(z, otpechatakM(m))) return false;
  }
  // крилото на отворена врата в ъгъла на стаята: оставяме въздух до касите
  return true;
}

function grebenZavesa(f: Formi, l: Lice, a0: number, a1: number, y0: number, y1: number, d: number) {
  const n = Math.max(10, Math.ceil((a1 - a0) / 0.022));
  const poz: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    const ph = ((a - a0) / 0.085) * Math.PI * 2;
    const dd = d + 0.013 * Math.sin(ph);
    const s = ((0.013 * Math.PI * 2) / 0.085) * Math.cos(ph);
    const q = Math.hypot(1, s);
    const c = l.c + l.k * dd;
    const na = -s / q;
    const nc = l.k / q;
    for (const y of [y0, y1]) {
      if (l.hor) {
        poz.push(a, y, c);
        nor.push(na, 0, nc);
      } else {
        poz.push(c, y, a);
        nor.push(nc, 0, na);
      }
    }
    if (i) {
      const b = i * 2;
      idx.push(b - 2, b, b + 1, b - 2, b + 1, b - 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(poz, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  f.dobavi("voal", g);
}

export function postroiDetaili(p: AProekt, H: number): Detaili {
  const vatre = new Formi();
  const tavan = new Formi();
  const lampi: Lampa[] = [];
  const vsichki = litsa(p);

  for (const l of vsichki) {
    const mokro = vMokro(p, l.staia);
    if (!mokro) {
      // двустепенен гипсов корниз
      kutL(tavan, l, "gips", l.a0, l.a1, H - 0.07, H - 0.001, 0, 0.018, 0);
      kutL(tavan, l, "gips", l.a0, l.a1, H - 0.034, H - 0.001, 0.018, 0.05, 0);
    }
    for (const o of l.w.otvori) {
      const vrata = o.vid === "vrata" || o.vid === "vhodna";
      if (vrata && !mokro) {
        // ключ за осветлението до касата
        for (const a of [o.ot - 0.19, o.do + 0.19]) {
          if (!svobodno(p, l, a - 0.05, a + 0.05, 1.0, 1.12, 0.06, 0.08)) continue;
          kutL(vatre, l, "klyuch", a - 0.041, a + 0.041, 1.02, 1.102, 0, 0.009, 0.004);
          kutL(vatre, l, "klyuch", a - 0.028, a + 0.028, 1.033, 1.089, 0.009, 0.013, 0.003);
          break;
        }
      }
      if (o.vid !== "prozorec") continue;
      const m0 = Math.max(l.a0 + 0.03, o.ot - 0.06);
      const m1 = Math.min(l.a1 - 0.03, o.do + 0.06);
      if (m1 - m0 < 0.35) continue;
      const podNego = p.mebeli.some((m) => m.vid !== "kilim" && m.z + m.v > 0.75 && m.z < 1.2 && presicha(zona(l, o.ot, o.do, 0.3), otpechatakM(m)));
      if (!mokro && !podNego && l.staia !== "koridor") grebenZavesa(vatre, l, m0, m1, 0.02, 2.47, 0.066);
      // панелен радиатор под прозореца
      const sr = (o.ot + o.do) / 2;
      const w = Math.min(1.2, o.do - o.ot - 0.12) / 2;
      const zad = p.mebeli.some((m) => m.vid !== "kilim" && m.z < 0.7 && presicha(zona(l, sr - w, sr + w, 0.16), otpechatakM(m)));
      if (o.sil >= 0.7 && w > 0.25 && !mokro && !zad) {
        kutL(vatre, l, "radiator", sr - w, sr + w, 0.13, 0.7, 0.012, 0.05, 0.006);
        for (let a = sr - w + 0.025; a < sr + w - 0.02; a += 0.05) kutL(vatre, l, "radiator", a, a + 0.028, 0.16, 0.67, 0.05, 0.056, 0.0025, 1);
        for (const s of [-1, 1]) cilL(vatre, l, "hrom", 0.009, 0.13, sr + s * (w - 0.06), 0, 0.03);
      }
    }
  }

  for (const st of p.stai) {
    const chasti = chastiNa(st);
    const g = chasti.reduce((a, b) => ((a.x1 - a.x0) * (a.y1 - a.y0) >= (b.x1 - b.x0) * (b.y1 - b.y0) ? a : b));
    const visyasta = p.mebeli.some((m) => m.staia === st.id && m.vid === "lampaVisyashta");
    if (eSpalnya(st.id) && !visyasta) {
      const x = (g.x0 + g.x1) / 2;
      const z = (g.y0 + g.y1) / 2;
      // плосък текстилен плафон: метална гривна, абажур, матов дифузер
      tavan.cil("metal", 0.21, 0.012, x, H - 0.012, z, 56);
      tavan.cil("abazhur", 0.225, 0.1, x, H - 0.112, z, 56, 0.225, true);
      tavan.cil("difuzer", 0.218, 0.004, x, H - 0.106, z, 56);
      lampi.push({ x, y: H - 0.2, z, sila: 0.35, nadolu: false });
      continue;
    }
    if (st.pod !== "plochki" && st.id !== "koridor") continue;
    // луни за вграждане в банята, мокрото помещение и коридора
    for (const ch of chasti) {
      const w = ch.x1 - ch.x0;
      const d = ch.y1 - ch.y0;
      const nx = Math.max(1, Math.round(w / 1.25));
      const ny = Math.max(1, Math.round(d / 1.25));
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < ny; j++) {
          const x = ch.x0 + (w * (i + 0.5)) / nx;
          const z = ch.y0 + (d * (j + 0.5)) / ny;
          tavan.tyalo(
            "metal",
            [
              [0.034, -0.002],
              [0.044, -0.006],
              [0.047, 0],
            ],
            x,
            H,
            z,
            36,
          );
          tavan.cil("difuzer", 0.035, 0.002, x, H - 0.003, z, 32);
          lampi.push({ x, y: H - 0.05, z, sila: 0.5 / Math.sqrt(nx * ny), nadolu: true });
        }
    }
  }

  for (const m of p.mebeli) mebelLampa(p, m, vatre, lampi);
  kartini(p, vsichki, vatre);
  return { vatre, tavan, lampi };
}

function cilL(f: Formi, l: Lice, mat: string, r: number, h: number, a: number, y: number, d: number) {
  const c = l.c + l.k * d;
  f.cil(mat, r, h, l.hor ? a : c, y, l.hor ? c : a, 10);
}

function mebelLampa(p: AProekt, m: AMebel, f: Formi, lampi: Lampa[]) {
  if (m.vid === "lampaVisyashta") lampi.push({ x: m.x, y: m.z + 0.1, z: m.y, sila: 0.8, nadolu: true });
  else if (m.vid === "lampaPodova") lampi.push({ x: m.x, y: (m.v > 0.8 ? m.v : 1.6) - 0.16, z: m.y, sila: 0.42, nadolu: false });
  else if (m.vid === "noshtnoShkafche" && m.sh >= 0.34) lampi.push({ x: m.x, y: m.z + m.v + 0.3, z: m.y, sila: 0.16, nadolu: false });
  else if (m.vid === "kuhnyaGoren" && m.podvid !== "nishto") {
    kutM(f, m, "led", -m.sh / 2 + 0.02, m.sh / 2 - 0.02, m.z - 0.009, m.z - 0.001, -m.d / 2 + 0.05, -m.d / 2 + 0.066);
    lampi.push({ x: m.x, y: m.z - 0.03, z: m.y, sila: 0.1, nadolu: true });
  } else if (m.vid === "ogledalo" && vMokro(p, m.staia)) {
    // тънка светеща рамка зад огледалото
    kutM(f, m, "led", -m.sh / 2 + 0.03, m.sh / 2 - 0.03, m.z + m.v - 0.002, m.z + m.v + 0.004, -m.d / 2 + 0.004, -m.d / 2 + 0.018);
    lampi.push({ x: m.x, y: m.z + m.v + 0.02, z: m.y, sila: 0.16, nadolu: false });
  }
}

// Картините: над леглото, над дивана, в коридора и на една свободна стена в дневната.
function kartini(p: AProekt, vsichki: Lice[], f: Formi) {
  let n = 0;
  const kartina = (l: Lice, a: number, y: number, w: number, h: number) => {
    const t = 0.022;
    const mat = `kartina${(n++ % 3) + 1}`;
    kutL(f, l, "ramkaK", a - w / 2 - t, a + w / 2 + t, y - h / 2 - t, y + h / 2 + t, 0.004, 0.022, 0.002);
    const g = new THREE.PlaneGeometry(w, h);
    if (l.hor) g.rotateY(l.k > 0 ? 0 : Math.PI);
    else g.rotateY(l.k > 0 ? Math.PI / 2 : -Math.PI / 2);
    const c = l.c + l.k * 0.0235;
    g.translate(l.hor ? a : c, y, l.hor ? c : a);
    f.dobavi(mat, g, true);
  };
  const grupa = (l: Lice, a: number, y: number, broi: number, w: number, h: number): boolean => {
    const s = 0.11;
    const cyala = broi * w + (broi - 1) * s;
    if (!svobodno(p, l, a - cyala / 2 - 0.06, a + cyala / 2 + 0.06, y - h / 2 - 0.05, y + h / 2 + 0.05)) return false;
    for (let i = 0; i < broi; i++) kartina(l, a - cyala / 2 + w / 2 + i * (w + s), y, w, h);
    return true;
  };
  const zaeti = new Set<string>();
  for (const m of p.mebeli) {
    if (m.vid !== "leglo" && m.vid !== "detskoLeglo" && m.vid !== "divan") continue;
    const r = otpechatakM(m);
    const l = vsichki.find((q) => {
      if (q.staia !== m.staia) return false;
      if (m.lice === "S") return q.hor && q.k > 0 && Math.abs(q.c - r.y0) < 0.35;
      if (m.lice === "N") return q.hor && q.k < 0 && Math.abs(q.c - r.y1) < 0.35;
      if (m.lice === "E") return !q.hor && q.k > 0 && Math.abs(q.c - r.x0) < 0.35;
      return !q.hor && q.k < 0 && Math.abs(q.c - r.x1) < 0.35;
    });
    if (!l) continue;
    const a = l.hor ? m.x : m.y;
    const y = m.vid === "divan" ? 1.58 : 1.72;
    if (grupa(l, a, y, 2, 0.42, 0.56) || grupa(l, a, y, 1, 0.42, 0.56) || grupa(l, a, y, 1, 0.3, 0.4)) zaeti.add(m.staia);
  }
  for (const st of p.stai) {
    if (st.pod !== "darvo" || zaeti.has(st.id)) continue;
    const l = vsichki.filter((q) => q.staia === st.id).sort((x, y) => y.a1 - y.a0 - (x.a1 - x.a0));
    let gotovo = false;
    for (const q of l) {
      for (const t of [0.5, 0.35, 0.65, 0.22, 0.78]) {
        const a = q.a0 + (q.a1 - q.a0) * t;
        const h = st.id === "koridor" ? 0.42 : 0.6;
        if (svobodno(p, q, a - 0.3, a + 0.3, 0.1, 2.1, 0.05) || svobodno(p, q, a - 0.3, a + 0.3, 1.2, 1.95)) {
          gotovo = grupa(q, a, 1.58, 1, h * 0.75, h);
          if (gotovo) break;
        }
      }
      if (gotovo) break;
    }
  }
}

// Слънцето идва откъм страната с най-много стъкло, леко встрани.
export function azimutNaSlanceto(p: AProekt): THREE.Vector2 {
  let x = 0;
  let y = 0;
  for (const s of p.steni) {
    const navan = s.lice.minus === null ? -1 : s.lice.plus === null ? 1 : 0;
    if (!navan) continue;
    for (const o of s.otvori) {
      if (o.vid === "vhodna" || o.vid === "vrata") continue;
      const st = (o.do - o.ot) * o.v;
      if (s.os === "h") y += navan * st;
      else x += navan * st;
    }
  }
  const osX = Math.abs(x) > Math.abs(y);
  const v = osX ? new THREE.Vector2(Math.sign(x) || 1, 0) : new THREE.Vector2(0, Math.sign(y) || 1);
  // 38° встрани, към по-светлата от двете съседни страни (по подразбиране запад)
  const nak = (osX ? Math.sign(y) : Math.sign(x)) || -1;
  const v2 = osX ? new THREE.Vector2(0, nak) : new THREE.Vector2(nak, 0);
  return v.multiplyScalar(Math.cos(0.66)).add(v2.multiplyScalar(Math.sin(0.66)));
}

export function staiaNa(p: AProekt, x: number, y: number) {
  return p.stai.find((s) => chastiNa(s).some((c) => vRect(c, x, y, 0.09))) ?? null;
}
