"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { DOSTAVENI_BAZA, SABITIA, type OpitVid, type Promyana, type Shofyor } from "./danni";
import { PREDAVA_NACHALO, opitPromyana, type Predava } from "./smetki";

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

export type Ekran = "obazhdania" | "shofyori" | "kuhnya" | "dnevnici" | "otchet" | "nastroiki";
export type Stapka = { id: string; ekran: Ekran; ime: string; podskazka: string };

/** Водачът: права пътека от 7 стъпки. Последната е сутрешното съобщение. */
export const VODACH: Stapka[] = [
  { id: "den", ekran: "obazhdania", ime: "Едно обаждане сменя всичко", podskazka: "Гледай как всяко обаждане сменя маршрута и кухнята за утре." },
  { id: "shofyor", ekran: "shofyori", ime: "Шофьорът на телефона", podskazka: "Натисни „✓ Доставено“ на един адрес." },
  { id: "kuhnya", ekran: "kuhnya", ime: "Листът за кухнята", podskazka: "Бройките идват от маршрутите. Виж и таба „Метро“." },
  { id: "dnevnik", ekran: "dnevnici", ime: "Дневниците от телефона", podskazka: "Натисни хладилник, после температурата." },
  { id: "nastroiki", ekran: "nastroiki", ime: "Ти решаваш кога те търси", podskazka: "Напиши името на фирмата си и виж поздрава." },
  { id: "mesec", ekran: "otchet", ime: "Отчетът за месеца", podskazka: "Нови, отписани и защо, с един сигнал за храната." },
  { id: "sutrin", ekran: "otchet", ime: "В 5:00: готово за деня", podskazka: "Така ще изглежда твоето утро." },
];

const RED_MS = 620;
const PAUZA_MS = 1250;

export type Opit = { id: string; klient: string; vid: OpitVid; promyana: Promyana };

export function useDen() {
  const malkoDvizhenie = useMalkoDvizhenie();
  const [hod, setHod] = useState(-1);
  const [faza, setFaza] = useState(0);
  const [pauza, setPauza] = useState(false);
  const [stapka, setStapka] = useState(0);
  const [vidyani, setVidyani] = useState<string[]>(["den"]);
  const [opiti, setOpiti] = useState<Opit[]>([]);
  const [dostaveni, setDostaveni] = useState<Record<Shofyor, { id: string; chas: string }[]>>({ angel: [], hristo: [], dimo: [] });
  const [firma, setFirma] = useState("");
  const [predava, setPredava] = useState<Predava>(PREDAVA_NACHALO);
  const [metro, setMetro] = useState<string[]>([]);
  const [termometar, setTermometar] = useState<Record<string, number>>({});
  const [otchet, setOtchet] = useState<"den" | "mesec">("mesec");

  const kraj = SABITIA.length;

  /* Таймерът на деня: репликите излизат една по една, после промяната, после следващото обаждане. */
  useEffect(() => {
    if (hod < 0 || hod >= kraj || pauza) return;
    const redove = SABITIA[hod].replika.length;
    const t = window.setTimeout(
      () => {
        if (faza < redove) setFaza((f) => f + 1);
        else {
          setHod((h) => h + 1);
          setFaza(0);
        }
      },
      faza < redove ? RED_MS : PAUZA_MS,
    );
    return () => window.clearTimeout(t);
  }, [hod, faza, pauza, kraj]);

  /** Колко обаждания вече са сменили нещо. */
  const hodove = hod < 0 ? 0 : hod >= kraj ? kraj : hod + (faza >= SABITIA[hod].replika.length ? 1 : 0);
  const gotovo = hod >= kraj;

  const promeni = useMemo<Promyana[]>(
    () => [...SABITIA.slice(0, hodove).flatMap((s) => s.promeni), ...opiti.map((o) => o.promyana)],
    [hodove, opiti],
  );

  const vidyal = useCallback((id: string) => setVidyani((v) => (v.includes(id) ? v : [...v, id])), []);

  const otvoriStapka = useCallback(
    (i: number) => {
      const s = VODACH[i];
      setStapka(i);
      vidyal(s.id);
      if (s.id === "mesec") setOtchet("mesec");
      if (s.id === "sutrin") setOtchet("den");
    },
    [vidyal],
  );

  const otvoriEkran = (e: Ekran) => {
    const i = VODACH.findIndex((s) => s.ekran === e);
    if (i >= 0) otvoriStapka(e === "otchet" && otchet === "den" ? VODACH.length - 1 : i);
  };

  const pusni = () => {
    otvoriStapka(0);
    setPauza(false);
    setFaza(0);
    setHod(malkoDvizhenie ? kraj : 0);
  };

  const pokajiKraya = () => {
    setPauza(false);
    setFaza(0);
    setHod(kraj);
  };

  const opitai = (klient: string, vid: OpitVid) => {
    const promyana = opitPromyana(klient, vid);
    if (!promyana) return;
    setOpiti((x) => [...x.filter((p) => p.klient !== klient), { id: `${klient}-${vid}-${x.length}`, klient, vid, promyana }]);
  };

  const dostavi = (s: Shofyor, id: string) =>
    setDostaveni((d) => {
      if (d[s].some((x) => x.id === id)) return d;
      const posleden = d[s].length ? d[s][d[s].length - 1].chas : DOSTAVENI_BAZA[s].chas;
      const [h, m] = posleden.split(":").map(Number);
      const min = h * 60 + m + 3;
      const chas = `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
      return { ...d, [s]: [...d[s], { id, chas }] };
    });

  const otnachalo = () => {
    setHod(-1);
    setFaza(0);
    setPauza(false);
    setStapka(0);
    setVidyani(["den"]);
    setOpiti([]);
    setDostaveni({ angel: [], hristo: [], dimo: [] });
    setFirma("");
    setPredava(PREDAVA_NACHALO);
    setMetro([]);
    setTermometar({});
    setOtchet("mesec");
  };

  return {
    malkoDvizhenie,
    hod,
    faza,
    hodove,
    gotovo,
    pauza,
    setPauza,
    pusni,
    pokajiKraya,
    promeni,
    stapka,
    otvoriStapka,
    otvoriEkran,
    ekran: VODACH[stapka].ekran,
    vidyani,
    opiti,
    opitai,
    dostaveni,
    dostavi,
    firma,
    setFirma,
    predava,
    smeniPredava: (k: keyof Predava) => setPredava((p) => (k === "chovek" ? p : { ...p, [k]: !p[k] })),
    metro,
    smeniMetro: (id: string) => setMetro((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id])),
    termometar,
    zapishi: (id: string, v: number) => setTermometar((t) => ({ ...t, [id]: v })),
    otchet,
    setOtchet,
    otnachalo,
  };
}

export type Den = ReturnType<typeof useDen>;

/** Името в поздрава и в лентата на софтуера. */
export const imeFirma = (firma: string) => firma.trim();
