"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { PULS_TEMI, type PulsDnes, type PulsSabitie, type PulsTema } from "@/lib/puls/types";
import { demoDnes, demoNovo } from "@/lib/puls/demo";
import { greshkaTekst, pulsApi } from "./api";
import { slei, type Filtar } from "./spisak";

const STRANICA = 50;
const NA_VSEKI = 30_000;
const DEMO_NA_VSEKI = 7_000;

interface Vhod {
  zhivo: boolean;
  dnes: PulsDnes;
  sabitia: PulsSabitie[];
  filtar: Filtar;
  /** докато човек чете разгънато събитие, демото не мести лентата */
  pauza: boolean;
  saobshti: (t: string) => void;
}

/** Данните на лентата: опресняване, „Покажи още“, прочетено — живо или демо. */
export function useLenta({ zhivo, dnes, sabitia, filtar, pauza, saobshti }: Vhod) {
  const router = useRouter();
  const [spisaci, setSpisaci] = useState<Partial<Record<Filtar, PulsSabitie[]>>>({ vsichki: sabitia });
  const [krai, setKrai] = useState<Partial<Record<Filtar, boolean>>>({ vsichki: !zhivo || sabitia.length < STRANICA });
  const [neprocheteni, setNeprocheteni] = useState(dnes.neprocheteni);
  const [sega, setSega] = useState(dnes.smetnatoV);
  const [novi, setNovi] = useState<ReadonlySet<string>>(new Set());
  const [zarezhda, setZarezhda] = useState(false);
  // Сървърът е сметнал деня наново (router.refresh) → взимаме неговия брой.
  const [ot, setOt] = useState(dnes.smetnatoV);
  if (ot !== dnes.smetnatoV) {
    setOt(dnes.smetnatoV);
    setSega(dnes.smetnatoV);
    setNeprocheteni(dnes.neprocheteni);
  }

  const vsichki = spisaci.vsichki ?? [];
  const vidimi = spisaci[filtar] ?? vsichki.filter((s) => s.tema === filtar);
  const vsichkiRef = useRef(vsichki);
  useEffect(() => { vsichkiRef.current = vsichki; });

  const obnovi = useCallback(async (naRaka = false) => {
    if (!zhivo) { setSega(new Date().toISOString()); return; }
    if (naRaka) setZarezhda(true);
    try {
      const r = await pulsApi.lenta({ limit: STRANICA });
      const stari = vsichkiRef.current;
      const imame = new Set(stari.map((s) => s.id));
      const dupka = r.sabitia.length === STRANICA && stari.length > 0 && !r.sabitia.some((s) => imame.has(s.id));
      setNovi(new Set(r.sabitia.filter((s) => !imame.has(s.id)).map((s) => s.id)));
      setSpisaci((p) => {
        // Много събития наведнъж: старият списък вече има дупка, започваме от новия.
        if (dupka) return { vsichki: r.sabitia };
        const n: typeof p = {};
        for (const k of ["vsichki", ...PULS_TEMI] as const) {
          const l = p[k];
          if (l) n[k] = slei(l, k === "vsichki" ? r.sabitia : r.sabitia.filter((s) => s.tema === k));
        }
        return n;
      });
      if (dupka || stari.length === 0) setKrai({ vsichki: r.sabitia.length < STRANICA });
      setNeprocheteni(r.neprocheteni);
      setSega(new Date().toISOString());
      if (naRaka) router.refresh();
    } catch (e) {
      if (naRaka) saobshti(greshkaTekst(e, "Не успях да обновя."));
    } finally {
      if (naRaka) setZarezhda(false);
    }
  }, [zhivo, router, saobshti]);

  // Живо: на 30 s докато екранът се вижда, при връщане и при ново известие.
  useEffect(() => {
    if (!zhivo) return;
    let posledenDen = Date.now();
    const deniat = () => { posledenDen = Date.now(); router.refresh(); };
    const chas = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      void obnovi();
      if (Date.now() - posledenDen > 120_000) deniat();
    }, NA_VSEKI);
    const vidim = () => { if (document.visibilityState === "visible") { void obnovi(); deniat(); } };
    const ot = (e: MessageEvent) => { if ((e.data as { vid?: string } | null)?.vid === "puls-novo") { void obnovi(); deniat(); } };
    document.addEventListener("visibilitychange", vidim);
    navigator.serviceWorker?.addEventListener("message", ot);
    return () => {
      clearInterval(chas);
      document.removeEventListener("visibilitychange", vidim);
      navigator.serviceWorker?.removeEventListener("message", ot);
    };
  }, [zhivo, obnovi, router]);

  // Демо: ново събитие на всеки 7 секунди.
  const nomer = useRef(0);
  useEffect(() => {
    if (zhivo || pauza) return;
    const chas = setInterval(() => {
      if (document.visibilityState !== "visible" || window.scrollY > 320) return;
      const s = demoNovo(nomer.current++);
      setNovi(new Set([s.id]));
      setSpisaci((p) => ({ vsichki: slei(p.vsichki ?? [], [s]) }));
      setSega(s.created_at);
    }, DEMO_NA_VSEKI);
    return () => clearInterval(chas);
  }, [zhivo, pauza]);

  // Темата се зарежда отделно, за да има и по-старите ѝ събития.
  const zaredi = useCallback(async (f: Filtar) => {
    if (!zhivo || f === "vsichki" || spisaci[f]) return;
    try {
      const r = await pulsApi.lenta({ tema: f, limit: STRANICA });
      setSpisaci((p) => ({ ...p, [f]: slei((p.vsichki ?? []).filter((s) => s.tema === f), r.sabitia) }));
      setKrai((k) => ({ ...k, [f]: r.sabitia.length < STRANICA }));
    } catch (e) { saobshti(greshkaTekst(e, "Не успях да заредя темата.")); }
  }, [zhivo, spisaci, saobshti]);

  const oshte = useCallback(async () => {
    const posledno = vidimi.at(-1);
    if (!zhivo || !posledno) return;
    setZarezhda(true);
    try {
      const r = await pulsApi.lenta({ tema: filtar === "vsichki" ? null : filtar, predi: posledno.created_at, limit: STRANICA });
      setSpisaci((p) => ({ ...p, [filtar]: slei(p[filtar] ?? vidimi, r.sabitia) }));
      setKrai((k) => ({ ...k, [filtar]: r.sabitia.length < STRANICA }));
    } catch (e) { saobshti(greshkaTekst(e, "Не успях да заредя по-старите.")); }
    finally { setZarezhda(false); }
  }, [zhivo, vidimi, filtar, saobshti]);

  /** Без id — всички. Екранът се сменя веднага, сървърът потвърждава. */
  const prochti = useCallback(async (id?: string) => {
    const koga = new Date().toISOString();
    setSpisaci((p) => Object.fromEntries(Object.entries(p).map(([k, l]) =>
      [k, l?.map((s) => (!s.procheteno_at && (!id || s.id === id) ? { ...s, procheteno_at: koga } : s))])));
    if (!zhivo) return;
    setNeprocheteni((n) => (id ? Math.max(0, n - 1) : 0));
    try {
      setNeprocheteni((await pulsApi.procheteno(id)).neprocheteni);
      router.refresh();
    } catch (e) {
      saobshti(greshkaTekst(e, "Не се записа като прочетено."));
      void obnovi();
    }
  }, [zhivo, router, saobshti, obnovi]);

  const denSega = zhivo ? dnes : demoDnes(vsichki, new Date(sega));
  return {
    vsichki, vidimi, novi, sega, zarezhda, dnes: denSega,
    neprocheteni: zhivo ? neprocheteni : denSega.neprocheteni,
    imaOshte: zhivo && !krai[filtar],
    obnovi, oshte, prochti, zaredi: zaredi as (f: PulsTema | "vsichki") => Promise<void>,
  };
}
