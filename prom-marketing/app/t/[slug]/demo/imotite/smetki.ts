import { MIN_OBYAVA, MIN_PREDADEN, OBYAVI, PREDAVAM, RAZGOVOR, SEDMICA, obyava, type Kanal, type ObyavaId, type Ogledi } from "./danni";

/* Сметките на демото. Всичко идва от OBYAVI и SEDMICA в danni.ts, нищо не е написано на ръка. */

export type Red = { conv: string; kanal: Kanal; chas: string; obyava: ObyavaId; koi: "klient" | "ai" | "vie" | "predadeno"; t: string };

/** Разговорите ред по ред, според настройката за огледите и отговора Ви за паркомястото. */
export function redove(ogledi: Ogledi, otgovor: string): Red[] {
  const out: Red[] = [];
  for (const r of RAZGOVOR) {
    const baza = { conv: r.id, kanal: r.kanal, chas: r.chas, obyava: r.obyava };
    for (const x of r.repliki) {
      const t = typeof x.t === "string" ? x.t : x.t[ogledi];
      out.push({ ...baza, koi: x.koi, t: t.replace("{otgovor}", otgovor) });
    }
    if (r.predava) {
      out.push({ ...baza, koi: "ai", t: PREDAVAM });
      out.push({ ...baza, koi: "predadeno", t: "Предадено на брокера: въпрос за цената на къщата в Средна кула." });
    }
    if (r.nepoznat) {
      out.push({ ...baza, koi: "vie", t: "Има ли паркомясто към двустайния в Центъра?" });
      out.push({ ...baza, koi: "ai", t: `Благодаря, че изчакахте. Брокерът казва: ${otgovor}` });
    }
  }
  return out;
}

export const zapochnati = (r: Red[], n: number) => new Set(r.slice(0, n).map((x) => x.conv)).size;

export type Sastoyanie = { odobreni: ObyavaId[]; ogledi: Ogledi; nauchi: boolean };

/** Отчетът в понеделник: само от SEDMICA и OBYAVI. */
export function otchet(s: Sastoyanie) {
  const vazhat = SEDMICA.filter((z) => !obyava(z.obyava).nova || s.odobreni.includes(z.obyava));
  const ogledi = vazhat.filter((z) => z.ishod === "oglad").length;
  const predadeniVaprosi = vazhat.filter((z) => z.ishod === "predadeno").length;
  const predadeni = predadeniVaprosi + (s.ogledi === "broker" ? ogledi : 0);
  const obyavi = s.odobreni.length;
  return {
    obyavi,
    vSaita: OBYAVI.filter((o) => !o.nova || s.odobreni.includes(o.id)).length,
    vidyali: OBYAVI.filter((o) => s.odobreni.includes(o.id)).reduce((a, o) => a + o.vidyali, 0),
    zapitvania: vazhat.length,
    ogledi,
    predadeni,
    sam: vazhat.length - predadeni,
    nosht: vazhat.filter((z) => z.nosht).length,
    nauchi: s.nauchi ? 1 : 0,
    minuti: obyavi * MIN_OBYAVA + predadeni * MIN_PREDADEN,
  };
}

export const PALEN: Sastoyanie = { odobreni: ["o1", "o2", "o3"], ogledi: "asistent", nauchi: true };
