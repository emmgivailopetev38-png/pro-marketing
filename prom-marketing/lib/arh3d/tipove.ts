// Общият слой „архитект“ над 3D двигателите на къщата и апартамента
// (/demo/3d/kashta, /demo/imoti/apartament, /demo/interior/*). Тук няма данни
// на нито едно демо: всичко идва от проекта, който двигателят подава.
// Осите в 3D: x = x от плана, y нагоре, z = y от плана. Всичко е в метри.

export type Pravo = { x0: number; y0: number; x1: number; y1: number };

export type AStaia = { id: string; ime: string; pod: "darvo" | "plochki"; r: Pravo; chasti: Pravo[] };

export type AOtvor = { id: string; vid: string; ot: number; do: number; sil: number; v: number };

export type AStena = {
  id: string;
  os: "h" | "v";
  r: Pravo;
  vid: string;
  otvori: AOtvor[];
  lice: { minus: string | null; plus: string | null };
};

export type AMebel = {
  id: string;
  vid: string;
  staia: string;
  x: number;
  y: number;
  sh: number;
  d: number;
  v: number;
  z: number;
  lice: "N" | "S" | "E" | "W";
  podvid?: string;
};

export type AProekt = { stai: AStaia[]; steni: AStena[]; mebeli: AMebel[] };

// Лампа за светлинния обем: точка, сила и дали свети само надолу.
export type Lampa = { x: number; y: number; z: number; sila: number; nadolu: boolean };

// Отпечатъкът на мебела в плана.
export function otpechatakM(m: AMebel): Pravo {
  const ns = m.lice === "N" || m.lice === "S";
  const wx = (ns ? m.sh : m.d) / 2;
  const wy = (ns ? m.d : m.sh) / 2;
  return { x0: m.x - wx, x1: m.x + wx, y0: m.y - wy, y1: m.y + wy };
}

export const chastiNa = (s: AStaia): Pravo[] => (s.chasti.length ? s.chasti : [s.r]);

export function vRect(r: Pravo, x: number, y: number, m = 0): boolean {
  return x >= r.x0 - m && x <= r.x1 + m && y >= r.y0 - m && y <= r.y1 + m;
}
