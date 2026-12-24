/**
 * Сглобяването на договора (24.12.2026): условия, полета, номерация, препратки, каноничен текст.
 * Чисти правила. Един и същ GotovDogovor се рисува на страницата, в PDF-а и в прегледа.
 */
import type { Blok, Danni, GotovBlok, GotovDogovor, GotovoSaglasie, Obrazec, SpisakKlyuch, Stoinost, Uslovie } from "./tipove";

export class DogovorGreshka extends Error {
  /** ключовете на липсващите полета, ако грешката е от тях */
  constructor(
    message: string,
    readonly poleta: string[] = [],
  ) {
    super(message);
    this.name = "DogovorGreshka";
  }
}
/** Мястото за писане на ръка в бланката. */
export const PRAZNO = "……………………………";
const REDOVE_BLANKA = 4;

export const prazna = (v: Stoinost | undefined): v is null | undefined | "" => v === undefined || v === null || (typeof v === "string" && v.trim() === "");

export function vyarno(u: Uslovie | undefined, d: Danni): boolean {
  if (!u) return true;
  if ("i" in u) return u.i.every((x) => vyarno(x, d));
  if ("ili" in u) return u.ili.some((x) => vyarno(x, d));
  const v = d[u.pole] ?? null;
  if ("popalneno" in u) return prazna(v) !== u.popalneno;
  if ("edno_ot" in u) return u.edno_ot.includes(v);
  if ("ne" in u) return v !== u.ne;
  return v === u.e;
}

export interface Opcii {
  /** готовите низове за показване: {{cena_neto}} → „1 500,00 €“ */
  tekstove: Record<string, string>;
  /** данните, по които се смятат условията */
  danni: Danni;
  /** редовете за таблиците с ot_spisak */
  spisaci?: Partial<Record<SpisakKlyuch, string[][]>>;
  /** бланка за хартия или преглед на недовършена чернова: липсващо поле = точки вместо грешка */
  blanka?: boolean;
}

export const POLE_RE = /\{\{\s*([a-z0-9_:]+)\s*\}\}/g;

type Nomera = { chl: Map<string, number>; al: Map<string, string>; pril: Map<string, number> };

/** Номерата се смятат предварително: препратката може да сочи и напред. Отпадналите не се броят. */
function nomerirai(blokove: readonly Blok[], d: Danni): Nomera {
  const n: Nomera = { chl: new Map(), al: new Map(), pril: new Map() };
  for (const b of blokove) {
    if (!vyarno(b.ako, d)) continue;
    if (b.vid === "prilozhenie") {
      if (n.pril.has(b.id)) throw new DogovorGreshka(`Две приложения с id „${b.id}“`);
      n.pril.set(b.id, n.pril.size + 1);
    }
    if (b.vid !== "chlen") continue;
    if (n.chl.has(b.id)) throw new DogovorGreshka(`Два члена с id „${b.id}“`);
    const chl = n.chl.size + 1;
    n.chl.set(b.id, chl);
    const al = b.blokove.filter((x) => x.vid === "alineya" && vyarno(x.ako, d));
    al.forEach((x, i) => {
      if (x.vid !== "alineya" || !x.id) return;
      const k = `${b.id}:${x.id}`;
      if (n.al.has(k)) throw new DogovorGreshka(`Две алинеи с id „${k}“`);
      n.al.set(k, al.length > 1 ? `чл. ${chl}, ал. ${i + 1}` : `чл. ${chl}`);
    });
  }
  return n;
}

export function sglobi(o: Obrazec, op: Opcii): GotovDogovor {
  const nomera = nomerirai(o.blokove, op.danni);
  const lipsvat = new Set<string>();

  const prepratka = (k: string): string | null => {
    const [vid, ...ost] = k.split(":");
    if (!ost.length) return null;
    const id = ost.join(":");
    const chl = nomera.chl.get(id);
    const pril = nomera.pril.get(id);
    const r = vid === "chl" ? chl && `чл. ${chl}` : vid === "al" ? nomera.al.get(id) : vid === "pril" ? pril && `Приложение № ${pril}` : undefined;
    if (!r) throw new DogovorGreshka(`Препратка към липсващо място „${k}“`);
    return r;
  };
  // Едно минаване: стойност от формата, която съдържа „{{…}}“, не се разгръща втори път.
  const t = (s: string) => {
    if (/\{\{|\}\}/.test(s.replace(POLE_RE, ""))) throw new DogovorGreshka(`Счупено поле в текста: „${s.slice(0, 80)}“`);
    return s.replace(POLE_RE, (_, k: string) => {
      const p = prepratka(k);
      if (p) return p;
      const v = Object.hasOwn(op.tekstove, k) ? op.tekstove[k].trim() : "";
      if (v) return v;
      if (!op.blanka) lipsvat.add(k);
      return PRAZNO;
    });
  };

  const out: GotovBlok[] = [];
  const tochki = (redove: readonly { tekst: string; ako?: Uslovie }[], nomeriran: boolean) =>
    redove.filter((x) => vyarno(x.ako, op.danni)).forEach((x, i) => out.push({ vid: "tochka", nomer: nomeriran ? `${i + 1}.` : "•", tekst: t(x.tekst) }));

  const slozhi = (b: Blok, al: { nomer: number; obshto: number } | null) => {
    if (!vyarno(b.ako, op.danni)) return;
    switch (b.vid) {
      case "zaglavie":
        out.push({ vid: "zaglavie", tekst: t(b.tekst), nivo: b.nivo ?? 1 });
        break;
      case "abzac":
        out.push({ vid: "abzac", tekst: t(b.tekst), ...(b.debel ? { debel: true } : {}) });
        break;
      case "chlen": {
        out.push({ vid: "chlen", nomer: nomera.chl.get(b.id)!, zaglavie: t(b.zaglavie) });
        const broyach = { nomer: 0, obshto: b.blokove.filter((x) => x.vid === "alineya" && vyarno(x.ako, op.danni)).length };
        const predi = out.length;
        for (const x of b.blokove) slozhi(x, broyach);
        if (out.length === predi) throw new DogovorGreshka(`Член „${b.id}“ остава без текст`);
        break;
      }
      case "alineya":
        if (al) al.nomer++;
        // единствената алинея в члена не се номерира
        out.push({ vid: "alineya", nomer: al && al.obshto > 1 ? `(${al.nomer})` : "", tekst: t(b.tekst) });
        tochki(b.tochki ?? [], true);
        break;
      case "spisak":
        tochki(b.redove, b.nomeriran ?? false);
        break;
      case "tablica": {
        let redove = b.ot_spisak ? (op.spisaci?.[b.ot_spisak] ?? []) : (b.redove ?? []).map((r) => r.map(t));
        const ime = b.ot_spisak ?? b.koloni[0]?.tekst;
        if (!redove.length) {
          if (!op.blanka) throw new DogovorGreshka(`Празна таблица „${ime}“`, b.ot_spisak ? [b.ot_spisak] : []);
          redove = Array.from({ length: REDOVE_BLANKA }, () => b.koloni.map(() => " "));
        }
        if (redove.some((r) => r.length !== b.koloni.length)) throw new DogovorGreshka(`Таблица „${ime}“: редовете не са с ${b.koloni.length} колони`);
        out.push({ vid: "tablica", koloni: b.koloni.map((k) => ({ ...k, tekst: t(k.tekst) })), redove });
        break;
      }
      case "prilozhenie":
        out.push({ vid: "nova_stranica" }, { vid: "zaglavie", tekst: `Приложение № ${nomera.pril.get(b.id)}. ${t(b.zaglavie)}`, nivo: 1 });
        break;
      case "nova_stranica":
      case "podpisi":
        out.push({ vid: b.vid });
        break;
    }
  };
  for (const b of o.blokove) slozhi(b, null);
  const saglasia = o.saglasia.filter((s) => vyarno(s.ako, op.danni)).map(({ klyuch, tekst, zadalzhitelno }) => ({ klyuch, tekst: t(tekst), zadalzhitelno }));
  const zaglavie = t(o.ime);

  if (lipsvat.size) throw new DogovorGreshka(`Липсват полета: ${[...lipsvat].join(", ")}`, [...lipsvat]);
  return { vid: o.vid, versia: o.versia, zaglavie, blokove: out, saglasia };
}

/** Точният текст, върху който се смята SHA-256. Не JSON: jsonb в Postgres пренарежда ключовете. */
export function kanonichenTekst(g: GotovDogovor): string {
  const r: string[] = [g.zaglavie, `Образец: ${g.vid} · версия ${g.versia}`];
  for (const b of g.blokove) {
    if (b.vid === "zaglavie" || b.vid === "abzac") r.push(b.tekst);
    else if (b.vid === "chlen") r.push(`Чл. ${b.nomer}. ${b.zaglavie}`);
    else if (b.vid === "alineya" || b.vid === "tochka") r.push(b.nomer ? `${b.nomer} ${b.tekst}` : b.tekst);
    else if (b.vid === "tablica") r.push(b.koloni.map((k) => k.tekst).join(" | "), ...b.redove.map((x) => x.join(" | ")));
    else if (b.vid === "podpisi") r.push("[подписи]");
  }
  for (const s of g.saglasia) r.push(`[${s.zadalzhitelno ? "задължително" : "по желание"}] ${s.tekst}`);
  return r.map((x) => x.normalize("NFC").replace(/[ \t\u00a0]+/g, " ").trim()).join("\n");
}

/** Кои задължителни отметки липсват. Текстът им се взима от замразения договор, не от браузъра. */
export function lipsvashtiSaglasia(saglasia: readonly GotovoSaglasie[], prieti: Record<string, boolean>): GotovoSaglasie[] {
  return saglasia.filter((s) => s.zadalzhitelno && prieti[s.klyuch] !== true);
}
