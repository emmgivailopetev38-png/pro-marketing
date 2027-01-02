/**
 * Общото за графиките на страниците „Работа“ в /admin: имената и редът на етапите,
 * източниците с цвета им и дребните сметки по дни. Без база, тества се.
 */
import type { ContactStage } from "@/lib/contacts/types";
import { dataKratka, denNomer, denOtNomer } from "@/lib/viz/format";
import { cvyatNaStapka } from "@/lib/viz/reka";

/** Сделката стъпка по стъпка. Имената са за графиките и чиповете тук; общият STAGE_LABEL не се пипа. */
export const ETAPI: readonly { kluch: ContactStage; ime: string }[] = [
  { kluch: "lead", ime: "Лийд" },
  { kluch: "contacted", ime: "В контакт" },
  { kluch: "discovery", ime: "Проучване" },
  { kluch: "presentation_sent", ime: "Презентация" },
  { kluch: "offer_sent", ime: "Оферта" },
  { kluch: "negotiating", ime: "Преговори" },
  { kluch: "won", ime: "Спечелен" },
];

export const IME_ETAP: Record<ContactStage, string> = {
  ...(Object.fromEntries(ETAPI.map((e) => [e.kluch, e.ime])) as Record<ContactStage, string>),
  lost: "Загубен",
};

/** Пръстенът в чипа: лийдът е празен, спечеленият е пълен, загубеният е с чертичка. */
export function prastenNaEtap(stage: ContactStage): { stapka: number; ot: number; cvyat: string; sastoyanie: "vhod" | "gotovo" | "otkaz" } {
  const i = ETAPI.findIndex((e) => e.kluch === stage);
  const ot = ETAPI.length - 1;
  if (i < 0) return { stapka: 0, ot, cvyat: "var(--viz-neutral)", sastoyanie: "otkaz" };
  return { stapka: i, ot, cvyat: cvyatNaStapka(i, ETAPI.length), sastoyanie: stage === "won" ? "gotovo" : "vhod" };
}

/** Сделка, по която вече се работи: от проучването до преговорите. */
export const OTVORENI: ReadonlySet<ContactStage> = new Set(["discovery", "presentation_sent", "offer_sent", "negotiating"]);

export type Iztochnik = { kluch: string; ime: string; cvyat: string };
const IZTOCHNICI: Record<string, Iztochnik> = {
  meta: { kluch: "meta", ime: "Meta реклама", cvyat: "var(--iz-meta)" },
  sait: { kluch: "sait", ime: "Сайт", cvyat: "var(--iz-sait)" },
  akademia: { kluch: "akademia", ime: "Академия", cvyat: "var(--iz-akademia)" },
  cal: { kluch: "cal", ime: "Календар", cvyat: "var(--iz-cal)" },
  rachno: { kluch: "rachno", ime: "Ръчно", cvyat: "var(--iz-rachno)" },
  afiliat: { kluch: "afiliat", ime: "Афилиейт", cvyat: "var(--iz-afiliat)" },
  drugo: { kluch: "drugo", ime: "Друго", cvyat: "var(--iz-drugo)" },
};

export function iztochnik(source: string | null | undefined): Iztochnik {
  const s = (source ?? "").trim();
  if (s === "meta_lead") return IZTOCHNICI.meta;
  // „kampania“ = въпросникът на страницата на кампанията (02.01.2027): форма, както тази на сайта.
  if (s === "website_form" || s === "kampania") return IZTOCHNICI.sait;
  if (s === "akademia" || s.startsWith("uebinar") || s.startsWith("webinar")) return IZTOCHNICI.akademia;
  if (s === "cal_booking") return IZTOCHNICI.cal;
  if (s === "manual" || s === "ekip_ruchno" || s === "email") return IZTOCHNICI.rachno;
  if (s.startsWith("afiliat")) return IZTOCHNICI.afiliat;
  return IZTOCHNICI.drugo;
}

export const suma = (ns: readonly number[]): number => ns.reduce((a, n) => a + n, 0);

/** Сума от базата: числото може да дойде като низ, липсващото е 0. */
export function pari(n: number | string | null | undefined): number {
  const v = Number(n ?? 0);
  return Number.isFinite(v) ? v : 0;
}

export function imeNa(c: { full_name?: string | null; company?: string | null; email?: string | null } | null | undefined): string {
  return c?.full_name?.trim() || c?.company?.trim() || c?.email?.trim() || "Без име";
}

const DNI_KRATKI = ["нд", "пн", "вт", "ср", "чт", "пт", "сб"] as const;
const DNI_PALNI = ["неделя", "понеделник", "вторник", "сряда", "четвъртък", "петък", "събота"] as const;

/** 0 = неделя … 6 = събота за поредния номер на деня. */
export const denOtSedmicata = (n: number): number => (((n + 4) % 7) + 7) % 7;
export const imeNaDen = (n: number, dalag = false): string => (dalag ? DNI_PALNI : DNI_KRATKI)[denOtSedmicata(n)];

/** „пн 28 дек“ */
export const denSData = (n: number): string => `${imeNaDen(n)} ${dataKratka(denOtNomer(n))}`;

/** Днешният ден като пореден номер в София. */
export const dnesNomer = (now: Date | string): number => denNomer(now) ?? 0;

/** Местата на най-голямото; при равни е първото. Празно → −1. */
export function kadeEMaks(ns: readonly number[]): number {
  return ns.reduce((naj, v, i) => (naj < 0 || v > ns[naj] ? i : naj), -1);
}

/** Натрупани колони по ден и източник: сериите са само тези, които ги има, най-големите долу. */
export function poDniIIztochnik(redove: readonly { den: number; source: string | null }[], ot: number, do_: number) {
  const vatre = redove.filter((r) => r.den >= ot && r.den <= do_).map((r) => ({ den: r.den, iz: iztochnik(r.source) }));
  const broiki = new Map<string, number>();
  for (const r of vatre) broiki.set(r.iz.kluch, (broiki.get(r.iz.kluch) ?? 0) + 1);
  const serii = Object.values(IZTOCHNICI)
    .filter((z) => broiki.has(z.kluch))
    .sort((a, b) => (broiki.get(b.kluch) ?? 0) - (broiki.get(a.kluch) ?? 0));
  const dni = Array.from({ length: Math.max(0, do_ - ot + 1) }, (_, i) => ot + i);
  const stalbove = dni.map((d) => ({
    ime: denSData(d),
    kratko: dataKratka(denOtNomer(d)),
    stoinosti: serii.map((z) => vatre.filter((r) => r.den === d && r.iz.kluch === z.kluch).length),
  }));
  return { serii: serii.map((z) => ({ ...z, broi: broiki.get(z.kluch) ?? 0 })), stalbove, obshto: vatre.length, poDni: stalbove.map((s) => suma(s.stoinosti)) };
}

export type Tablica = { kolony: string[]; redove: (string | number)[][] };
