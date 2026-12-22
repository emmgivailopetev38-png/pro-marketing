// Пътят на човека по пода: от мястото му до допряната точка, покрай стени,
// врати и мебели. Търсене в ширина по решетка 10 см, после опъване на пътя.

export type Tochka = [number, number];
const A = 0.1;

export function patDo(hodimo: (x: number, y: number) => boolean, ot: Tochka, do_: Tochka, maxM = 14): Tochka[] | null {
  const n = Math.ceil((2 * maxM) / A);
  const x0 = ot[0] - maxM;
  const y0 = ot[1] - maxM;
  const kl = (x: number, y: number) => Math.round((x - x0) / A) + Math.round((y - y0) / A) * n;
  const xy = (k: number): Tochka => [x0 + (k % n) * A, y0 + Math.floor(k / n) * A];
  const kesh = new Map<number, boolean>();
  const moje = (k: number) => {
    let v = kesh.get(k);
    if (v === undefined) {
      const [x, y] = xy(k);
      v = hodimo(x, y);
      kesh.set(k, v);
    }
    return v;
  };
  const start = kl(ot[0], ot[1]);
  const ot2 = new Map<number, number>([[start, -1]]);
  let redica = [start];
  let nai = -1;
  let naiR = 1e9;
  // човекът може да е тясно до мебел: първите крачки излизат оттам
  const blizoDoStart = (k: number) => Math.hypot(xy(k)[0] - ot[0], xy(k)[1] - ot[1]) < 0.35;
  while (redica.length) {
    const nova: number[] = [];
    for (const k of redica) {
      const [x, y] = xy(k);
      if (k !== start && moje(k)) {
        const r = Math.hypot(x - do_[0], y - do_[1]);
        if (r < naiR) {
          naiR = r;
          nai = k;
        }
      }
      const i = k % n;
      const j = Math.floor(k / n);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        if (i + dx < 0 || i + dx >= n || j + dy < 0 || j + dy >= n) continue;
        const q = k + dx + dy * n;
        if (ot2.has(q) || !(moje(q) || (!moje(start) && blizoDoStart(q)))) continue;
        // по диагонал само ако и двете съседни клетки са свободни: ъгълът не се реже
        if (dx && dy && moje(k) && !(moje(k + dx) && moje(k + dy * n))) continue;
        ot2.set(q, k);
        nova.push(q);
      }
    }
    if (naiR < A) break;
    redica = nova;
  }
  if (nai < 0 || naiR > 1.2) return null;
  const surov: Tochka[] = [];
  for (let k = nai; k !== -1; k = ot2.get(k) ?? -1) surov.push(xy(k));
  surov.reverse();
  surov[0] = ot;
  // опъване: права до най-далечната точка, която се стига направо
  const pravo = (a: Tochka, b: Tochka) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const m = Math.ceil(l / 0.01);
    for (let i = 1; i < m; i++) if (!hodimo(a[0] + ((b[0] - a[0]) * i) / m, a[1] + ((b[1] - a[1]) * i) / m)) return false;
    return true;
  };
  const out: Tochka[] = [surov[0]];
  let i = 0;
  while (i < surov.length - 1) {
    let j = surov.length - 1;
    while (j > i + 1 && !pravo(surov[i], surov[j])) j--;
    out.push(surov[j]);
    i = j;
  }
  return out;
}

// Точка и посока на изминат път s по начупена линия.
export function poPatya(t: Tochka[], s: number): Tochka {
  for (let i = 1; i < t.length; i++) {
    const l = Math.hypot(t[i][0] - t[i - 1][0], t[i][1] - t[i - 1][1]);
    if (s <= l) return [t[i - 1][0] + ((t[i][0] - t[i - 1][0]) * s) / (l || 1), t[i - 1][1] + ((t[i][1] - t[i - 1][1]) * s) / (l || 1)];
    s -= l;
  }
  return t[t.length - 1];
}

export const dalzhina = (t: Tochka[]) => t.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - t[i][0], q[1] - t[i][1]), 0);

// Накъде да гледа човекът, щом стигне: ако пред него до 1,8 м има стена, се
// обръща към най-дълбоката посока, но с възможно най-малък завой.
export function kamStaiata(svobodno: (x: number, y: number) => boolean, x: number, y: number, yaw: number): number {
  const dalbochina = (a: number) => {
    for (let s = 0.1; s < 6; s += 0.1) if (!svobodno(x - Math.sin(a) * s, y - Math.cos(a) * s)) return s;
    return 6;
  };
  if (dalbochina(yaw) > 1.8) return yaw;
  let nai = yaw;
  let to = -1;
  for (let i = -11; i <= 12; i++) {
    const a = yaw + (i * Math.PI) / 12;
    // тесен процеп през врата не е гледка: взема се и ветрилото наоколо
    const d = Math.min(dalbochina(a), 1.4 * dalbochina(a - 0.3), 1.4 * dalbochina(a + 0.3)) - Math.abs(i) * 0.08;
    if (d > to) {
      to = d;
      nai = a;
    }
  }
  return nai;
}
