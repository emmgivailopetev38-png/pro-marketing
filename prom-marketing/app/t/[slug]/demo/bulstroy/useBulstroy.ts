"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { ETAPI_PORACHKA, MIN_KUPUVACH, MIN_ODOBRENIE, PLOSHT_NACHALO, PORACHKI, SEDMICA, type Porachka, type UslugaId } from "./danni";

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

export type Ekran = "sait" | "oferti" | "porachki" | "kompleks" | "otchet";
export type Stapka = { id: string; ekran: Ekran; ime: string; podskazka: string };

/** Водачът: 6 стъпки. Уау-то е в 2 (офертата се прави сама), краят е отчетът в понеделник. */
export const VODACH: Stapka[] = [
  { id: "sait", ekran: "sait", ime: "Клиентът пита за покрив", podskazka: "Това е сайтът Ви. Изберете ремонт и площ, после пратете запитването като клиент." },
  { id: "pravi", ekran: "oferti", ime: "Офертата се прави сама", podskazka: "Гледайте как запитването става оферта по Вашите цени. Вие само я одобрявате." },
  { id: "prieta", ekran: "oferti", ime: "Клиентът я приема", podskazka: "Одобрете офертата. Клиентът я получава, отваря и приема от телефона си." },
  { id: "porachki", ekran: "porachki", ime: "Всички поръчки на едно място", podskazka: "Местете поръчката напред. Клиентът получава SMS сам, без обаждане от Вас." },
  { id: "kompleks", ekran: "kompleks", ime: "Жилищният комплекс", podskazka: "Страницата на новата сграда. Изберете апартамент и запишете оглед като купувач." },
  { id: "otchet", ekran: "otchet", ime: "Понеделник, 8:00", podskazka: "Седмицата на фирмата в един отчет, на телефона Ви." },
];

export const ETAPI_OFERTA = ["Запитването е прието", "Сметка по Вашите цени", "Проверка по снимката", "Текстът на офертата", "Готова за одобрение"];
export const STATUSI = ["Пратена на Стефан · 10:42", "Отворена от телефона · 11:05", "Приета · 13:20"];

const ETAP_MS = 2300;
const STATUS_MS = 1700;

export type Sastoyanie = { izprateno: boolean; odobrena: boolean; prieta: boolean; ogledi: number; garancia: 5 | 10 };

/** Отчетът в понеделник: само от SEDMICA и от изборите в симулацията. */
export function otchet(s: Sastoyanie) {
  const ot = s.izprateno ? 1 : 0;
  const pokrivi = SEDMICA.filter((z) => z.kakvo === "pokriv").length + ot;
  const oferti = SEDMICA.filter((z) => z.oferta).length + (s.odobrena ? 1 : 0);
  const prieti = SEDMICA.filter((z) => z.prieta).length + (s.prieta ? 1 : 0);
  const kupuvachi = SEDMICA.filter((z) => z.kakvo === "kompleks").length + s.ogledi;
  const nosht = SEDMICA.filter((z) => z.nosht).length;
  return {
    zapitvania: pokrivi + kupuvachi,
    pokrivi,
    oferti,
    prieti,
    kupuvachi,
    ogledi: s.ogledi,
    nosht,
    minuti: oferti * MIN_ODOBRENIE + kupuvachi * MIN_KUPUVACH,
    garancia: s.garancia,
  };
}

export const PALEN: Sastoyanie = { izprateno: true, odobrena: true, prieta: true, ogledi: 1, garancia: 10 };

export function useBulstroy() {
  const malkoDvizhenie = useMalkoDvizhenie();
  const [stapka, setStapka] = useState(0);
  const [vidyani, setVidyani] = useState<string[]>(["sait"]);

  /* Запитването в сайта. */
  const [uslugaId, setUslugaId] = useState<UslugaId>("keremidi");
  const [ploshtTekst, setPloshtTekst] = useState(String(PLOSHT_NACHALO));
  const [izprateno, setIzprateno] = useState(false);

  /* Офертата: етапите, паузата, гаранцията, одобрението и статусите след него. */
  const [etap, setEtap] = useState(0);
  const [pravi, setPravi] = useState(false);
  const [pauza, setPauza] = useState(false);
  const [garancia, setGarancia] = useState<5 | 10>(10);
  const [odobrena, setOdobrena] = useState(false);
  const [statusi, setStatusi] = useState(0);

  /* Поръчките. */
  const [stari, setStari] = useState<Porachka[]>(PORACHKI);
  const [novaRachno, setNovaRachno] = useState(0);
  const [sms, setSms] = useState<{ klient: string; etap: string } | null>(null);

  /* Комплексът. */
  const [stai, setStai] = useState<0 | 1 | 2 | 3>(0);
  const [izbran, setIzbran] = useState<string | null>(null);
  const [ogledi, setOgledi] = useState<{ ap: string; chas: string }[]>([]);

  const plosht = Math.min(2000, Math.max(10, Number.parseInt(ploshtTekst, 10) || PLOSHT_NACHALO));
  const gotova = izprateno && !pravi && etap >= ETAPI_OFERTA.length;
  const prieta = statusi >= STATUSI.length;

  /* Офертата се прави: етап по етап, без цикъл. */
  useEffect(() => {
    if (!pravi || pauza) return;
    const t = window.setTimeout(() => {
      if (etap < ETAPI_OFERTA.length - 1) setEtap((x) => x + 1);
      else {
        setEtap(ETAPI_OFERTA.length);
        setPravi(false);
      }
    }, ETAP_MS);
    return () => window.clearTimeout(t);
  }, [pravi, pauza, etap]);

  /* След одобрението: пратена → отворена → приета. */
  useEffect(() => {
    if (!odobrena || statusi >= STATUSI.length) return;
    const t = window.setTimeout(() => setStatusi((n) => n + 1), statusi === 0 ? 400 : STATUS_MS);
    return () => window.clearTimeout(t);
  }, [odobrena, statusi]);

  /* Новата поръчка на Стефан: етапът следва офертата, а Вие можете да я местите и напред. */
  const avtoEtap = prieta ? 3 : odobrena ? 2 : 0;
  const novaEtap = ETAPI_PORACHKA[Math.max(avtoEtap, novaRachno)];
  const porachki: Porachka[] = izprateno ? [{ id: "nova", klient: "Стефан · Здравец", kakvo: "Покрив от сайта, днес", etap: novaEtap }, ...stari] : stari;

  const vidyal = useCallback((id: string) => setVidyani((v) => (v.includes(id) ? v : [...v, id])), []);

  const izprati = useCallback(() => {
    if (izprateno) return;
    setIzprateno(true);
    setPauza(false);
    if (malkoDvizhenie) setEtap(ETAPI_OFERTA.length);
    else {
      setEtap(0);
      setPravi(true);
    }
  }, [izprateno, malkoDvizhenie]);

  const otvoriStapka = useCallback(
    (i: number) => {
      setStapka(i);
      vidyal(VODACH[i].id);
      if (VODACH[i].ekran === "oferti") izprati();
    },
    [vidyal, izprati],
  );

  const otvoriEkran = (e: Ekran) => {
    const i = VODACH.findIndex((s) => s.ekran === e);
    if (i >= 0) otvoriStapka(i);
  };

  const pokajiKrayaOferta = () => {
    setIzprateno(true);
    setPravi(false);
    setPauza(false);
    setEtap(ETAPI_OFERTA.length);
  };

  const odobri = () => {
    if (!gotova || odobrena) return;
    setOdobrena(true);
    if (malkoDvizhenie) setStatusi(STATUSI.length);
    if (stapka === 1) otvoriStapka(2);
  };

  const napredPorachka = (id: string) => {
    const p = porachki.find((x) => x.id === id);
    if (!p) return;
    const i = ETAPI_PORACHKA.indexOf(p.etap);
    if (i >= ETAPI_PORACHKA.length - 1) return;
    const nov = ETAPI_PORACHKA[i + 1];
    if (id === "nova") setNovaRachno(i + 1);
    else setStari((all) => all.map((x) => (x.id === id ? { ...x, etap: nov } : x)));
    setSms({ klient: p.klient.split(" · ")[0], etap: nov });
  };

  const zapishiOgled = (ap: string, chas: string) => setOgledi((o) => (o.some((x) => x.ap === ap) ? o : [...o, { ap, chas }]));

  const otnachalo = () => {
    setStapka(0);
    setVidyani(["sait"]);
    setUslugaId("keremidi");
    setPloshtTekst(String(PLOSHT_NACHALO));
    setIzprateno(false);
    setEtap(0);
    setPravi(false);
    setPauza(false);
    setGarancia(10);
    setOdobrena(false);
    setStatusi(0);
    setStari(PORACHKI);
    setNovaRachno(0);
    setSms(null);
    setStai(0);
    setIzbran(null);
    setOgledi([]);
  };

  return {
    malkoDvizhenie,
    stapka,
    ekran: VODACH[stapka].ekran,
    vidyani,
    otvoriStapka,
    otvoriEkran,
    uslugaId,
    setUslugaId,
    ploshtTekst,
    setPloshtTekst,
    plosht,
    izprateno,
    izprati,
    etap,
    pravi,
    pauza,
    setPauza,
    gotova,
    pokajiKrayaOferta,
    garancia,
    setGarancia,
    odobrena,
    odobri,
    statusi,
    prieta,
    porachki,
    napredPorachka,
    sms,
    stai,
    setStai,
    izbran,
    setIzbran,
    ogledi,
    zapishiOgled,
    sastoyanie: { izprateno, odobrena, prieta, ogledi: ogledi.length, garancia } as Sastoyanie,
    otnachalo,
  };
}

export type Bs = ReturnType<typeof useBulstroy>;
