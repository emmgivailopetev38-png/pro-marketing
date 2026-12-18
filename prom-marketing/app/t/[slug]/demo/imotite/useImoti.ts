"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { ETAPI, NOVI, PARKING_PRIMER, type ObyavaId, type Ogledi, type Sdelka, type Tip } from "./danni";
import { redove, zapochnati } from "./smetki";

const ZAPYTVANE = "(prefers-reduced-motion: reduce)";

function useMalkoDvizhenie() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(ZAPYTVANE);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(ZAPYTVANE).matches,
    () => false,
  );
}

export type Ekran = "obyavi" | "sait" | "kupuvachi" | "nastroiki" | "otchet";
export type Stapka = { id: string; ekran: Ekran; ime: string; podskazka: string };

/** Водачът: 6 стъпки. Уау-то е в 2 (обявата става страница и пост), краят е отчетът в понеделник. */
export const VODACH: Stapka[] = [
  { id: "prati", ekran: "obyavi", ime: "Пратете обява", podskazka: "Изберете обява. Така ще ги пращате: линка от imot.bg или снимките във Viber." },
  { id: "stava", ekran: "obyavi", ime: "Обявата става страница и пост", podskazka: "Гледайте как обявата излиза в сайта Ви и във Facebook. Вие само одобрявате." },
  { id: "sait", ekran: "sait", ime: "Всички обяви, подредени", podskazka: "Така купувачът вижда сайта Ви. Изберете продажба или наем, квартал и тип." },
  { id: "kupuvachi", ekran: "kupuvachi", ime: "Отговаря на купувачите", podskazka: "Въпросите идват и в 23:00. Асистентът отговаря и Ви вика, когато трябва." },
  { id: "nastroiki", ekran: "nastroiki", ime: "Вие решавате", podskazka: "Изберете кой записва огледите и вижте как се сменя разговорът." },
  { id: "otchet", ekran: "otchet", ime: "Понеделник, 8:00", podskazka: "Седмицата на агенцията в един отчет, на телефона Ви." },
];

export const ETAP_MS = 2500;
const RED_MS = 1500;
const MEZHDU_MS = 2200;

export type Filtar = { sdelka: Sdelka | "vsichki"; tip: Tip | "vsichki"; kvartal: string };

export function useImoti() {
  const malkoDvizhenie = useMalkoDvizhenie();
  const [stapka, setStapka] = useState(0);
  const [vidyani, setVidyani] = useState<string[]>(["prati"]);

  /* Обявите: пратени, готови, коя се прави сега и на кой етап е, кои са пуснати. */
  const [prateni, setPrateni] = useState<ObyavaId[]>([]);
  const [gotovi, setGotovi] = useState<ObyavaId[]>([]);
  const [aktivna, setAktivna] = useState<ObyavaId | null>(null);
  const [etap, setEtap] = useState(0);
  const [pauza, setPauza] = useState(false);
  const [odobreni, setOdobreni] = useState<ObyavaId[]>([]);

  /* Сайтът. */
  const [filtar, setFiltar] = useState<Filtar>({ sdelka: "vsichki", tip: "vsichki", kvartal: "vsichki" });
  const [otvorena, setOtvorena] = useState<ObyavaId | null>(null);

  /* Купувачите. */
  const [ogledi, setOgledi] = useState<Ogledi>("asistent");
  const [aPokazani, setAPokazani] = useState(0);
  const [aPusnat, setAPusnat] = useState(false);
  const [aPauza, setAPauza] = useState(false);
  const [nauchi, setNauchi] = useState(false);
  const [otgovor, setOtgovor] = useState(PARKING_PRIMER);

  const r = useMemo(() => redove(ogledi, otgovor.trim() || PARKING_PRIMER), [ogledi, otgovor]);
  const vieIdx = r.findIndex((x) => x.koi === "vie");
  const chakaVas = aPokazani > vieIdx && !nauchi;

  /* Обявата се прави: етап по етап. Без цикъл. */
  useEffect(() => {
    if (!aktivna || pauza) return;
    const t = window.setTimeout(() => {
      if (etap < ETAPI.length - 1) setEtap((x) => x + 1);
      else {
        setGotovi((g) => (g.includes(aktivna) ? g : [...g, aktivna]));
        setAktivna(null);
        setEtap(0);
      }
    }, ETAP_MS);
    return () => window.clearTimeout(t);
  }, [aktivna, etap, pauza]);

  /* Разговорите: ред по ред; спират на картата за Вас, докато не отговорите. */
  useEffect(() => {
    if (!aPusnat || aPauza || aPokazani >= r.length || chakaVas) return;
    const novRazgovor = aPokazani > 0 && r[aPokazani].conv !== r[aPokazani - 1].conv;
    const t = window.setTimeout(() => setAPokazani((n) => n + 1), aPokazani === 0 ? 500 : novRazgovor ? MEZHDU_MS : RED_MS);
    return () => window.clearTimeout(t);
  }, [aPusnat, aPauza, aPokazani, r, chakaVas]);

  const vidyal = useCallback((id: string) => setVidyani((v) => (v.includes(id) ? v : [...v, id])), []);

  const pusniAsistenta = useCallback(() => {
    setAPusnat(true);
    setAPauza(false);
    if (malkoDvizhenie) {
      setNauchi(true);
      setAPokazani(Infinity);
    }
  }, [malkoDvizhenie]);

  const otvoriStapka = useCallback(
    (i: number) => {
      setStapka(i);
      vidyal(VODACH[i].id);
      if (VODACH[i].ekran === "kupuvachi") pusniAsistenta();
    },
    [vidyal, pusniAsistenta],
  );

  const otvoriEkran = (e: Ekran) => {
    const i = VODACH.findIndex((s) => s.ekran === e);
    if (i >= 0) otvoriStapka(i);
  };

  /** Пращате обява. При „Намали движението“ е готова веднага. */
  const prati = (id: ObyavaId) => {
    if (prateni.includes(id) || aktivna) return;
    setPrateni((p) => [...p, id]);
    if (malkoDvizhenie) setGotovi((g) => [...g, id]);
    else {
      setAktivna(id);
      setEtap(0);
      setPauza(false);
    }
    if (stapka === 0) otvoriStapka(1);
  };

  const pokajiKrayaObyavi = () => {
    const vse = NOVI.map((o) => o.id);
    setPrateni(vse);
    setGotovi(vse);
    setAktivna(null);
    setEtap(0);
    setPauza(false);
    if (stapka < 1) otvoriStapka(1);
  };

  const odobri = () => setOdobreni(gotovi);

  const pokajiKrayaKupuvachi = () => {
    setAPusnat(true);
    setNauchi(true);
    setAPokazani(Infinity);
  };

  const otgovori = () => {
    if (!otgovor.trim()) setOtgovor(PARKING_PRIMER);
    setNauchi(true);
    setAPokazani((n) => n + 1);
  };

  const otnachalo = () => {
    setStapka(0);
    setVidyani(["prati"]);
    setPrateni([]);
    setGotovi([]);
    setAktivna(null);
    setEtap(0);
    setPauza(false);
    setOdobreni([]);
    setFiltar({ sdelka: "vsichki", tip: "vsichki", kvartal: "vsichki" });
    setOtvorena(null);
    setOgledi("asistent");
    setAPokazani(0);
    setAPusnat(false);
    setAPauza(false);
    setNauchi(false);
    setOtgovor(PARKING_PRIMER);
  };

  const pokazaniRedove = Math.min(aPokazani, r.length);

  return {
    malkoDvizhenie,
    stapka,
    ekran: VODACH[stapka].ekran,
    vidyani,
    otvoriStapka,
    otvoriEkran,
    prateni,
    gotovi,
    aktivna,
    etap,
    pauza,
    setPauza,
    prati,
    pokajiKrayaObyavi,
    odobreni,
    odobri,
    filtar,
    setFiltar,
    otvorena,
    setOtvorena,
    ogledi,
    setOgledi,
    redove: r,
    pokazaniRedove,
    zapochnati: zapochnati(r, pokazaniRedove),
    aPusnat,
    aPauza,
    setAPauza,
    aGotovo: pokazaniRedove >= r.length,
    chakaVas,
    nauchi,
    otgovor,
    setOtgovor,
    otgovori,
    pusniAsistenta,
    pokajiKrayaKupuvachi,
    otnachalo,
  };
}

export type Im = ReturnType<typeof useImoti>;
