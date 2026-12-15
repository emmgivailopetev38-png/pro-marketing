"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { NESHTA, kluch, razberi, type Ezik, type Faza, type Poprava, type Stapka } from "./danni";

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

/** Колко неща има седмицата. hod = колко са готови (−1 = още не е пусната). */
export const HOD_KRAI = NESHTA.length;
/** По едно ново нещо на 4,6 s: 5 неща ≈ 19 s. */
const HOD_MS = 4600;

const dvete = <T,>(v: T): Record<Faza, T> => ({ b2b: v, b2c: v });

export interface RedTi {
  chas: string;
  tekst: string;
}

/** Цялото състояние на демото. Фазата е единственият източник на истина за екраните и отчета. */
export function useMashina() {
  const malkoDvizhenie = useMalkoDvizhenie();
  const [faza, setFaza] = useState<Faza>("b2b");
  const [ezik, setEzik] = useState<Ezik>("bg");
  const [stapka, setStapka] = useState<Stapka>("start");
  const [vidyani, setVidyani] = useState<Stapka[]>(["start"]);
  const [hod, setHod] = useState<Record<Faza, number>>(dvete(-1));
  const [pauza, setPauza] = useState(false);
  const [izbrano, setIzbrano] = useState<number | null>(null);
  const [odobreni, setOdobreni] = useState<string[]>([]);
  const [popravki, setPopravki] = useState<Record<string, Poprava>>({});
  const [popravyane, setPopravyane] = useState<number | null>(null);
  const [izrechenie, setIzrechenie] = useState("");
  const [nerazbrano, setNerazbrano] = useState(false);
  const [budjetSam, setBudjetSam] = useState(true);
  const [budjetOdobren, setBudjetOdobren] = useState<Record<Faza, boolean>>(dvete(false));
  const [pauzirani, setPauzirani] = useState<Record<Faza, string[]>>(dvete<string[]>([]));
  const [pusnati, setPusnati] = useState<Record<Faza, string[]>>(dvete<string[]>([]));
  const [hvanataOk, setHvanataOk] = useState<Record<Faza, boolean>>(dvete(false));
  const [tiRedove, setTiRedove] = useState<Record<Faza, RedTi[]>>(dvete<RedTi[]>([]));
  const [poeti, setPoeti] = useState<string[]>([]);
  const taimer = useRef<number | null>(null);
  const techeZa = useRef<Faza | null>(null);

  const spriTaimer = () => {
    if (taimer.current !== null) window.clearInterval(taimer.current);
    taimer.current = null;
  };

  useEffect(() => () => spriTaimer(), []);

  const otvori = useCallback((s: Stapka) => {
    setStapka(s);
    setVidyani((v) => (v.includes(s) ? v : [...v, s]));
    setPopravyane(null);
  }, []);

  const tikni = (f: Faza) => {
    spriTaimer();
    techeZa.current = f;
    taimer.current = window.setInterval(() => {
      setHod((h) => {
        const sled = h[f] + 1;
        if (sled >= HOD_KRAI) {
          spriTaimer();
          techeZa.current = null;
          return { ...h, [f]: HOD_KRAI };
        }
        return { ...h, [f]: sled };
      });
    }, HOD_MS);
  };

  /** Уау-то: агентът прави седмицата пред очите му, по едно нещо. */
  const pusni = () => {
    const f = faza;
    otvori("sedmica");
    setIzbrano(null);
    setPauza(false);
    if (malkoDvizhenie) {
      spriTaimer();
      setHod((h) => ({ ...h, [f]: HOD_KRAI }));
      return;
    }
    setHod((h) => ({ ...h, [f]: 1 }));
    tikni(f);
  };

  const pokajiKraya = () => {
    spriTaimer();
    techeZa.current = null;
    setPauza(false);
    setHod((h) => ({ ...h, [faza]: HOD_KRAI }));
  };

  const pauzaIliNapred = () => {
    if (pauza) {
      setPauza(false);
      tikni(faza);
    } else {
      spriTaimer();
      setPauza(true);
    }
  };

  /** Смяна на фазата: другата фаза се показва с готова седмица, ако първата вече е пусната. */
  const smeniFaza = (f: Faza) => {
    if (f === faza) return;
    if (techeZa.current) pokajiKraya();
    setHod((h) => (h[faza] >= 0 && h[f] < 0 ? { ...h, [f]: HOD_KRAI } : h));
    setFaza(f);
    setIzbrano(null);
    setPopravyane(null);
  };

  /** Стъпките след уау-то винаги виждат готовата седмица. */
  const kamStapka = (s: Stapka) => {
    if ((s === "ezici" || s === "popravi") && hod[faza] < HOD_KRAI) pokajiKraya();
    if (s === "sedmica" && hod[faza] < 0) {
      pusni();
      return;
    }
    otvori(s === "start" && hod[faza] >= 0 ? "sedmica" : s);
  };

  const odobri = (i: number) => {
    const k = kluch(faza, i);
    setOdobreni((o) => (o.includes(k) ? o : [...o, k]));
    setPopravyane(null);
  };

  const odobriVsichki = () => setOdobreni((o) => [...new Set([...o, ...NESHTA.map((_, i) => kluch(faza, i))])]);

  const zapochniPoprava = (i: number) => {
    setPopravyane(i);
    setIzbrano(i);
    setIzrechenie("");
    setNerazbrano(false);
  };

  const poprav = (tekst: string) => {
    if (popravyane === null) return;
    const p = razberi(tekst);
    if (!p) {
      setNerazbrano(true);
      return;
    }
    const k = kluch(faza, popravyane);
    setPopravki((x) => ({ ...x, [k]: { ...x[k], ...p } }));
    setOdobreni((o) => o.filter((y) => y !== k));
    setNerazbrano(false);
    setPopravyane(null);
  };

  const dobaviTi = (tekst: string) =>
    setTiRedove((t) => ({ ...t, [faza]: [...t[faza], { chas: "сега", tekst }] }));

  const pauzirai = (id: string, ime: string) => {
    setPauzirani((p) => ({ ...p, [faza]: [...p[faza], id] }));
    setPusnati((p) => ({ ...p, [faza]: p[faza].filter((x) => x !== id) }));
    dobaviTi(`Спря „${ime}“ с ⏸.`);
  };

  const pusniOtnovo = (id: string, ime: string) => {
    setPauzirani((p) => ({ ...p, [faza]: p[faza].filter((x) => x !== id) }));
    setPusnati((p) => ({ ...p, [faza]: [...p[faza], id] }));
    dobaviTi(`Пусна отново „${ime}“.`);
  };

  const otnachalo = () => {
    spriTaimer();
    techeZa.current = null;
    setFaza("b2b");
    setEzik("bg");
    setStapka("start");
    setVidyani(["start"]);
    setHod(dvete(-1));
    setPauza(false);
    setIzbrano(null);
    setOdobreni([]);
    setPopravki({});
    setPopravyane(null);
    setIzrechenie("");
    setNerazbrano(false);
    setBudjetSam(true);
    setBudjetOdobren(dvete(false));
    setPauzirani(dvete<string[]>([]));
    setPusnati(dvete<string[]>([]));
    setHvanataOk(dvete(false));
    setTiRedove(dvete<RedTi[]>([]));
    setPoeti([]);
  };

  return {
    malkoDvizhenie,
    faza,
    smeniFaza,
    ezik,
    setEzik,
    stapka,
    vidyani,
    otvori,
    kamStapka,
    hod: hod[faza],
    pauza,
    pusni,
    pokajiKraya,
    pauzaIliNapred,
    izbrano,
    setIzbrano,
    odobreni,
    odobri,
    odobriVsichki,
    popravki,
    popravyane,
    zapochniPoprava,
    otkaziPoprava: () => setPopravyane(null),
    izrechenie,
    setIzrechenie,
    nerazbrano,
    poprav,
    budjetSam,
    smeniBudjet: (sam: boolean) => {
      if (sam === budjetSam) return;
      setBudjetSam(sam);
      dobaviTi(sam ? "Остави агента да мести до 20 % от бюджета сам." : "Реши: бюджетът се мести само след твоето „Одобри“.");
    },
    budjetOdobren: budjetOdobren[faza],
    odobriBudjet: () => {
      setBudjetOdobren((b) => ({ ...b, [faza]: true }));
      dobaviTi("Одобри преместването на бюджета.");
    },
    pauzirani: pauzirani[faza],
    pusnati: pusnati[faza],
    pauzirai,
    pusniOtnovo,
    hvanataOk: hvanataOk[faza],
    odobriHvanata: () => {
      setHvanataOk((h) => ({ ...h, [faza]: true }));
      dobaviTi("Одобри пренаписаната реклама.");
    },
    tiRedove: tiRedove[faza],
    poeti,
    poemi: (id: string) => setPoeti((p) => (p.includes(id) ? p : [...p, id])),
    otnachalo,
  };
}

export type Mashina = ReturnType<typeof useMashina>;
