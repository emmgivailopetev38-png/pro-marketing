/** Датите в договорите: чисти сметки върху YYYY-MM-DD, без час и без часова зона (24.12.2026). */

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;
const DEN = 86_400_000;

function vUtc(iso: string): number {
  const m = ISO.exec(iso);
  if (!m) return NaN;
  const t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
  return new Date(t).toISOString().slice(0, 10) === iso ? t : NaN;
}
const otUtc = (t: number) => new Date(t).toISOString().slice(0, 10);

/** Истинска дата ли е (2026-02-30 не е). */
export const eData = (s: unknown): s is string => typeof s === "string" && Number.isFinite(vUtc(s));

/** „2026-12-24“ → „24.12.2026 г.“ */
export function dataBg(iso: string): string {
  return eData(iso) ? `${iso.slice(8)}.${iso.slice(5, 7)}.${iso.slice(0, 4)} г.` : "";
}

/** Денят в София за даден момент. */
export function denSofia(at: Date | string = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Sofia", year: "numeric", month: "2-digit", day: "2-digit" }).format(typeof at === "string" ? new Date(at) : at);
}

export const plusDni = (iso: string, n: number) => otUtc(vUtc(iso) + n * DEN);

/** 31.01 + 1 месец = 28/29.02 */
export function plusMeseci(iso: string, n: number): string {
  const d = new Date(vUtc(iso));
  const cel = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1));
  const posleden = new Date(Date.UTC(cel.getUTCFullYear(), cel.getUTCMonth() + 1, 0)).getUTCDate();
  return otUtc(Date.UTC(cel.getUTCFullYear(), cel.getUTCMonth(), Math.min(d.getUTCDate(), posleden)));
}

/** Последният ден на срок от N месеца, започнал на `nachalo` (11.01 + 4 месеца → 10.05). */
export const krayNaSrok = (nachalo: string, meseci: number) => plusDni(plusMeseci(nachalo, meseci), -1);

/** Броят дни, като първият и последният влизат. */
export const dniVklyuchitelno = (ot: string, doo: string) => Math.round((vUtc(doo) - vUtc(ot)) / DEN) + 1;

/** Православният Великден (неделята) за годината. */
export function velikden(g: number): string {
  const d = (19 * (g % 19) + 15) % 30;
  const e = (2 * (g % 4) + 4 * (g % 7) - d + 34) % 7;
  const m = Math.floor((d + e + 114) / 31);
  const den = ((d + e + 114) % 31) + 1;
  return otUtc(Date.UTC(g, m - 1, den) + 13 * DEN); // 13 дни разлика между календарите, 1900–2099
}

/** Официалните празници, вкл. понеделника след празник в събота или неделя. */
export function praznici(g: number): Set<string> {
  const s = new Set<string>();
  const v = velikden(g);
  for (const n of [-2, -1, 0, 1]) s.add(plusDni(v, n));
  const postoyanni = ["01-01", "03-03", "05-01", "05-06", "05-24", "09-06", "09-22", "12-24", "12-25", "12-26"].map((x) => `${g}-${x}`);
  for (const p of postoyanni) s.add(p);
  for (const p of postoyanni) {
    if (!eUikend(p)) continue;
    let x = p;
    while (eUikend(x) || s.has(x)) x = plusDni(x, 1);
    s.add(x);
  }
  return s;
}
const eUikend = (iso: string) => [0, 6].includes(new Date(vUtc(iso)).getUTCDay());

export const eRaboten = (iso: string) => !eUikend(iso) && !praznici(+iso.slice(0, 4)).has(iso);

/** Ако срокът свършва в почивен ден, свършва в първия работен след него. */
export function kamRaboten(iso: string): string {
  let x = iso;
  while (!eRaboten(x)) x = plusDni(x, 1);
  return x;
}
