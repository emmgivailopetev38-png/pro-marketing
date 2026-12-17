"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { ETAPI, KLIPOVE, PARKING_PRIMER, type KlipId, type KogaVika, type Ton } from "./danni";
import { otgovoreni, redove, zapochnati } from "./smetki";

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

export type Ekran = "klipove" | "asistent" | "ruse" | "otchet" | "nastroiki";
export type Stapka = { id: string; ekran: Ekran; ime: string; podskazka: string };

/** Водачът: права пътека от 7 стъпки. Уау-то е в 2 и 3, краят е отчетът в понеделник. */
export const VODACH: Stapka[] = [
  { id: "klip", ekran: "klipove", ime: "Пратете клип", podskazka: "Изберете клип от залата. Точно така ще ги пращате във Viber, от телефона." },
  { id: "post", ekran: "klipove", ime: "Клипът става пост", podskazka: "Гледайте как клипът получава надписи, корица и текст. Вие не пишете нищо." },
  { id: "sedmica", ekran: "klipove", ime: "Седмицата в календара", podskazka: "Пратете и другите клипове, после натиснете „✓ Одобрете седмицата“." },
  { id: "asistent", ekran: "asistent", ime: "Отговаря вместо Вас", podskazka: "Въпросите идват един по един. Асистентът отговаря сам и Ви вика само когато трябва." },
  { id: "ruse", ekran: "ruse", ime: "Да Ви знаят в Русе", podskazka: "Google профилът и местната реклама. Одобрете отговора на отзива." },
  { id: "nastroiki", ekran: "nastroiki", ime: "Вие решавате", podskazka: "Сменете тона на асистента и вижте как звучи същият отговор." },
  { id: "otchet", ekran: "otchet", ime: "Понеделник, 8:00", podskazka: "Седмицата на XS GYM онлайн в един отчет, на телефона Ви." },
];

export const ETAP_MS = 3000;
const RED_MS = 1500;
const MEZHDU_MS = 2200;

export function useXs() {
  const malkoDvizhenie = useMalkoDvizhenie();
  const [stapka, setStapka] = useState(0);
  const [vidyani, setVidyani] = useState<string[]>(["klip"]);

  /* Клиповете: пратени, готови, кой се готви сега и на кой етап е. */
  const [prateni, setPrateni] = useState<KlipId[]>([]);
  const [gotovi, setGotovi] = useState<KlipId[]>([]);
  const [aktiven, setAktiven] = useState<KlipId | null>(null);
  const [etap, setEtap] = useState(0);
  const [pauza, setPauza] = useState(false);
  const [odobreno, setOdobreno] = useState(false);

  /* Асистентът. */
  const [koga, setKoga] = useState<KogaVika>("personalni");
  const [ton, setTon] = useState<Ton>("energichno");
  const [aPokazani, setAPokazani] = useState(0);
  const [aPusnat, setAPusnat] = useState(false);
  const [aPauza, setAPauza] = useState(false);
  const [nauchi, setNauchi] = useState(false);
  const [otgovor, setOtgovor] = useState(PARKING_PRIMER);

  /* Русе. */
  const [otzivOdobren, setOtzivOdobren] = useState(false);
  const [reklamaPitane, setReklamaPitane] = useState(false);

  const r = useMemo(() => redove(koga, ton, otgovor.trim() || PARKING_PRIMER), [koga, ton, otgovor]);
  const vieIdx = r.findIndex((x) => x.koi === "vie");
  const chakaVas = aPokazani > vieIdx && !nauchi;

  /* Клипът се готви: етап по етап, по 3 s. Без цикъл. */
  useEffect(() => {
    if (!aktiven || pauza) return;
    const t = window.setTimeout(() => {
      if (etap < ETAPI.length - 1) setEtap((x) => x + 1);
      else {
        setGotovi((g) => (g.includes(aktiven) ? g : [...g, aktiven]));
        setAktiven(null);
        setEtap(0);
      }
    }, ETAP_MS);
    return () => window.clearTimeout(t);
  }, [aktiven, etap, pauza]);

  /* Асистентът: ред по ред; спира на картата за Вас, докато не отговорите. */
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
      if (VODACH[i].ekran === "asistent") pusniAsistenta();
    },
    [vidyal, pusniAsistenta],
  );

  const otvoriEkran = (e: Ekran) => {
    const i = VODACH.findIndex((s) => s.ekran === e);
    if (i >= 0) otvoriStapka(i);
  };

  /** Пращате клип. При „Намали движението“ е готов веднага. */
  const prati = (id: KlipId) => {
    if (prateni.includes(id) || aktiven) return;
    setPrateni((p) => [...p, id]);
    setOdobreno(false);
    if (malkoDvizhenie) setGotovi((g) => [...g, id]);
    else {
      setAktiven(id);
      setEtap(0);
      setPauza(false);
    }
    if (stapka === 0) otvoriStapka(1);
  };

  const pokajiKrayaKlipove = () => {
    const vse = KLIPOVE.map((k) => k.id);
    setPrateni(vse);
    setGotovi(vse);
    setAktiven(null);
    setEtap(0);
    setPauza(false);
    if (stapka < 2) otvoriStapka(2);
  };

  const pokajiKrayaAsistent = () => {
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
    setVidyani(["klip"]);
    setPrateni([]);
    setGotovi([]);
    setAktiven(null);
    setEtap(0);
    setPauza(false);
    setOdobreno(false);
    setKoga("personalni");
    setTon("energichno");
    setAPokazani(0);
    setAPusnat(false);
    setAPauza(false);
    setNauchi(false);
    setOtgovor(PARKING_PRIMER);
    setOtzivOdobren(false);
    setReklamaPitane(false);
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
    aktiven,
    etap,
    pauza,
    setPauza,
    prati,
    pokajiKrayaKlipove,
    odobreno,
    odobri: () => setOdobreno(true),
    koga,
    setKoga,
    ton,
    setTon,
    redove: r,
    pokazaniRedove,
    zapochnati: zapochnati(r, pokazaniRedove),
    otgovoreni: otgovoreni(r, pokazaniRedove),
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
    pokajiKrayaAsistent,
    otzivOdobren,
    odobriOtziv: () => setOtzivOdobren(true),
    reklamaPitane,
    pitaiOtReklamata: () => setReklamaPitane(true),
    otnachalo,
  };
}

export type Xs = ReturnType<typeof useXs>;
