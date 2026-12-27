"use client";
/* Разговорът: съобщенията, какво знаем за човека и опашката на отговорите. */

import { useCallback, useEffect, useRef, useState } from "react";
import { pomoshtnikVidyani, pomoshtnikZapishi, pomoshtnikZaredi } from "@/app/afiliat/pomoshtnik-deistvia";
import { GOST, KLUCH_POZDRAV, pomoshtnik, type Blok, type Dopalnenie, type Kontekst, type NovOtgovor, type Otgovor, type Rezultat, type Vhod } from "@/lib/afiliat/pomoshtnik";
import type { ZaredenoSOtgovori } from "@/lib/afiliat/pomoshtnik/zapis";
import { procheti, zapazi, type Razgovor, type Saobshtenie } from "./pamet";

const PISHE_MS = 450;
/** Толкова чакаме личния линк и числата, преди да отговорим без тях. */
const CHAKAME_MS = 2500;

const NE_STANA: Otgovor = { blokove: [{ vid: "tekst", tekst: "Нещо не мина при мен. Пробвай с други думи или питай Ивайло." }], butoni: [{ tekst: "Питай Ивайло", deistvie: { vid: "ivailo" } }] };

/** „Искам да говоря с Ивайло“, „да“, „мерси“: към Ивайло отива въпросът преди тях. */
const NE_SA_VAPROS = new Set(["chovek", "da", "ne", "zdravei", "kak-si", "blagodarya", "dovizhdane"]);

const PRATENO = "prateno";
const OTGOVORENI = "otgovorite-na-ivailo";
/** Надписът на бутона и на реда в разговора. */
export const NADPIS_OTGOVORENI = "Отговорите на Ивайло";

const sled = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const pauza = () => (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? Promise.resolve() : sled(PISHE_MS));

const otBot = (id: number, r: Rezultat): Saobshtenie => ({ id, ot: "bot", tema: r.tema, blokove: r.blokove, butoni: r.butoni });
const sPozdrav = (id: number, r: Rezultat): Razgovor => ({ saobshtenia: [otBot(id, r)], sastoyanie: r.sastoyanie });
/** Отговорите на Ивайло стоят в поздрава преди последния му ред. */
const otgovoriNaIvailo = (r: Razgovor): Blok[] => r.saobshtenia.flatMap((s) => (s.ot === "bot" && s.tema === KLUCH_POZDRAV ? s.blokove.slice(0, -1) : []));
/** Нов поздрав, който пази вече показаните отговори. */
const sPokazanite = (r: Rezultat, pokazani: Blok[]): Rezultat => ({ ...r, blokove: [...r.blokove.slice(0, -1), ...pokazani, ...r.blokove.slice(-1)] });
const samoPozdrav = (r: Razgovor) => r.saobshtenia.length === 1 && r.saobshtenia[0].ot === "bot" && r.saobshtenia[0].tema === KLUCH_POZDRAV;

export function useRazgovor({ vlyazal, profil, otvoren, naVidyani }: { vlyazal: boolean; profil: string; otvoren: boolean; naVidyani: (ids: string[]) => void }) {
  // Докато данните пътуват, за влезлия знаем само, че е влязъл: не му предлагаме да си прави профил.
  const [kontekst, setKontekst] = useState<Kontekst>(() => ({ ...GOST, vlyazal }));
  const [razgovor, setRazgovor] = useState<Razgovor>(() => procheti(profil) ?? sPozdrav(1, pomoshtnik.pozdrav({ ...GOST, vlyazal })));
  // Страницата може да е стара: профилът се е сменил от друг раздел. Верният идва със зареждането.
  const [chiy, setChiy] = useState(profil);
  const [otgovoreni, setOtgovoreni] = useState<NovOtgovor[]>([]);
  const [chakashti, setChakashti] = useState(0);
  const [zaVidyani, setZaVidyani] = useState<string[]>([]);

  // Отговорът се смята след пауза, затова чете последното от ref, а не от стария render.
  const segaR = useRef(razgovor);
  const segaK = useRef(kontekst);
  const segaP = useRef(profil);
  const dopalnenia = useRef<Dopalnenie[]>([]);
  const pokazani = useRef(new Set<string>());
  const opashka = useRef<Promise<void>>(Promise.resolve());
  const zarezhdane = useRef<Promise<void> | null>(null);
  const zaredenVednazh = useRef(false);
  const nomerZarezhdane = useRef(0);
  /** Расте при „Нов разговор“: отговорите на стария не влизат в новия. */
  const epoha = useRef(0);

  /** Прозорецът още ли е на екрана: закъснялото зареждане не пише в паметта след смяна на профила. Стои преди зареждането. */
  const zhiv = useRef(true);
  useEffect(() => {
    zhiv.current = true;
    return () => {
      zhiv.current = false;
      nomerZarezhdane.current += 1;
      epoha.current += 1;
    };
  }, []);

  const zapishi = useCallback(
    (r: Razgovor) => {
      if (!zhiv.current) return;
      segaR.current = r;
      setRazgovor(r);
      zapazi(r, segaP.current);
    },
    [],
  );
  const sledvasht = () => (segaR.current.saobshtenia.at(-1)?.id ?? 0) + 1;
  const dobavi = useCallback(
    (s: Saobshtenie, sastoyanie = segaR.current.sastoyanie) => zapishi({ saobshtenia: [...segaR.current.saobshtenia, s], sastoyanie }),
    [zapishi],
  );

  const prilozhi = useCallback(
    (z: ZaredenoSOtgovori) => {
      segaK.current = z.kontekst;
      setKontekst(z.kontekst);
      dopalnenia.current = z.dopalnenia;
      setOtgovoreni(z.otgovoreni);
      if (z.profil !== segaP.current) {
        // Друг човек: имената, сумите и личният линк на предишния си отиват от екрана и от паметта.
        segaP.current = z.profil;
        setChiy(z.profil);
        epoha.current += 1;
        setChakashti(0);
        pokazani.current.clear();
        zapishi(sPozdrav(sledvasht(), pomoshtnik.pozdrav(z.kontekst)));
      }
      const novi = z.novi.filter((n) => !pokazani.current.has(n.id));
      for (const n of novi) pokazani.current.add(n.id);
      const vidyani = () => {
        if (novi.length > 0) setZaVidyani((v) => [...v, ...novi.map((n) => n.id)]);
      };
      if (samoPozdrav(segaR.current)) {
        // Отворен пак, преди човекът да е писал: вече показаните отговори остават на екрана, макар сървърът да ги смята за видени.
        const stari = otgovoriNaIvailo(segaR.current);
        if (novi.length > 0 || stari.length === 0) zapishi(sPozdrav(sledvasht(), sPokazanite(pomoshtnik.pozdrav(z.kontekst, novi), stari)));
        vidyani();
        return;
      }
      if (novi.length === 0) return;
      // Човекът вече пита нещо: първо неговият отговор, после отговорите на Ивайло.
      opashka.current = opashka.current.then(() => {
        if (!zhiv.current || segaP.current !== z.profil) return;
        const r = pomoshtnik.pozdrav(z.kontekst, novi);
        dobavi(otBot(sledvasht(), r), { ...r.sastoyanie, bransh: segaR.current.sastoyanie.bransh });
        vidyani();
      });
    },
    [dobavi, zapishi],
  );

  useEffect(() => {
    if (!otvoren) return;
    const n = ++nomerZarezhdane.current;
    zarezhdane.current = pomoshtnikZaredi().then(
      (z) => {
        if (n !== nomerZarezhdane.current) return;
        zaredenVednazh.current = true;
        prilozhi(z);
      },
      () => {}, // без числата и линка помощникът пак отговаря
    );
  }, [otvoren, prilozhi]);

  const otbelyazani = useRef(new Set<string>());
  useEffect(() => {
    const ids = zaVidyani.filter((id) => !otbelyazani.current.has(id));
    if (!otvoren || ids.length === 0) return;
    for (const id of ids) otbelyazani.current.add(id);
    naVidyani(ids);
    pomoshtnikVidyani(ids).catch(() => {});
  }, [otvoren, zaVidyani, naVidyani]);

  /** Въпрос от човека: написан (`tekst`) или бутон към тема (`kam`). */
  const kazhi = (vhod: Vhod, nadpis: string) => {
    const pisan = "tekst" in vhod;
    dobavi({ id: sledvasht(), ot: "chovek", tekst: nadpis, pisan });
    setChakashti((n) => n + 1);
    const e = epoha.current;
    opashka.current = opashka.current.then(async () => {
      // Готовото съобщение без личния линк е безполезно: влезлият го изчаква.
      const danni = segaK.current.vlyazal && !zaredenVednazh.current && zarezhdane.current ? Promise.race([zarezhdane.current, sled(CHAKAME_MS)]) : null;
      await Promise.all([pauza(), danni]);
      if (e !== epoha.current) return;
      setChakashti((n) => Math.max(0, n - 1));
      try {
        const r = pomoshtnik.otgovori(vhod, segaR.current.sastoyanie, segaK.current, dopalnenia.current);
        dobavi(otBot(sledvasht(), r), r.sastoyanie);
        if (pisan) pomoshtnikZapishi({ tekst: vhod.tekst, tema: r.tema, tochki: r.tochki, razbran: r.razbran }).catch(() => {});
      } catch (greshka) {
        console.error("[помощник]", greshka);
        dobavi({ id: sledvasht(), ot: "bot", tema: "greshka", ...NE_STANA });
      }
    });
  };

  /** „Пратих го на Ивайло“: въпросите преди този ред вече са при него. */
  const kazhiPrateno = (tekst: string) => dobavi({ id: sledvasht(), ot: "bot", tema: PRATENO, blokove: [{ vid: "tekst", tekst }], butoni: [] });

  /** Вече отговорените въпроси, за препрочитане. Паметта на разговора не се сменя. */
  const pokazhiOtgovorite = () => {
    if (otgovoreni.length === 0) return;
    dobavi({ id: sledvasht(), ot: "chovek", tekst: NADPIS_OTGOVORENI, pisan: false });
    const blokove: Blok[] = otgovoreni.flatMap((n) => [
      { vid: "tekst" as const, tekst: `Ти попита: „${n.vapros}“` },
      { vid: "tekst" as const, tekst: `Ивайло отговори: ${n.otgovor}` },
    ]);
    dobavi({ id: sledvasht(), ot: "bot", tema: OTGOVORENI, blokove, butoni: [{ tekst: "Питай Ивайло", deistvie: { vid: "ivailo" } }] });
  };

  const novRazgovor = () => {
    epoha.current += 1;
    setChakashti(0);
    zapishi(sPozdrav(sledvasht(), sPokazanite(pomoshtnik.pozdrav(segaK.current), otgovoriNaIvailo(segaR.current))));
  };

  const sledPrateno = razgovor.saobshtenia.slice(razgovor.saobshtenia.findLastIndex((s) => s.ot === "bot" && s.tema === PRATENO) + 1);
  const posledenVapros = sledPrateno.findLast(
    (s, i, vsichki) => s.ot === "chovek" && s.pisan && !NE_SA_VAPROS.has(vsichki.slice(i + 1).find((x): x is Extract<Saobshtenie, { ot: "bot" }> => x.ot === "bot")?.tema ?? ""),
  );

  return {
    /** Профилът, на когото е разговорът на екрана. */
    chiy,
    saobshtenia: razgovor.saobshtenia,
    kontekst,
    pishe: chakashti > 0,
    posledenVapros: posledenVapros?.ot === "chovek" ? posledenVapros.tekst : "",
    kazhi,
    kazhiPrateno,
    imaOtgovoreni: otgovoreni.length > 0,
    pokazhiOtgovorite,
    novRazgovor,
  };
}
