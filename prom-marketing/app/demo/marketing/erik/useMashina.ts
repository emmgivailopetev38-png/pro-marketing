"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { PRIMER_IZRECHENIE, otIzrechenie, type Biznes, type Izbor, type NovPost, type Politika, type Post, type Pravilo, type Stapka, type Vid } from "./danni";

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

/** Ходовете на уау-то: 1 гледа снимките, 2 избира 5, 3–7 подрежда по един ден, 8 готово. */
export const HOD_KRAI = 8;
const HOD_MS = 650;

export type { Politika, Pravilo } from "./danni";

const NACHALNA_POLITIKA: Politika = { storie: "samo", post: "chaka", otgovor: "samo" };
const nikoi = <T,>(v: T): Record<Biznes, T> => ({ agencia: v, remonti: v });

/** Цялото състояние на демото: една седмица от маркетинга на двата бизнеса. */
export function useMashina() {
  const malkoDvizhenie = useMalkoDvizhenie();
  const [biznes, setBiznes] = useState<Biznes>("remonti");
  const [stapka, setStapka] = useState<Stapka>("papka");
  const [vidyani, setVidyani] = useState<Stapka[]>(["papka"]);
  const [hod, setHod] = useState<Record<Biznes, number>>(nikoi(-1));
  const [politika, setPolitika] = useState<Politika>(NACHALNA_POLITIKA);
  const [odobreni, setOdobreni] = useState<string[]>([]);
  const [kratki, setKratki] = useState<string[]>([]);
  const [popravyane, setPopravyane] = useState<string | null>(null);
  const [pomniNovo, setPomniNovo] = useState<Record<Biznes, string[]>>(nikoi<string[]>([]));
  const [izrechenie, setIzrechenie] = useState<Record<Biznes, string>>(PRIMER_IZRECHENIE);
  const [nov, setNov] = useState<NovPost | null>(null);
  const [pokazani, setPokazani] = useState(0);
  const [mislene, setMislene] = useState(false);
  const [dobaveni, setDobaveni] = useState<Post[]>([]);
  const [izprateni, setIzprateni] = useState<string[]>([]);
  const [reklamaOk, setReklamaOk] = useState<Record<Biznes, boolean>>(nikoi(false));
  const [pomalko, setPomalko] = useState<Record<Biznes, boolean>>(nikoi(false));
  const [ofertaM2, setOfertaM2] = useState(5);
  const [oferta, setOferta] = useState<"nyama" | "gotova" | "izpratena">("nyama");
  const broiNovi = useRef(0);
  const hodTaimer = useRef<number | null>(null);
  const hodZa = useRef<Biznes | null>(null);
  const pisheTaimer = useRef<number | null>(null);
  const pisheChaka = useRef<number | null>(null);

  const spriHod = useCallback(() => {
    if (hodTaimer.current !== null) window.clearInterval(hodTaimer.current);
    hodTaimer.current = null;
    if (hodZa.current) {
      const b = hodZa.current;
      setHod((h) => ({ ...h, [b]: HOD_KRAI }));
    }
    hodZa.current = null;
  }, []);

  const spriPishe = () => {
    if (pisheTaimer.current !== null) window.clearInterval(pisheTaimer.current);
    pisheTaimer.current = null;
    if (pisheChaka.current !== null) window.clearTimeout(pisheChaka.current);
    pisheChaka.current = null;
  };

  useEffect(
    () => () => {
      if (hodTaimer.current !== null) window.clearInterval(hodTaimer.current);
      if (pisheTaimer.current !== null) window.clearInterval(pisheTaimer.current);
      if (pisheChaka.current !== null) window.clearTimeout(pisheChaka.current);
    },
    [],
  );

  const otvori = useCallback((s: Stapka) => {
    setStapka(s);
    setVidyani((v) => (v.includes(s) ? v : [...v, s]));
    setPopravyane(null);
  }, []);

  /** Смяна на бизнеса: след стъпка 1 другият бизнес винаги се вижда с готова седмица. */
  const smeniBiznes = (b: Biznes) => {
    spriHod();
    if (stapka !== "papka") setHod((h) => (h[b] < 0 ? { ...h, [b]: HOD_KRAI } : h));
    setBiznes(b);
    setPopravyane(null);
  };

  /** Уау-то: папката влиза и седмицата се подрежда пред очите му. */
  const pusni = () => {
    spriHod();
    const b = biznes;
    otvori("sedmica");
    if (malkoDvizhenie) {
      setHod((h) => ({ ...h, [b]: HOD_KRAI }));
      return;
    }
    setHod((h) => ({ ...h, [b]: 0 }));
    hodZa.current = b;
    hodTaimer.current = window.setInterval(() => {
      setHod((h) => {
        const sled = h[b] + 1;
        if (sled >= HOD_KRAI) {
          if (hodTaimer.current !== null) window.clearInterval(hodTaimer.current);
          hodTaimer.current = null;
          hodZa.current = null;
          return { ...h, [b]: HOD_KRAI };
        }
        return { ...h, [b]: sled };
      });
    }, HOD_MS);
  };

  const pokajiKraya = () => spriHod();

  const smeniPravilo = (k: keyof Politika, v: Pravilo) => setPolitika((p) => ({ ...p, [k]: v }));

  const chakaTeb = (vid: Vid) => politika[vid] === "chaka";

  const odobri = (id: string) => {
    setOdobreni((o) => (o.includes(id) ? o : [...o, id]));
    setPopravyane(null);
  };

  /** „Поправи → По-кратко“: текстът става кратък и асистентът го запомня. */
  const napraviKratko = (id: string, b: Biznes) => {
    setKratki((k) => (k.includes(id) ? k : [...k, id]));
    setPopravyane(null);
    const red = b === "remonti" ? "Постовете за ремонтите: до 2 изречения." : "Постовете за агенцията: по-кратко, само с призива.";
    setPomniNovo((p) => (p[b].includes(red) ? p : { ...p, [b]: [...p[b], red] }));
  };

  const napishi = () => {
    spriPishe();
    broiNovi.current += 1;
    const red = izrechenie[biznes].trim().length >= 6 ? izrechenie[biznes] : PRIMER_IZRECHENIE[biznes];
    const p = otIzrechenie(red, biznes, broiNovi.current);
    const vsichki = p.kuka.length + p.tekst.length;
    setNov(p);
    setPopravyane(null);
    if (malkoDvizhenie) {
      setMislene(false);
      setPokazani(vsichki);
      return;
    }
    setMislene(true);
    setPokazani(0);
    pisheChaka.current = window.setTimeout(() => {
      pisheChaka.current = null;
      setMislene(false);
      pisheTaimer.current = window.setInterval(() => {
        setPokazani((n) => {
          const sled = n + 6;
          if (sled >= vsichki) {
            spriPishe();
            return vsichki;
          }
          return sled;
        });
      }, 30);
    }, 800);
  };

  const odobriNov = () => {
    if (!nov) return;
    spriPishe();
    setMislene(false);
    setPokazani(nov.kuka.length + nov.tekst.length);
    setDobaveni((d) => (d.some((x) => x.id === nov.id) ? d : [...d, nov]));
    setOdobreni((o) => (o.includes(nov.id) ? o : [...o, nov.id]));
  };

  const izprati = (id: string) => setIzprateni((x) => (x.includes(id) ? x : [...x, id]));

  const otnachalo = () => {
    spriPishe();
    if (hodTaimer.current !== null) window.clearInterval(hodTaimer.current);
    hodTaimer.current = null;
    hodZa.current = null;
    setBiznes("remonti");
    setStapka("papka");
    setVidyani(["papka"]);
    setHod(nikoi(-1));
    setPolitika(NACHALNA_POLITIKA);
    setOdobreni([]);
    setKratki([]);
    setPopravyane(null);
    setPomniNovo(nikoi<string[]>([]));
    setIzrechenie(PRIMER_IZRECHENIE);
    setNov(null);
    setPokazani(0);
    setMislene(false);
    setDobaveni([]);
    setIzprateni([]);
    setReklamaOk(nikoi(false));
    setPomalko(nikoi(false));
    setOfertaM2(5);
    setOferta("nyama");
  };

  return {
    malkoDvizhenie,
    biznes,
    smeniBiznes,
    stapka,
    vidyani,
    otvori,
    hod: hod[biznes],
    pusni,
    pokajiKraya,
    politika,
    smeniPravilo,
    chakaTeb,
    odobreni,
    odobri,
    kratki,
    popravyane,
    setPopravyane,
    napraviKratko,
    pomniNovo: pomniNovo[biznes],
    izrechenie: izrechenie[biznes],
    setIzrechenie: (t: string) => setIzrechenie((x) => ({ ...x, [biznes]: t })),
    nov: nov && nov.biznes === biznes ? nov : null,
    pokazani,
    mislene,
    napishi,
    odobriNov,
    dobaveni,
    izprateni,
    izprati,
    reklamaOk: reklamaOk[biznes],
    odobriReklama: () => setReklamaOk((x) => ({ ...x, [biznes]: true })),
    pomalko: pomalko[biznes],
    /** Изборът на Ерик за даден бизнес: от него се смятат и екраните, и отчетът. */
    izborZa: (b: Biznes): Izbor => ({ dobaveni, odobreni, izprateni, politika, reklamaOk: reklamaOk[b], pomalko: pomalko[b] }),
    namaliBudjet: () => setPomalko((x) => ({ ...x, [biznes]: true })),
    ofertaM2,
    setOfertaM2,
    oferta,
    setOferta,
    otnachalo,
  };
}

export type Mashina = ReturnType<typeof useMashina>;
