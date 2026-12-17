"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { SABITIA, type Sabitie, type SpecId, type UslugaId, type Zapis } from "./danni";
import { NASTROIKI_NACHALO, aktivni, doKade, min, type Napomnyane, type Nastroiki } from "./smetki";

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

export type Ekran = "zapisvane" | "grafik" | "facebook" | "otchet" | "nastroiki";
export type Stapka = { id: string; ekran: Ekran; ime: string; podskazka: string };

/** Водачът: права пътека от 7 стъпки. Последната е отчетът в понеделник. */
export const VODACH: Stapka[] = [
  { id: "den", ekran: "zapisvane", ime: "Един ден в центъра", podskazka: "Гледайте как часовете влизат сами в графика, от сутринта до 21:40." },
  { id: "opitai", ekran: "zapisvane", ime: "Сега опитайте Вие", podskazka: "Запишете час от телефона на родителя и вижте графика." },
  { id: "grafik", ekran: "grafik", ime: "Целият екип в един график", podskazka: "Изберете специалист и вижте седмицата му." },
  { id: "psiholog", ekran: "grafik", ime: "Всеки вижда своя ден", podskazka: "Така психологът вижда деня си, на телефона." },
  { id: "facebook", ekran: "facebook", ime: "Facebook страницата", podskazka: "Натиснете „📅 Запишете час“ под някой пост." },
  { id: "nastroiki", ekran: "nastroiki", ime: "Вие решавате", podskazka: "Изключете една услуга и вижте телефона на родителя." },
  { id: "otchet", ekran: "otchet", ime: "Понеделник, 8:00", podskazka: "Така ще изглежда седмицата Ви в един отчет." },
];

const RED_MS = 650;
const PAUZA_MS = 1300;

/** Колко реда показва събитието на телефона (с потвърждението накрая). */
export const brRedove = (s: Sabitie) => s.redove.length + (s.potvarzhdenie || s.id === "e9" ? 1 : 0);

export function useDen() {
  const malkoDvizhenie = useMalkoDvizhenie();
  const [hod, setHod] = useState(-1);
  const [faza, setFaza] = useState(0);
  const [pauza, setPauza] = useState(false);
  const [stapka, setStapka] = useState(0);
  const [vidyani, setVidyani] = useState<string[]>(["den"]);
  const [opiti, setOpiti] = useState<Zapis[]>([]);
  const [nastroiki, setNastroiki] = useState<Nastroiki>(NASTROIKI_NACHALO);
  const [psihIzgled, setPsihIzgled] = useState(false);
  const [fb, setFb] = useState<Record<string, "ok" | "popravka">>({});
  const [opitUsluga, setOpitUsluga] = useState<UslugaId | null>(null);
  const [telRezhim, setTelRezhim] = useState<"sim" | "opit">("sim");

  const kraj = SABITIA.length;

  /* Таймерът на деня: редовете излизат един по един, после пауза и следващото събитие. Без цикъл. */
  useEffect(() => {
    if (hod < 0 || hod >= kraj || pauza) return;
    const redove = brRedove(SABITIA[hod]);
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

  const hodove = hod < 0 ? 0 : hod >= kraj ? kraj : hod + (faza >= brRedove(SABITIA[hod]) ? 1 : 0);
  const gotovo = hod >= kraj;
  const chas = hod < 0 ? "07:10" : gotovo ? "21:40" : SABITIA[hod].chas;
  /** Сега в симулацията (за днешните свободни часове). */
  const segaMin = hod < 0 ? min("07:10") : gotovo ? min("21:40") : Math.max(min(SABITIA[hod].chas.slice(0, 5)), doKade(hodove));

  const zaeti = useMemo(() => aktivni(hodove, opiti), [hodove, opiti]);

  const vidyal = useCallback((id: string) => setVidyani((v) => (v.includes(id) ? v : [...v, id])), []);

  const otvoriStapka = useCallback(
    (i: number) => {
      const s = VODACH[i];
      setStapka(i);
      vidyal(s.id);
      if (s.id === "opitai") setTelRezhim("opit");
      if (s.id === "den") setTelRezhim("sim");
      if (s.id === "psiholog") setPsihIzgled(true);
      if (s.id === "grafik") setPsihIzgled(false);
    },
    [vidyal],
  );

  const otvoriEkran = (e: Ekran) => {
    const i = VODACH.findIndex((s) => s.ekran === e);
    if (i >= 0) otvoriStapka(i);
  };

  const pusni = () => {
    otvoriStapka(0);
    setPauza(false);
    setFaza(0);
    setHod(malkoDvizhenie ? kraj : 0);
  };

  const pokajiKraya = () => {
    if (VODACH[stapka].id !== "den") otvoriStapka(0);
    setTelRezhim("sim");
    setPauza(false);
    setFaza(0);
    setHod(kraj);
  };

  const opitai = (z: { usluga: UslugaId; den: number; chas: string; spec: SpecId; dete: string }) => {
    const nov: Zapis = {
      ...z,
      id: `o${opiti.length + 1}`,
      dalzh: nastroiki.dalzh[z.usluga],
      dete: z.dete.trim() || "Вики, 5 мес.",
      iztochnik: "vie",
      status: "potvarden",
      opit: true,
    };
    setOpiti((x) => [...x, nov]);
    return nov;
  };

  /** От поста във Facebook към записването, с избрана услуга. */
  const zapishiOtPost = (u: UslugaId) => {
    setOpitUsluga(u);
    otvoriStapka(1);
  };

  const otnachalo = () => {
    setHod(-1);
    setFaza(0);
    setPauza(false);
    setStapka(0);
    setVidyani(["den"]);
    setOpiti([]);
    setNastroiki(NASTROIKI_NACHALO);
    setPsihIzgled(false);
    setFb({});
    setOpitUsluga(null);
    setTelRezhim("sim");
  };

  return {
    malkoDvizhenie,
    hod,
    faza,
    hodove,
    gotovo,
    chas,
    segaMin,
    pauza,
    setPauza,
    pusni,
    pokajiKraya,
    zaeti,
    stapka,
    otvoriStapka,
    otvoriEkran,
    ekran: VODACH[stapka].ekran,
    vidyani,
    opiti,
    opitai,
    nastroiki,
    smeniOnline: (u: UslugaId) => setNastroiki((n) => ({ ...n, online: { ...n.online, [u]: !n.online[u] } })),
    smeniDalzh: (u: UslugaId, m: number) => setNastroiki((n) => ({ ...n, dalzh: { ...n.dalzh, [u]: m } })),
    smeniNapomnyane: (v: Napomnyane) => setNastroiki((n) => ({ ...n, napomnyane: v })),
    psihIzgled,
    setPsihIzgled,
    fb,
    smeniFb: (id: string, v: "ok" | "popravka") => setFb((f) => ({ ...f, [id]: v })),
    opitUsluga,
    setOpitUsluga,
    telRezhim,
    setTelRezhim,
    zapishiOtPost,
    otnachalo,
  };
}

export type Den = ReturnType<typeof useDen>;
