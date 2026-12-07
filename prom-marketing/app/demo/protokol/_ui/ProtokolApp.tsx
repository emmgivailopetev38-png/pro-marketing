"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { OBSHTA_FIRMA, nameriFirma, sobstvenoIme, type Firma, type VazelDanni } from "@/lib/protokol/firmi";
import {
  broiZadalzhitelni,
  dniDo,
  dnesSofia,
  formatChas,
  formatDatum,
  formatDatumChas,
  formatNomer,
  imeNaFail,
  izgradiIcs,
  izgradiIzgled,
  kanonichenTekst,
  kratakUA,
  lipsvashtiPoletaObekt,
  lipsvashtiProverki,
  mesecGodina,
  prazniProverki,
  razdeliUdebeleno,
  sledvashtNomer,
  sledvashtoObsluzhvane,
  translit,
  validnaData,
  vsichkoIzpravno,
  zadalzhitelna,
  type NachinPodpis,
  type ObektDanni,
  type ProtokolSadarzhanie,
  type ProtokolZapis,
  type StatusPodtochka,
  type StatusProverka,
  type ZapisProverka,
} from "@/lib/protokol/logika";
import { POZHAROGASITELNA, PROVERKI, VAZLI, VIDOVE, VID_INFO, type Podtochka, type VazelVid, type VidObsluzhvane } from "@/lib/protokol/sadarzhanie";
import { A4Pregled } from "./A4Pregled";
import { chetiJson, iztrii, kluch, kompresiraiSnimka, pishiJson, prati, sha256, svali, vzemiPdf, zapaziArhiv } from "./klient";
import { OtTelefona } from "./OtTelefona";
import { PodpisPole, type PodpisPoleApi } from "./PodpisPole";
import { FirmenZnak, FirmenoLogo } from "./Znak";
import st from "./protokol.module.css";

/* ───────────────────────── състоянието ───────────────────────── */

type Stapka = 1 | 2 | 3 | 4;

type OtTelefonaPodpis = { png: string; vreme: string; hash: string; ime: string };

/** Незавършеният протокол — пази се на телефона, за да не се губи при презареждане. */
type Chernova = {
  v: 1;
  stapka: Stapka;
  vid: VidObsluzhvane;
  datum: string;
  izborObekt: string | null;
  obekt: ObektDanni;
  redaktirai: boolean;
  proverki: Record<string, ZapisProverka>;
  pozharogasitelna: ZapisProverka;
  vazli: Record<VazelVid, VazelDanni>;
  sistemataRaboti: "normalno" | "neizpravnosti";
  zabelezhki: string;
  sledvashto: string;
  sledvashtoRachno: boolean;
  snimka: string | null;
  podpisalVazlozhitel: string;
  saglasie: boolean;
  otTelefona: OtTelefonaPodpis | null;
};

type PdfSastoyanie = { status: "zarezhda" } | { status: "gotov"; blob: Blob } | { status: "greshka"; poruka: string };

const PRAZEN_OBEKT: ObektDanni = {
  id: "nov",
  ime: "",
  vazlozhitel: "",
  eik: "",
  adres: "",
  litseZaKontakt: "",
  telefon: "",
  email: "",
  dogovor: "",
  tsentrala: "",
  imaPozharogasitelna: false,
  tsentralaPozharogasitelna: "",
};

const prazniVazli = (): Record<VazelVid, VazelDanni> => ({
  PT: { broi: 0, marka: "", mesto: "" },
  POD: { broi: 0, marka: "", mesto: "" },
  SV: { broi: 0, marka: "", mesto: "" },
  RB: { broi: 0, marka: "", mesto: "" },
});

function novaChernova(dnes: string, vid: VidObsluzhvane = "3M"): Chernova {
  return {
    v: 1,
    stapka: 1,
    vid,
    datum: dnes,
    izborObekt: null,
    obekt: { ...PRAZEN_OBEKT },
    redaktirai: false,
    proverki: prazniProverki(),
    pozharogasitelna: { status: null, zabelezhka: "" },
    vazli: prazniVazli(),
    sistemataRaboti: "normalno",
    zabelezhki: "",
    sledvashto: sledvashtoObsluzhvane(dnes, vid),
    sledvashtoRachno: false,
    snimka: null,
    podpisalVazlozhitel: "",
    saglasie: false,
    otTelefona: null,
  };
}

function validnaChernova(c: unknown, dnes: string): c is Chernova {
  const x = c as Partial<Chernova> | null;
  return Boolean(
    x && x.v === 1 && x.datum === dnes && x.obekt && x.proverki && x.vazli && x.pozharogasitelna && VIDOVE.includes(x.vid as VidObsluzhvane)
  );
}

const STAPKI: { n: Stapka | 5; ime: string }[] = [
  { n: 1, ime: "Обект" },
  { n: 2, ime: "Проверки" },
  { n: 3, ime: "Възли" },
  { n: 4, ime: "Подписи" },
  { n: 5, ime: "Готово" },
];

const TSENTRALI = ["Teletek IRIS", "Teletek SIMPO", "UniPOS FS5200", "Bosch FPA-1200", "Bosch FPA-5000", "Notifier ID3000", "Siemens FC2020"];

const DNI = ["неделя", "понеделник", "вторник", "сряда", "четвъртък", "петък", "събота"];

function denOtSedmicata(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  return DNI[new Date(Date.UTC(y, m - 1, d)).getUTCDay()] ?? "";
}

const cx = (...k: (string | false | null | undefined)[]) => k.filter(Boolean).join(" ");

/* ───────────────────────── ред от проверките ───────────────────────── */

function RedUI({
  id,
  kod,
  tekst,
  podtochki,
  zapis,
  lipsva,
  onSmeni,
}: {
  id: string;
  kod: string;
  tekst: string;
  podtochki?: Podtochka[];
  zapis: ZapisProverka;
  lipsva: boolean;
  onSmeni: (z: ZapisProverka) => void;
}) {
  const status = zapis.status;
  const izberi = (n: StatusProverka) => {
    const nov = status === n ? null : n;
    onSmeni({
      ...zapis,
      status: nov,
      podtochki: podtochki && !zapis.podtochki ? Object.fromEntries(podtochki.map((p) => [p.id, "ok" as StatusPodtochka])) : zapis.podtochki,
    });
  };
  const ime = tekst.replace(/\*\*/g, "");
  return (
    <div
      id={`red-${id}`}
      className={cx(st.red, status === "ok" && st.redOk, status === "npr" && st.redNpr, status === "zab" && st.redZab, lipsva && st.redLipsva)}
    >
      <div className={st.redTekst}>
        {kod ? <span className={st.redKod}>{kod}</span> : null}
        {razdeliUdebeleno(tekst).map((s, i) => (s.b ? <b key={i}>{s.t}</b> : <span key={i}>{s.t}</span>))}
      </div>
      <div className={st.redBtni} role="radiogroup" aria-label={`${kod} ${ime}`}>
        <button type="button" role="radio" aria-checked={status === "ok"} className={cx(st.stBtn, st.stOk)} onClick={() => izberi("ok")}>
          ✓ Проверено
        </button>
        <button type="button" role="radio" aria-checked={status === "npr"} className={cx(st.stBtn, st.stNpr)} onClick={() => izberi("npr")}>
          НПр
        </button>
        <button type="button" role="radio" aria-checked={status === "zab"} className={cx(st.stBtn, st.stZab)} onClick={() => izberi("zab")}>
          ⚠ Забележка
        </button>
      </div>
      {status === "zab" ? (
        <label className={st.pole}>
          <span>Какво има?</span>
          <textarea
            className={st.vhod}
            value={zapis.zabelezhka}
            placeholder="Напр. няма хартия в принтера"
            onChange={(e) => onSmeni({ ...zapis, zabelezhka: e.target.value })}
          />
        </label>
      ) : null}
      {podtochki && (status === "ok" || status === "zab") ? (
        <div className={st.podtochki}>
          {podtochki.map((p) => {
            const s = zapis.podtochki?.[p.id] ?? "ok";
            return (
              <div key={p.id} className={st.podtochka}>
                <span>{p.ime}</span>
                <button
                  type="button"
                  className={st.podtochkaBtn}
                  aria-pressed={s === "ok"}
                  onClick={() => onSmeni({ ...zapis, podtochki: { ...(zapis.podtochki ?? {}), [p.id]: s === "ok" ? "npr" : "ok" } })}
                >
                  {s === "ok" ? "✓ Проверено" : "НПр"}
                </button>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

function Karta({ children, etiket }: { children: ReactNode; etiket?: string }) {
  return (
    <section className={st.karta}>
      {etiket ? <span className={st.etiket}>{etiket}</span> : null}
      {children}
    </section>
  );
}

/* ───────────────────────── приложението ───────────────────────── */

type Adresat = { id: string; etiket: string };

export function ProtokolApp({ firmaSlug, adresati = [] }: { firmaSlug: string; adresati?: Adresat[] }) {
  const firma: Firma = nameriFirma(firmaSlug) ?? OBSHTA_FIRMA;
  const s = firma.slug;

  // Само в браузъра (зарежда се с ssr:false), затова паметта се чете направо.
  const [dnes] = useState(() => dnesSofia());
  const [tab, setTab] = useState<"nov" | "arhiv">("nov");
  const [tehnikId, setTehnikId] = useState<string | null>(() => {
    const t = chetiJson<string | null>(kluch(s, "tehnik"), null);
    if (t && firma.tehnitsi.some((x) => x.id === t)) return t;
    // В персонализираното демо първият техник (управителят) е избран — „Добре дошли, …“ от първия екран.
    return firma.personalizirana ? (firma.tehnitsi[0]?.id ?? null) : null;
  });
  const [podpisi, setPodpisi] = useState<Record<string, string>>(() => {
    const p: Record<string, string> = {};
    for (const t of firma.tehnitsi) {
      const v = chetiJson<string | null>(kluch(s, `podpis_${t.id}`), null);
      if (typeof v === "string" && v.startsWith("data:image/png;base64,")) p[t.id] = v;
    }
    return p;
  });
  const [posleden, setPosleden] = useState<number>(() => Number(chetiJson<number>(kluch(s, "brojach"), 0)) || 0);
  const [arhiv, setArhiv] = useState<ProtokolZapis[]>(() => {
    const a = chetiJson<ProtokolZapis[]>(kluch(s, "arhiv"), []);
    return Array.isArray(a) ? a.filter((z) => z && z.versia === 1 && z.sadarzhanie && z.odit) : [];
  });
  const [ch, setCh] = useState<Chernova>(() => {
    const c = chetiJson<unknown>(kluch(s, "chernova"), null);
    return validnaChernova(c, dnes) ? { ...novaChernova(dnes), ...c } : novaChernova(dnes);
  });

  const [gotov, setGotov] = useState<ProtokolZapis | null>(null);
  const [pdf, setPdf] = useState<PdfSastoyanie | null>(null);
  const [hash, setHash] = useState("");
  const [greshka, setGreshka] = useState<string | null>(null);
  const [saobshtenie, setSaobshtenie] = useState<string | null>(null);
  const [rabotya, setRabotya] = useState(false);
  const [modal, setModal] = useState(false);
  const [klientPrazno, setKlientPrazno] = useState(true);
  const [tehPrazno, setTehPrazno] = useState(true);
  const [podpisSega, setPodpisSega] = useState(false);
  const [smeniPodpis, setSmeniPodpis] = useState(false);
  const [pokaziLipsi, setPokaziLipsi] = useState(false);
  const [pokaziOstanalite, setPokaziOstanalite] = useState(false);
  const [snimkaRabotya, setSnimkaRabotya] = useState(false);
  const [arhivBelezhka, setArhivBelezhka] = useState<string | null>(null);
  const [otvoren, setOtvoren] = useState<number | null>(null);
  const [arhivPdf, setArhivPdf] = useState<Record<number, PdfSastoyanie>>({});

  const padKlient = useRef<PodpisPoleApi>(null);
  const padTehnik = useRef<PodpisPoleApi>(null);
  const lenta = useRef<HTMLDivElement>(null);
  const snimkaVhod = useRef<HTMLInputElement>(null);

  const tehnik = firma.tehnitsi.find((t) => t.id === tehnikId) ?? null;
  const nomer = sledvashtNomer(posleden);
  const pg = ch.obekt.imaPozharogasitelna ? ch.pozharogasitelna : null;
  const lipsiProverki = lipsvashtiProverki(ch.proverki, ch.vid, pg);
  const lipsiObekt = ch.izborObekt ? lipsvashtiPoletaObekt(ch.obekt) : ["обект"];
  const zad = PROVERKI.filter((r) => zadalzhitelna(r, ch.vid));
  const ostanalite = PROVERKI.filter((r) => !zadalzhitelna(r, ch.vid));
  const zadBroi = zad.length + (pg ? 1 : 0);
  const otmetnati = zadBroi - lipsiProverki.length;
  const redZabelezhki = PROVERKI.filter((r) => ch.proverki[r.id]?.status === "zab").map(
    (r) => `${r.kod}: ${ch.proverki[r.id].zabelezhka.trim() || "без описание"}`
  );
  if (pg?.status === "zab") redZabelezhki.push(`Пожарогасене: ${pg.zabelezhka.trim() || "без описание"}`);

  /* съдържанието, което се подписва, и неговият SHA-256 */
  const sadarzhanie: ProtokolSadarzhanie | null = useMemo(
    () =>
      tehnik
        ? {
            firma: s,
            nomer,
            datum: ch.datum,
            vid: ch.vid,
            obekt: ch.obekt,
            proverki: ch.proverki,
            pozharogasitelna: ch.pozharogasitelna,
            vazli: ch.vazli,
            sistemataRaboti: ch.sistemataRaboti,
            zabelezhki: ch.zabelezhki,
            sledvashto: ch.sledvashto,
            snimka: ch.snimka,
            tehnik: { id: tehnik.id, ime: tehnik.ime },
            podpisalVazlozhitel: ch.podpisalVazlozhitel,
          }
        : null,
    [s, nomer, ch, tehnik]
  );
  const kanon = useMemo(() => (sadarzhanie && ch.stapka === 4 ? kanonichenTekst(sadarzhanie) : ""), [sadarzhanie, ch.stapka]);

  useEffect(() => {
    if (!kanon) return;
    let ziv = true;
    void sha256(kanon).then((h) => {
      if (ziv) setHash(h);
    });
    return () => {
      ziv = false;
    };
  }, [kanon]);

  const otTelefonaValiden = Boolean(ch.otTelefona && hash && ch.otTelefona.hash === hash);
  const otTelefonaStar = Boolean(ch.otTelefona && hash && ch.otTelefona.hash !== hash);

  /* черновата се пази на телефона (без снимката, ако няма място) */
  useEffect(() => {
    const t = window.setTimeout(() => {
      if (!pishiJson(kluch(s, "chernova"), ch)) pishiJson(kluch(s, "chernova"), { ...ch, snimka: null });
    }, 300);
    return () => window.clearTimeout(t);
  }, [ch, s]);

  /* светъл фон и при „издърпване“ на страницата на телефона */
  useEffect(() => {
    const h = document.documentElement;
    const b = document.body;
    const staro = [h.style.background, b.style.background];
    h.style.background = "#f5f7fa";
    b.style.background = "#f5f7fa";
    return () => {
      h.style.background = staro[0];
      b.style.background = staro[1];
    };
  }, []);

  /* банерът за бисквитки стои над долната лента */
  const imaLenta = tab === "nov" && !gotov;
  useEffect(() => {
    const root = document.documentElement;
    const el = lenta.current;
    if (!imaLenta || !el) {
      root.style.removeProperty("--pm-sticky-cta-h");
      return;
    }
    const zadai = () => root.style.setProperty("--pm-sticky-cta-h", `${el.offsetHeight}px`);
    zadai();
    const ro = new ResizeObserver(zadai);
    ro.observe(el);
    return () => {
      ro.disconnect();
      root.style.removeProperty("--pm-sticky-cta-h");
    };
  }, [imaLenta]);

  /* ───────── действия ───────── */

  // На голям екран приложението е в рамка на телефон и се превърта самата рамка.
  const gore = () => {
    const ekran = document.getElementById("protokol-ekran");
    if (ekran && ekran.scrollHeight > ekran.clientHeight + 1) ekran.scrollTo({ top: 0, behavior: "auto" });
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const izberiTehnik = (id: string | null) => {
    setTehnikId(id);
    if (id) pishiJson(kluch(s, "tehnik"), id);
    else iztrii(kluch(s, "tehnik"));
    setSmeniPodpis(false);
  };

  const smeniVid = (v: VidObsluzhvane) =>
    setCh((c) => ({ ...c, vid: v, sledvashto: c.sledvashtoRachno ? c.sledvashto : sledvashtoObsluzhvane(c.datum, v) }));

  const smeniDatum = (d: string) => {
    if (!validnaData(d)) return;
    setCh((c) => ({ ...c, datum: d, sledvashto: c.sledvashtoRachno ? c.sledvashto : sledvashtoObsluzhvane(d, c.vid) }));
  };

  const izberiObekt = (id: string) => {
    if (id === "nov") {
      setCh((c) => ({
        ...c,
        izborObekt: "nov",
        obekt: { ...PRAZEN_OBEKT },
        vazli: prazniVazli(),
        redaktirai: true,
        pozharogasitelna: { status: null, zabelezhka: "" },
        podpisalVazlozhitel: "",
        otTelefona: null,
      }));
      return;
    }
    const o = firma.obekti.find((x) => x.id === id);
    if (!o) return;
    const { vazli, ...danni } = o;
    setCh((c) => ({
      ...c,
      izborObekt: id,
      obekt: { ...danni },
      vazli: JSON.parse(JSON.stringify(vazli)) as Record<VazelVid, VazelDanni>,
      redaktirai: false,
      pozharogasitelna: { status: null, zabelezhka: "" },
      podpisalVazlozhitel: o.litseZaKontakt,
      otTelefona: null,
    }));
  };

  const poleObekt =
    (pole: keyof ObektDanni) =>
    (e: ChangeEvent<HTMLInputElement>) => {
      const v = e.target.type === "checkbox" ? e.target.checked : e.target.value;
      setCh((c) => ({ ...c, obekt: { ...c.obekt, [pole]: v } }));
    };

  const smeniProverka = useCallback((id: string, z: ZapisProverka) => setCh((c) => ({ ...c, proverki: { ...c.proverki, [id]: z } })), []);

  const vsichkoOk = () => {
    const r = vsichkoIzpravno(ch.proverki, ch.vid, pg);
    setCh((c) => ({ ...c, proverki: r.proverki, pozharogasitelna: r.pozharogasitelna ?? c.pozharogasitelna }));
    setPokaziLipsi(false);
    setSaobshtenie(`Отметнати са всички ${zadBroi} задължителни проверки. Отбележете само изключенията, ако има.`);
  };

  const smeniVazel = (v: VazelVid, promeni: Partial<VazelDanni>) =>
    setCh((c) => ({ ...c, vazli: { ...c.vazli, [v]: { ...c.vazli[v], ...promeni } } }));

  const naSnimka = async (e: ChangeEvent<HTMLInputElement>) => {
    const fail = e.target.files?.[0];
    e.target.value = "";
    if (!fail) return;
    setSnimkaRabotya(true);
    try {
      const url = await kompresiraiSnimka(fail);
      setCh((c) => ({ ...c, snimka: url }));
    } catch (err) {
      setGreshka(err instanceof Error ? err.message : "Снимката не може да се обработи.");
    } finally {
      setSnimkaRabotya(false);
    }
  };

  const kamStapka = (n: Stapka) => {
    setCh((c) => ({
      ...c,
      stapka: n,
      podpisalVazlozhitel: n === 4 ? c.podpisalVazlozhitel || c.obekt.litseZaKontakt : c.podpisalVazlozhitel,
      // Подписът на екрана не оцелява извън стъпка 4 — съгласието се дава отново с новия подпис.
      saglasie: c.stapka === 4 && n !== 4 && !c.otTelefona ? false : c.saglasie,
    }));
    setKlientPrazno(true);
    setTehPrazno(true);
    setPokaziLipsi(false);
    setGreshka(null);
    setSaobshtenie(null);
    gore();
  };

  const zapaziPodpisTehnik = () => {
    if (!tehnik) return;
    const png = padTehnik.current?.kamPng();
    if (!png) return;
    setPodpisi((p) => ({ ...p, [tehnik.id]: png }));
    const zapazen = pishiJson(kluch(s, `podpis_${tehnik.id}`), png);
    setPodpisSega(true);
    setSmeniPodpis(false);
    setSaobshtenie(
      zapazen
        ? "Подписът е запазен на този телефон. От следващия протокол се слага сам."
        : "Подписът е запазен, докато страницата е отворена (паметта на браузъра е изключена)."
    );
  };

  const naPodpisOtTelefona = async (p: { png: string; ime: string; vreme: string }) => {
    if (!sadarzhanie) return;
    const h = await sha256(kanonichenTekst({ ...sadarzhanie, podpisalVazlozhitel: p.ime }));
    setCh((c) => ({ ...c, podpisalVazlozhitel: p.ime, saglasie: true, otTelefona: { png: p.png, vreme: p.vreme, hash: h, ime: p.ime } }));
    setModal(false);
    setSaobshtenie(`${p.ime} подписа от телефона си в ${formatChas(p.vreme)} ч. (симулация).`);
  };

  const zarediPdf = useCallback(async (z: ProtokolZapis) => {
    setPdf({ status: "zarezhda" });
    try {
      setPdf({ status: "gotov", blob: await vzemiPdf(z) });
    } catch (e) {
      setPdf({ status: "greshka", poruka: e instanceof Error ? e.message : "PDF-ът не се създаде." });
    }
  }, []);

  const sazdai = async () => {
    if (!sadarzhanie || !tehnik) return;
    setGreshka(null);
    setRabotya(true);
    try {
      const tehPodpis = podpisi[tehnik.id];
      if (!tehPodpis) throw new Error("Първо запазете подписа на техника.");
      const h = await sha256(kanonichenTekst(sadarzhanie));
      const sega = new Date();
      let png: string;
      let vreme: string;
      let nachin: NachinPodpis;
      if (ch.otTelefona) {
        if (ch.otTelefona.hash !== h) {
          setCh((c) => ({ ...c, otTelefona: null }));
          throw new Error("Протоколът е променен след подписа на клиента. Нужен е нов подпис.");
        }
        png = ch.otTelefona.png;
        vreme = ch.otTelefona.vreme;
        nachin = "telefon";
      } else {
        const p = padKlient.current?.kamPng();
        if (!p) throw new Error("Липсва подписът на клиента.");
        png = p;
        vreme = new Date(padKlient.current?.posledno() ?? sega.getTime()).toISOString();
        nachin = "ekran";
      }
      const zapis: ProtokolZapis = {
        versia: 1,
        sadarzhanie,
        podpisVazlozhitel: png,
        podpisIzpalnitel: tehPodpis,
        sazdadenNa: sega.toISOString(),
        odit: {
          hash: h,
          ustroistvo: kratakUA(navigator.userAgent),
          vazlozhitel: { vreme, nachin },
          izpalnitel: { vreme: sega.toISOString(), avtomatichen: !podpisSega },
        },
      };
      pishiJson(kluch(s, "brojach"), sadarzhanie.nomer);
      setPosleden(sadarzhanie.nomer);
      const novi = [zapis, ...arhiv];
      const r = zapaziArhiv(kluch(s, "arhiv"), novi);
      setArhiv(r.zapazeni);
      setArhivBelezhka(
        !r.ok ? "Паметта на браузъра е изключена или пълна: архивът ще изчезне, когато затворите страницата." : r.premahnati ? `За да има място, ${r.premahnati} от най-старите протоколи са махнати от паметта на демото.` : null
      );
      setGotov(zapis);
      setPodpisSega(false);
      setSmeniPodpis(false);
      setHash("");
      setCh(novaChernova(dnes, ch.vid));
      setSaobshtenie(null);
      gore();
      void zarediPdf(zapis);
    } catch (e) {
      setGreshka(e instanceof Error ? e.message : "Нещо се обърка. Опитайте пак.");
    } finally {
      setRabotya(false);
    }
  };

  const novProtokol = () => {
    setGotov(null);
    setPdf(null);
    setSaobshtenie(null);
    setGreshka(null);
    setTab("nov");
    gore();
  };

  const imeNaIcs = (z: ProtokolZapis) => `Napomnyane-${translit(z.sadarzhanie.obekt.ime).replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40)}.ics`;

  const napomnyane = (z: ProtokolZapis) => {
    const sd = z.sadarzhanie;
    const ics = izgradiIcs({
      uid: `${s}-${formatNomer(sd.nomer)}-${sd.sledvashto}@protokoli`,
      data: sd.sledvashto,
      zaglavie: `Абонаментно обслужване: ${sd.obekt.ime}`,
      mesto: sd.obekt.adres,
      opisanie: [
        `Пожароизвестителна система ${sd.obekt.tsentrala}`,
        `Предишен протокол № ${formatNomer(sd.nomer)} от ${formatDatum(sd.datum)} (${VID_INFO[sd.vid].kod})`,
        sd.obekt.litseZaKontakt || sd.obekt.telefon ? `Контакт: ${[sd.obekt.litseZaKontakt, sd.obekt.telefon].filter(Boolean).join(", ")}` : "",
      ]
        .filter(Boolean)
        .join("\n"),
    });
    svali(new Blob([ics], { type: "text/calendar;charset=utf-8" }), imeNaIcs(z));
    setSaobshtenie("Напомнянето е свалено. Отворете файла и то влиза в календара.");
  };

  const pratiNaKlienta = async (z: ProtokolZapis, blob: Blob) => {
    const sd = z.sadarzhanie;
    const r = await prati(blob, imeNaFail(sd.nomer, sd.obekt.ime), {
      zaglavie: `Протокол № ${formatNomer(sd.nomer)} · ${sd.obekt.ime}`,
      tekst: `Здравейте, изпращаме протокол № ${formatNomer(sd.nomer)} от ${formatDatum(sd.datum)} г. за абонаментното обслужване на пожароизвестителната система на обект ${sd.obekt.ime}.\n\n${sd.tehnik.ime}, ${firma.ime}`,
      email: sd.obekt.email,
    });
    setSaobshtenie(r === "spodeleno" ? "Протоколът е изпратен." : r === "rezerva" ? "PDF-ът е свален и е отворен имейл до клиента." : null);
  };

  const otvoriArhiv = (z: ProtokolZapis) => {
    const n = z.sadarzhanie.nomer;
    setOtvoren((o) => (o === n ? null : n));
    if (arhivPdf[n]?.status === "gotov" || arhivPdf[n]?.status === "zarezhda") return;
    setArhivPdf((a) => ({ ...a, [n]: { status: "zarezhda" } }));
    vzemiPdf(z)
      .then((blob) => setArhivPdf((a) => ({ ...a, [n]: { status: "gotov", blob } })))
      .catch((e: unknown) => setArhivPdf((a) => ({ ...a, [n]: { status: "greshka", poruka: e instanceof Error ? e.message : "PDF-ът не се създаде." } })));
  };

  const iztriiVsichko = () => {
    if (!window.confirm("Да изтрия ли протоколите, подписите и номерацията от този телефон? Това не може да се върне.")) return;
    for (const ime of ["arhiv", "brojach", "chernova", "tehnik", ...firma.tehnitsi.map((t) => `podpis_${t.id}`)]) iztrii(kluch(s, ime));
    setArhiv([]);
    setPosleden(0);
    setPodpisi({});
    setTehnikId(firma.personalizirana ? (firma.tehnitsi[0]?.id ?? null) : null);
    setCh(novaChernova(dnes));
    setGotov(null);
    setPdf(null);
    setArhivPdf({});
    setOtvoren(null);
    setArhivBelezhka(null);
    setTab("nov");
    setSaobshtenie("Демото е изчистено от този телефон.");
  };

  /* ───────── бутонът „Напред“ ───────── */

  const tehPodpis = tehnik ? podpisi[tehnik.id] : undefined;
  const podskazka: string | null = (() => {
    if (ch.stapka === 1) {
      if (!tehnik) return "Изберете кой попълва протокола.";
      if (!ch.izborObekt) return "Изберете обект.";
      if (lipsiObekt.length) return `Попълнете: ${lipsiObekt.join(", ")}.`;
    }
    if (ch.stapka === 2 && lipsiProverki.length) return `Остават ${lipsiProverki.length} задължителни проверки.`;
    if (ch.stapka === 3 && ch.sistemataRaboti === "neizpravnosti" && !redZabelezhki.length && !ch.zabelezhki.trim())
      return "Опишете неизправността в забележките.";
    if (ch.stapka === 4) {
      if (!tehPodpis) return "Подпишете се като изпълнител и натиснете „Запази подписа“.";
      if (!ch.podpisalVazlozhitel.trim()) return "Попълнете името на клиента.";
      if (!otTelefonaValiden && klientPrazno) return "Клиентът да се подпише.";
      if (!otTelefonaValiden && !ch.saglasie) return "Клиентът да отметне съгласието за електронен подпис.";
    }
    return null;
  })();

  const napred = () => {
    if (podskazka) {
      setPokaziLipsi(true);
      if (ch.stapka === 2 && lipsiProverki[0]) {
        const id = lipsiProverki[0];
        if (!zad.some((r) => r.id === id) && id !== POZHAROGASITELNA.id) setPokaziOstanalite(true);
        window.setTimeout(() => document.getElementById(`red-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 30);
      }
      return;
    }
    if (ch.stapka === 4) void sazdai();
    else kamStapka((ch.stapka + 1) as Stapka);
  };

  const tekushta: Stapka | 5 = gotov ? 5 : ch.stapka;
  const etiketNapred = ch.stapka === 1 ? "Напред: проверки →" : ch.stapka === 2 ? "Напред: възли →" : ch.stapka === 3 ? "Напред: подписи →" : "✍️ Подпиши протокола";

  /* ───────── архивът: предстоящите обслужвания ───────── */

  const predstoyashti = useMemo(() => {
    const vidyani = new Set<string>();
    const out: ProtokolZapis[] = [];
    for (const z of arhiv) {
      const o = z.sadarzhanie.obekt;
      const kl = o.id && o.id !== "nov" ? o.id : `${o.ime}|${o.adres}`;
      if (vidyani.has(kl)) continue;
      vidyani.add(kl);
      out.push(z);
    }
    return out.sort((a, b) => a.sadarzhanie.sledvashto.localeCompare(b.sadarzhanie.sledvashto));
  }, [arhiv]);

  /* ───────────────────────── изгледът ───────────────────────── */

  return (
    <>
      <header className={st.shapka}>
        <div className={st.shapkaVatre}>
          <span className={st.znakKutiya}>
            <FirmenZnak firma={firma} razmer={26} />
          </span>
          <span className={st.shapkaIme}>
            <span className={st.shapkaFirma}>{firma.kratko}</span>
            <span className={st.shapkaRazdel}>
              <span className={st.shapkaTochka}> · </span>Протоколи
            </span>
          </span>
          <nav className={st.tabove} aria-label="Раздели">
            <button type="button" className={cx(st.tab, tab === "nov" && st.tabAktiven)} aria-current={tab === "nov" ? "page" : undefined} onClick={() => setTab("nov")}>
              Нов
            </button>
            <button
              type="button"
              className={cx(st.tab, tab === "arhiv" && st.tabAktiven)}
              aria-current={tab === "arhiv" ? "page" : undefined}
              onClick={() => {
                setTab("arhiv");
                setSaobshtenie(null);
                gore();
              }}
            >
              Архив{arhiv.length ? ` · ${arhiv.length}` : ""}
            </button>
          </nav>
        </div>
      </header>

      {tab === "nov" ? (
        <>
          <nav className={st.stapki} aria-label="Стъпки">
            {STAPKI.map((x) => {
              const mozhe = !gotov && x.n !== 5 && x.n < tekushta;
              return (
                <button
                  key={x.n}
                  type="button"
                  className={cx(st.stapka, x.n === tekushta && st.stapkaAktivna, x.n < tekushta && st.stapkaGotova)}
                  disabled={!mozhe}
                  aria-current={x.n === tekushta ? "step" : undefined}
                  onClick={() => mozhe && kamStapka(x.n as Stapka)}
                >
                  <span className={st.stapkaTochka}>{x.n < tekushta ? "✓" : x.n}</span>
                  {x.ime}
                </button>
              );
            })}
          </nav>

          <main className={st.glavno}>
            {saobshtenie ? (
              <div className={st.saobshtenie} role="status">
                {saobshtenie}
              </div>
            ) : null}
            {greshka ? (
              <div className={st.greshka} role="alert">
                {greshka}
              </div>
            ) : null}

            {/* ───────── 1. Обект ───────── */}
            {!gotov && ch.stapka === 1 ? (
              <>
                <Karta>
                  <FirmenoLogo firma={firma} razmer={40} />
                  {tehnik ? (
                    <div style={{ marginTop: 16 }}>
                      <h2 className={st.pozdrav}>Добре дошли, {sobstvenoIme(tehnik.ime)}</h2>
                      <p className={st.podzaglavie} style={{ marginTop: 4 }}>
                        {denOtSedmicata(dnes)}, {formatDatum(dnes)} · следващият протокол е № {formatNomer(nomer)}
                      </p>
                      <button type="button" className={st.vrazka} onClick={() => izberiTehnik(null)}>
                        Не сте {sobstvenoIme(tehnik.ime)}? Сменете
                      </button>
                    </div>
                  ) : (
                    <div style={{ marginTop: 16 }}>
                      <h2 className={st.zaglavie}>Кой е на обекта днес?</h2>
                      <div className={st.tehnitsi}>
                        {firma.tehnitsi.map((t) => (
                          <button key={t.id} type="button" className={st.izborKarta} aria-pressed={false} onClick={() => izberiTehnik(t.id)}>
                            <span className={st.izborKruzhe} />
                            <span className={st.izborTekst}>
                              <span className={st.izborIme}>{t.ime}</span>
                              <span className={st.izborDetail}>
                                {t.rolya}
                                {t.telefon ? ` · ${t.telefon}` : ""}
                              </span>
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </Karta>

                <Karta etiket="Вид обслужване">
                  <div className={st.segment} role="radiogroup" aria-label="Вид обслужване">
                    {VIDOVE.map((v) => (
                      <button key={v} type="button" role="radio" aria-checked={ch.vid === v} className={st.segBtn} onClick={() => smeniVid(v)}>
                        <b>{VID_INFO[v].kod}</b>
                        <span>{VID_INFO[v].ime}</span>
                        <span>{broiZadalzhitelni(v)} проверки</span>
                      </button>
                    ))}
                  </div>
                  <label className={st.pole}>
                    <span>Дата на обслужването</span>
                    <input type="date" className={st.vhod} value={ch.datum} max={dnes} onChange={(e) => smeniDatum(e.target.value)} />
                  </label>
                </Karta>

                <Karta etiket="Обект">
                  <div className={st.tehnitsi} role="radiogroup" aria-label="Обект">
                    {firma.obekti.map((o) => (
                      <button key={o.id} type="button" role="radio" aria-checked={ch.izborObekt === o.id} className={st.izborKarta} onClick={() => izberiObekt(o.id)}>
                        <span className={st.izborKruzhe} />
                        <span className={st.izborTekst}>
                          <span className={st.izborIme}>{o.ime}</span>
                          <span className={st.izborDetail}>{o.adres}</span>
                          <span className={st.izborDetail}>
                            Централа {o.tsentrala} · договор № {o.dogovor}
                          </span>
                          {o.imaPozharogasitelna ? <span className={st.znache}>+ пожарогасене</span> : null}
                        </span>
                      </button>
                    ))}
                    <button type="button" role="radio" aria-checked={ch.izborObekt === "nov"} className={st.izborKarta} onClick={() => izberiObekt("nov")}>
                      <span className={st.izborKruzhe} />
                      <span className={st.izborTekst}>
                        <span className={st.izborIme}>+ Нов обект</span>
                        <span className={st.izborDetail}>Попълвате данните веднъж. В истинската система обектът остава в архива.</span>
                      </span>
                    </button>
                  </div>

                  {ch.izborObekt && !ch.redaktirai ? (
                    <button type="button" className={st.vrazka} onClick={() => setCh((c) => ({ ...c, redaktirai: true }))}>
                      Промени данните на обекта
                    </button>
                  ) : null}

                  {ch.izborObekt && ch.redaktirai ? (
                    <div style={{ marginTop: 6 }}>
                      <div className={st.dvePoleta}>
                        <label className={st.pole}>
                          <span>Възложител *</span>
                          <input className={st.vhod} value={ch.obekt.vazlozhitel} onChange={poleObekt("vazlozhitel")} autoComplete="organization" />
                        </label>
                        <label className={st.pole}>
                          <span>ЕИК</span>
                          <input className={st.vhod} value={ch.obekt.eik} onChange={poleObekt("eik")} inputMode="numeric" />
                        </label>
                      </div>
                      <label className={st.pole}>
                        <span>Обект *</span>
                        <input className={st.vhod} value={ch.obekt.ime} onChange={poleObekt("ime")} placeholder="Напр. Хотел „Дунав“" />
                      </label>
                      <label className={st.pole}>
                        <span>Адрес *</span>
                        <input className={st.vhod} value={ch.obekt.adres} onChange={poleObekt("adres")} autoComplete="street-address" />
                      </label>
                      <div className={st.dvePoleta}>
                        <label className={st.pole}>
                          <span>Лице за контакт</span>
                          <input className={st.vhod} value={ch.obekt.litseZaKontakt} onChange={poleObekt("litseZaKontakt")} autoComplete="name" />
                        </label>
                        <label className={st.pole}>
                          <span>Телефон</span>
                          <input className={st.vhod} value={ch.obekt.telefon} onChange={poleObekt("telefon")} inputMode="tel" autoComplete="tel" />
                        </label>
                      </div>
                      <div className={st.dvePoleta}>
                        <label className={st.pole}>
                          <span>Имейл</span>
                          <input className={st.vhod} value={ch.obekt.email} onChange={poleObekt("email")} inputMode="email" autoComplete="email" />
                        </label>
                        <label className={st.pole}>
                          <span>Договор №</span>
                          <input className={st.vhod} value={ch.obekt.dogovor} onChange={poleObekt("dogovor")} />
                        </label>
                      </div>
                      <label className={st.pole}>
                        <span>Модел на централата *</span>
                        <input className={st.vhod} value={ch.obekt.tsentrala} onChange={poleObekt("tsentrala")} list="protokol-tsentrali" />
                      </label>
                      <datalist id="protokol-tsentrali">
                        {TSENTRALI.map((t) => (
                          <option key={t} value={t} />
                        ))}
                      </datalist>
                      <label className={st.otmetka}>
                        <input type="checkbox" checked={ch.obekt.imaPozharogasitelna} onChange={poleObekt("imaPozharogasitelna")} />
                        <span>Обектът има пожарогасителна система</span>
                      </label>
                      {ch.obekt.imaPozharogasitelna ? (
                        <label className={st.pole}>
                          <span>Централа на пожарогасенето *</span>
                          <input className={st.vhod} value={ch.obekt.tsentralaPozharogasitelna} onChange={poleObekt("tsentralaPozharogasitelna")} />
                        </label>
                      ) : null}
                    </div>
                  ) : null}
                </Karta>
              </>
            ) : null}

            {/* ───────── 2. Проверки ───────── */}
            {!gotov && ch.stapka === 2 ? (
              <>
                <Karta>
                  <div className={st.malko}>
                    {VID_INFO[ch.vid].kod} · {VID_INFO[ch.vid].ime} · {ch.obekt.ime}
                  </div>
                  <h2 className={st.zaglavie}>Проверки по EN 54-14</h2>
                  <p className={st.podzaglavie}>
                    Отметнати {otmetnati} от {zadBroi} задължителни
                  </p>
                  <div className={st.progres} aria-hidden="true">
                    <i style={{ width: `${zadBroi ? Math.round((otmetnati / zadBroi) * 100) : 0}%` }} />
                  </div>
                  <button type="button" className={cx(st.btn, st.vsichkoIzpravno)} style={{ marginTop: 14 }} onClick={vsichkoOk}>
                    ✅ Всичко е изправно
                  </button>
                  <p className={st.malko} style={{ margin: "8px 0 0" }}>
                    Отмята всички задължителни наведнъж. После отбележете само изключенията.
                  </p>
                </Karta>

                <Karta etiket={`Задължителни при ${VID_INFO[ch.vid].kod} (${zad.length})`}>
                  {zad.map((r) => (
                    <RedUI
                      key={r.id}
                      id={r.id}
                      kod={r.kod}
                      tekst={r.tekst}
                      podtochki={r.podtochki}
                      zapis={ch.proverki[r.id] ?? { status: null, zabelezhka: "" }}
                      lipsva={pokaziLipsi && !ch.proverki[r.id]?.status}
                      onSmeni={(z) => smeniProverka(r.id, z)}
                    />
                  ))}
                </Karta>

                {pg ? (
                  <Karta etiket="Пожарогасителна система">
                    <p className={st.malko} style={{ margin: 0 }}>
                      Контролен панел: <b>{ch.obekt.tsentralaPozharogasitelna}</b>
                    </p>
                    <RedUI
                      id={POZHAROGASITELNA.id}
                      kod=""
                      tekst={POZHAROGASITELNA.tekst}
                      zapis={ch.pozharogasitelna}
                      lipsva={pokaziLipsi && !ch.pozharogasitelna.status}
                      onSmeni={(z) => setCh((c) => ({ ...c, pozharogasitelna: z }))}
                    />
                  </Karta>
                ) : null}

                {ostanalite.length ? (
                  <Karta>
                    <button type="button" className={st.razgani} aria-expanded={pokaziOstanalite} onClick={() => setPokaziOstanalite((x) => !x)}>
                      {pokaziOstanalite ? "Скрий" : "Покажи"} проверките, които не се изискват при {VID_INFO[ch.vid].kod} ({ostanalite.length})
                    </button>
                    {pokaziOstanalite
                      ? ostanalite.map((r) => (
                          <RedUI
                            key={r.id}
                            id={r.id}
                            kod={r.kod}
                            tekst={r.tekst}
                            podtochki={r.podtochki}
                            zapis={ch.proverki[r.id] ?? { status: null, zabelezhka: "" }}
                            lipsva={false}
                            onSmeni={(z) => smeniProverka(r.id, z)}
                          />
                        ))
                      : null}
                  </Karta>
                ) : null}
              </>
            ) : null}

            {/* ───────── 3. Възли и резултат ───────── */}
            {!gotov && ch.stapka === 3 ? (
              <>
                <Karta>
                  <h2 className={st.zaglavie}>Възли и резултат</h2>
                  <p className={st.podzaglavie}>Тествани възли и детайли на системата. Бройките идват от обекта, сменят се с + и −.</p>
                  {VAZLI.map((v) => {
                    const d = ch.vazli[v.id];
                    return (
                      <div key={v.id} className={st.vazel}>
                        <div className={st.vazelGore}>
                          <div>
                            <div style={{ fontWeight: 800 }}>{v.kratko}</div>
                            <div className={st.malko}>{v.ime}</div>
                          </div>
                          <div className={st.broyach}>
                            <button type="button" aria-label={`По-малко: ${v.kratko}`} onClick={() => smeniVazel(v.id, { broi: Math.max(0, d.broi - 1) })}>
                              −
                            </button>
                            <input
                              inputMode="numeric"
                              aria-label={`Брой: ${v.kratko}`}
                              value={d.broi}
                              onChange={(e) => smeniVazel(v.id, { broi: Math.max(0, Math.min(99999, Number(e.target.value.replace(/\D/g, "")) || 0)) })}
                            />
                            <button type="button" aria-label={`Повече: ${v.kratko}`} onClick={() => smeniVazel(v.id, { broi: Math.min(99999, d.broi + 1) })}>
                              +
                            </button>
                          </div>
                        </div>
                        <div className={st.dvePoleta}>
                          <label className={st.pole}>
                            <span>Марка</span>
                            <input className={st.vhod} value={d.marka} onChange={(e) => smeniVazel(v.id, { marka: e.target.value })} />
                          </label>
                          <label className={st.pole}>
                            <span>Местоположение</span>
                            <input className={st.vhod} value={d.mesto} onChange={(e) => smeniVazel(v.id, { mesto: e.target.value })} />
                          </label>
                        </div>
                      </div>
                    );
                  })}
                </Karta>

                <Karta etiket="Системата работи">
                  <div className={st.segment2} role="radiogroup" aria-label="Системата работи">
                    <button
                      type="button"
                      role="radio"
                      aria-checked={ch.sistemataRaboti === "normalno"}
                      className={cx(st.segBtn, st.segNormalno)}
                      onClick={() => setCh((c) => ({ ...c, sistemataRaboti: "normalno" }))}
                    >
                      <b>✓</b>
                      НОРМАЛНО
                    </button>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={ch.sistemataRaboti === "neizpravnosti"}
                      className={cx(st.segBtn, st.segProblem)}
                      onClick={() => setCh((c) => ({ ...c, sistemataRaboti: "neizpravnosti" }))}
                    >
                      <b>⚠</b>
                      НЕИЗПРАВНОСТИ / ПОВРЕДИ
                    </button>
                  </div>
                  {redZabelezhki.length ? (
                    <div style={{ marginTop: 12 }}>
                      <div className={st.malko} style={{ fontWeight: 700 }}>
                        От проверките (влизат в протокола):
                      </div>
                      <ul style={{ margin: "4px 0 0", paddingLeft: 20, fontSize: 15 }}>
                        {redZabelezhki.map((z) => (
                          <li key={z}>{z}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                  <label className={st.pole}>
                    <span>Забележки</span>
                    <textarea
                      className={st.vhod}
                      value={ch.zabelezhki}
                      placeholder="Напр. сменена акумулаторна батерия 12V 7Ah"
                      onChange={(e) => setCh((c) => ({ ...c, zabelezhki: e.target.value }))}
                    />
                  </label>
                </Karta>

                <Karta etiket="Снимка на повреда (по желание)">
                  <input ref={snimkaVhod} type="file" accept="image/*" capture="environment" className={st.skrit} onChange={naSnimka} tabIndex={-1} aria-hidden="true" />
                  {ch.snimka ? (
                    <div className={st.snimkaPreview}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={ch.snimka} alt="Снимка на повредата" />
                      <div>
                        <div className={st.malko}>Влиза в PDF-а на отделна страница ({Math.round((ch.snimka.length * 0.75) / 1024)} KB).</div>
                        <button type="button" className={st.vrazka} onClick={() => setCh((c) => ({ ...c, snimka: null }))}>
                          Премахни снимката
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className={cx(st.btn, st.btnVtori, st.btnShirok)}
                      disabled={snimkaRabotya}
                      onClick={() => snimkaVhod.current?.click()}
                    >
                      {snimkaRabotya ? "Обработвам снимката…" : "📷 Снимай повредата"}
                    </button>
                  )}
                </Karta>

                <Karta etiket="Следващо обслужване">
                  <div style={{ fontSize: 21, fontWeight: 800 }}>
                    {mesecGodina(ch.sledvashto).mesec} {mesecGodina(ch.sledvashto).godina}
                  </div>
                  <p className={st.malko} style={{ margin: "2px 0 0" }}>
                    {ch.sledvashtoRachno
                      ? "Сменено на ръка."
                      : `Изчислено само: ${VID_INFO[ch.vid].kod} → +${VID_INFO[ch.vid].meseci} ${VID_INFO[ch.vid].meseci === 1 ? "месец" : "месеца"}.`}
                  </p>
                  <label className={st.pole}>
                    <span>Дата за напомнянето</span>
                    <input
                      type="date"
                      className={st.vhod}
                      value={ch.sledvashto}
                      min={ch.datum}
                      onChange={(e) => validnaData(e.target.value) && setCh((c) => ({ ...c, sledvashto: e.target.value, sledvashtoRachno: true }))}
                    />
                  </label>
                  {ch.sledvashtoRachno ? (
                    <button
                      type="button"
                      className={st.vrazka}
                      onClick={() => setCh((c) => ({ ...c, sledvashto: sledvashtoObsluzhvane(c.datum, c.vid), sledvashtoRachno: false }))}
                    >
                      Върни изчислената дата
                    </button>
                  ) : null}
                </Karta>
              </>
            ) : null}

            {/* ───────── 4. Подписи ───────── */}
            {!gotov && ch.stapka === 4 && tehnik ? (
              <>
                <Karta>
                  <h2 className={st.zaglavie}>Протокол № {formatNomer(nomer)}</h2>
                  <dl className={st.rezyume}>
                    <dt>Обект</dt>
                    <dd>{ch.obekt.ime}</dd>
                    <dt>Обслужване</dt>
                    <dd>
                      {VID_INFO[ch.vid].kod} · {VID_INFO[ch.vid].ime}
                    </dd>
                    <dt>Дата</dt>
                    <dd>{formatDatum(ch.datum)}</dd>
                    <dt>Системата</dt>
                    <dd>{ch.sistemataRaboti === "normalno" ? "работи нормално" : "неизправности / повреди"}</dd>
                    <dt>Следващо</dt>
                    <dd>
                      {mesecGodina(ch.sledvashto).mesec} {mesecGodina(ch.sledvashto).godina}
                    </dd>
                  </dl>
                  <p className={st.malko} style={{ margin: "10px 0 2px" }}>
                    SHA-256 на съдържанието, изчислен преди подписа:
                  </p>
                  <div className={st.hash}>{hash || "изчислявам…"}</div>
                </Karta>

                <Karta etiket="За Изпълнителя">
                  <div style={{ fontWeight: 800 }}>
                    {tehnik.ime}
                    <span className={st.malko} style={{ fontWeight: 600 }}>
                      {" "}
                      · {firma.ime}
                    </span>
                  </div>
                  {tehPodpis && !smeniPodpis ? (
                    <>
                      <div className={st.zapazenPodpis}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={tehPodpis} alt={`Запазеният подпис на ${tehnik.ime}`} />
                        <p>{podpisSega ? "Запазен. Слага се сам на този и на следващите протоколи." : "✓ Слага се автоматично. Запазен е на този телефон."}</p>
                      </div>
                      <button type="button" className={st.vrazka} onClick={() => setSmeniPodpis(true)}>
                        Смени подписа
                      </button>
                    </>
                  ) : (
                    <>
                      <p className={st.malko} style={{ margin: "6px 0 0" }}>
                        Подпишете се веднъж. Запазваме подписа на този телефон и после се слага сам на всеки протокол.
                      </p>
                      <PodpisPole ref={padTehnik} etiket={`Подпис на ${tehnik.ime}`} visochina={170} onPromqna={(x) => setTehPrazno(x.prazno)} />
                      <button type="button" className={cx(st.btn, st.btnShirok)} style={{ marginTop: 10 }} disabled={tehPrazno} onClick={zapaziPodpisTehnik}>
                        Запази подписа
                      </button>
                      {smeniPodpis ? (
                        <button type="button" className={st.vrazka} onClick={() => setSmeniPodpis(false)}>
                          Откажи, остави стария
                        </button>
                      ) : null}
                    </>
                  )}
                </Karta>

                <Karta etiket="За Възложителя">
                  <label className={st.pole} style={{ marginTop: 0 }}>
                    <span>Име на подписващия</span>
                    <input
                      className={st.vhod}
                      value={ch.podpisalVazlozhitel}
                      onChange={(e) => setCh((c) => ({ ...c, podpisalVazlozhitel: e.target.value, otTelefona: null }))}
                      autoComplete="off"
                    />
                  </label>

                  {otTelefonaValiden && ch.otTelefona ? (
                    <div className={st.zapazenPodpis}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={ch.otTelefona.png} alt={`Подписът на ${ch.otTelefona.ime}`} />
                      <p>
                        Подписа от телефона си в {formatChas(ch.otTelefona.vreme)} ч. (симулация)
                        <br />
                        <button type="button" className={st.vrazka} onClick={() => setCh((c) => ({ ...c, otTelefona: null }))}>
                          Подпис на екрана вместо това
                        </button>
                      </p>
                    </div>
                  ) : (
                    <>
                      {otTelefonaStar ? <div className={st.greshka}>Протоколът е променен след подписа от телефона. Нужен е нов подпис.</div> : null}
                      <PodpisPole ref={padKlient} etiket="Подпис на клиента" onPromqna={(x) => setKlientPrazno(x.prazno)} />
                      <label className={st.otmetka}>
                        <input type="checkbox" checked={ch.saglasie} onChange={(e) => setCh((c) => ({ ...c, saglasie: e.target.checked }))} />
                        <span>Съгласен съм протоколът да бъде подписан с електронен подпис.</span>
                      </label>
                      <button type="button" className={cx(st.btn, st.btnVtori, st.btnShirok)} style={{ marginTop: 14 }} onClick={() => setModal(true)}>
                        📲 Клиентът подписва от своя телефон
                      </button>
                    </>
                  )}
                </Karta>
              </>
            ) : null}

            {/* ───────── 5. Готово ───────── */}
            {gotov ? (
              <Gotovo
                zapis={gotov}
                firma={firma}
                adresati={adresati}
                pdf={pdf}
                onSvali={() => pdf?.status === "gotov" && svali(pdf.blob, imeNaFail(gotov.sadarzhanie.nomer, gotov.sadarzhanie.obekt.ime))}
                onPrati={() => pdf?.status === "gotov" && void pratiNaKlienta(gotov, pdf.blob)}
                onNapomnyane={() => napomnyane(gotov)}
                onNov={novProtokol}
                onOpitaiPak={() => void zarediPdf(gotov)}
                belezhka={arhivBelezhka}
              />
            ) : null}

            {imaLenta ? <div className={st.mestoZaLenta} /> : null}
          </main>

          {imaLenta ? (
            <div ref={lenta} className={st.dolnaLenta}>
              {pokaziLipsi && podskazka ? (
                <div className={st.dolnaPodskazka} role="alert">
                  {podskazka}
                </div>
              ) : null}
              <div className={st.dolnaVatre}>
                {ch.stapka > 1 ? (
                  <button type="button" className={cx(st.btn, st.btnVtori)} onClick={() => kamStapka((ch.stapka - 1) as Stapka)}>
                    ← Назад
                  </button>
                ) : null}
                <button type="button" className={cx(st.btn, ch.stapka === 4 && st.btnZelen)} onClick={napred} disabled={rabotya}>
                  {rabotya ? "Подписвам…" : etiketNapred}
                </button>
              </div>
            </div>
          ) : null}
        </>
      ) : (
        <main className={st.glavno}>
          {saobshtenie ? (
            <div className={st.saobshtenie} role="status">
              {saobshtenie}
            </div>
          ) : null}
          <Karta etiket="Предстоящи обслужвания">
            {predstoyashti.length ? (
              predstoyashti.map((z) => {
                const d = dniDo(z.sadarzhanie.sledvashto, dnes);
                return (
                  <div key={z.sadarzhanie.nomer} className={st.predstoyasht}>
                    <div>
                      <div style={{ fontWeight: 800 }}>{z.sadarzhanie.obekt.ime}</div>
                      <div className={st.malko}>
                        {formatDatum(z.sadarzhanie.sledvashto)} · последно {VID_INFO[z.sadarzhanie.vid].kod} на {formatDatum(z.sadarzhanie.datum)}
                      </div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span className={cx(st.dni, d < 0 && st.dniProsrocheno, d >= 0 && d <= 14 && st.dniSkoro)}>
                        {d < 0 ? `просрочено ${-d} дни` : d === 0 ? "днес" : `след ${d} ${d === 1 ? "ден" : "дни"}`}
                      </span>
                      <button type="button" className={cx(st.btn, st.btnVtori, st.btnMalak)} aria-label={`Напомняне за ${z.sadarzhanie.obekt.ime}`} onClick={() => napomnyane(z)}>
                        📅
                      </button>
                    </div>
                  </div>
                );
              })
            ) : (
              <p className={st.malko} style={{ margin: 0 }}>
                Още няма. След първия протокол тук се вижда кога е следващото обслужване на всеки обект.
              </p>
            )}
          </Karta>

          <Karta etiket={`Протоколи на този телефон (${arhiv.length})`}>
            {arhiv.length ? null : (
              <p className={st.malko} style={{ margin: 0 }}>
                Протоколите, които подпишете, остават тук.
              </p>
            )}
            {arhiv.map((z) => {
              const sd = z.sadarzhanie;
              const n = sd.nomer;
              const p = arhivPdf[n];
              const otv = otvoren === n;
              return (
                <div key={n}>
                  <button type="button" className={st.arhivRed} aria-expanded={otv} onClick={() => otvoriArhiv(z)}>
                    <span className={st.arhivGore}>
                      <span>№ {formatNomer(n)}</span>
                      <span>{formatDatum(sd.datum)}</span>
                    </span>
                    <span style={{ display: "block", fontWeight: 700, marginTop: 2 }}>{sd.obekt.ime}</span>
                    <span className={st.malko} style={{ display: "block" }}>
                      {VID_INFO[sd.vid].kod} · ✓ подписан · следващо: {mesecGodina(sd.sledvashto).mesec} {mesecGodina(sd.sledvashto).godina}
                    </span>
                  </button>
                  {otv ? (
                    <div className={st.arhivDeystvia}>
                      <button
                        type="button"
                        className={cx(st.btn, st.btnMalak)}
                        disabled={p?.status !== "gotov"}
                        onClick={() => p?.status === "gotov" && svali(p.blob, imeNaFail(n, sd.obekt.ime))}
                      >
                        {p?.status === "zarezhda" ? "PDF…" : "📄 PDF"}
                      </button>
                      <button
                        type="button"
                        className={cx(st.btn, st.btnVtori, st.btnMalak)}
                        disabled={p?.status !== "gotov"}
                        onClick={() => p?.status === "gotov" && void pratiNaKlienta(z, p.blob)}
                      >
                        📤 Прати
                      </button>
                      <button type="button" className={cx(st.btn, st.btnVtori, st.btnMalak)} onClick={() => napomnyane(z)}>
                        📅
                      </button>
                      {p?.status === "greshka" ? <div className={st.greshka} style={{ gridColumn: "1 / -1" }}>{p.poruka}</div> : null}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </Karta>

          {arhiv.length || Object.keys(podpisi).length ? (
            <button type="button" className={st.vrazka} style={{ display: "block", margin: "14px auto 0" }} onClick={iztriiVsichko}>
              Изтрий демо данните от този телефон
            </button>
          ) : null}
        </main>
      )}

      {modal && tehnik && sadarzhanie ? (
        <OtTelefona
          firma={firma}
          ime={ch.podpisalVazlozhitel}
          rezyume={{
            nomer: formatNomer(nomer),
            obekt: ch.obekt.ime,
            vid: `${VID_INFO[ch.vid].kod} · ${VID_INFO[ch.vid].ime}`,
            datum: formatDatum(ch.datum),
            raboti: ch.sistemataRaboti === "normalno" ? "работи нормално" : "неизправности / повреди",
            sledvashto: `${mesecGodina(ch.sledvashto).mesec} ${mesecGodina(ch.sledvashto).godina}`,
            tehnik: tehnik.ime,
          }}
          onPodpis={(p) => void naPodpisOtTelefona(p)}
          onZatvori={() => setModal(false)}
        />
      ) : null}
    </>
  );
}

/* ───────────────────────── 5. Готово ───────────────────────── */

/* ───────────────────────── 📧 имейл с един бутон ───────────────────────── */

function ImeilBlok({ zapis, adresati }: { zapis: ProtokolZapis; adresati: Adresat[] }) {
  const [izbran, setIzbran] = useState(adresati[0]?.id ?? "");
  const [drug, setDrug] = useState(false);
  const [prashtam, setPrashtam] = useState(false);
  const [prateni, setPrateni] = useState<Record<string, { vreme: string; kopie: boolean }>>({});
  const [greshka, setGreshka] = useState<string | null>(null);
  const zaklyuchen = useRef(false);
  const a = adresati.find((x) => x.id === izbran) ?? adresati[0];
  if (!a) return null;
  const prateno = prateni[a.id];

  const prati = async () => {
    // Едно натискане = едно писмо: заключено, докато отговорът дойде.
    if (zaklyuchen.current || prateno) return;
    zaklyuchen.current = true;
    setPrashtam(true);
    setGreshka(null);
    try {
      const r = await fetch("/api/demo/protokol/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ zapis, do: a.id }),
      });
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean; greshka?: string; vreme?: string; kopie?: boolean };
      if (!r.ok || !j.ok) throw new Error(j.greshka || "Писмото не тръгна. Опитайте пак.");
      setPrateni((p) => ({ ...p, [a.id]: { vreme: j.vreme ?? new Date().toISOString(), kopie: Boolean(j.kopie) } }));
    } catch (e) {
      setGreshka(e instanceof Error ? e.message : "Писмото не тръгна. Опитайте пак.");
    } finally {
      zaklyuchen.current = false;
      setPrashtam(false);
    }
  };

  return (
    <div className={st.imeilBlok}>
      <button
        type="button"
        className={cx(st.btn, st.btnShirok, st.btnImeil, prateno && st.btnImeilGotov)}
        disabled={prashtam || Boolean(prateno)}
        aria-busy={prashtam}
        onClick={() => void prati()}
      >
        {prashtam ? "Пращам…" : prateno ? "✓ Пратено" : `📧 Прати на ${a.etiket}`}
      </button>
      {prateno ? (
        <div className={st.imeilOk} role="status">
          ✓ Пратено на {a.etiket} в {formatChas(prateno.vreme)}
          {prateno.kopie ? " · копие до Ивайло" : ""}
        </div>
      ) : null}
      {greshka ? (
        <div className={st.greshka} role="alert">
          {greshka}
        </div>
      ) : null}
      <button type="button" className={st.vrazka} aria-expanded={drug} onClick={() => setDrug((d) => !d)}>
        {drug ? "скрий адресите" : "друг адрес"}
      </button>
      {drug ? (
        <div className={st.imeilAdresi} role="radiogroup" aria-label="Към кой адрес">
          {adresati.map((x) => (
            <button
              key={x.id}
              type="button"
              role="radio"
              aria-checked={x.id === a.id}
              className={st.izborKarta}
              onClick={() => {
                setIzbran(x.id);
                setGreshka(null);
              }}
            >
              <span className={st.izborKruzhe} />
              <span className={st.izborTekst}>
                <span className={st.izborIme}>{x.etiket}</span>
                {prateni[x.id] ? <span className={st.izborDetail}>✓ пратено в {formatChas(prateni[x.id].vreme)}</span> : null}
              </span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function Gotovo({
  zapis,
  firma,
  adresati,
  pdf,
  onSvali,
  onPrati,
  onNapomnyane,
  onNov,
  onOpitaiPak,
  belezhka,
}: {
  zapis: ProtokolZapis;
  firma: Firma;
  adresati: Adresat[];
  pdf: PdfSastoyanie | null;
  onSvali: () => void;
  onPrati: () => void;
  onNapomnyane: () => void;
  onNov: () => void;
  onOpitaiPak: () => void;
  belezhka: string | null;
}) {
  const iz = useMemo(() => izgradiIzgled(zapis, firma), [zapis, firma]);
  const sd = zapis.sadarzhanie;
  const gotovPdf = pdf?.status === "gotov";
  return (
    <>
      <section className={cx(st.karta, st.uspeh)}>
        <div className={st.uspehZnak} aria-hidden="true">
          ✓
        </div>
        <h2 className={st.zaglavie}>Протокол № {iz.nomer} е подписан</h2>
        <p className={st.podzaglavie}>
          {formatDatumChas(zapis.sazdadenNa)} · {sd.obekt.ime}
        </p>
        <div className={st.deystvia}>
          {adresati.length ? <ImeilBlok zapis={zapis} adresati={adresati} /> : null}
          <button type="button" className={cx(st.btn, st.btnShirok, adresati.length > 0 && st.btnVtori)} disabled={!gotovPdf} onClick={onSvali}>
            {pdf?.status === "zarezhda" ? "Създавам PDF…" : "📄 Свали PDF"}
          </button>
          <button type="button" className={cx(st.btn, st.btnShirok, adresati.length > 0 && st.btnVtori)} disabled={!gotovPdf} onClick={onPrati}>
            {adresati.length ? "📤 Сподели PDF (Viber и др.)" : "📤 Прати на клиента"}
          </button>
          <button type="button" className={cx(st.btn, st.btnVtori, st.btnShirok)} onClick={onNapomnyane}>
            📅 Напомняне за следващото ({iz.sledvashto.datum})
          </button>
          <button type="button" className={cx(st.btn, st.btnVtori, st.btnShirok)} onClick={onNov}>
            ＋ Нов протокол
          </button>
        </div>
        {pdf?.status === "greshka" ? (
          <div className={st.greshka}>
            {pdf.poruka}{" "}
            <button type="button" className={st.vrazka} onClick={onOpitaiPak}>
              Опитай пак
            </button>
          </div>
        ) : null}
        {belezhka ? <div className={st.saobshtenie}>{belezhka}</div> : null}
        {!adresati.length ? (
          <p className={st.malko} style={{ margin: "12px 0 0" }}>
            В истинската система PDF-ът отива сам при клиента по имейл.
          </p>
        ) : null}
      </section>

      <Karta etiket="Преглед · първа страница">
        <A4Pregled iz={iz} />
        <p className={st.malko} style={{ margin: "10px 0 0" }}>
          Втората страница е инструкцията по EN 54-14{firma.personalizirana ? " от вашия образец" : ""}
          {sd.snimka ? ", третата е снимката" : ""}. Най-отдолу е одитната следа на подписите.
        </p>
      </Karta>

      <Karta etiket="Одитна следа на подписите">
        <div style={{ fontSize: 14, lineHeight: 1.5 }}>
          {iz.odit.redove.map((r) => (
            <div key={r}>{r}</div>
          ))}
          <div className={st.hash}>{iz.odit.hash}</div>
          <div style={{ marginTop: 6 }}>{iz.odit.pravno}</div>
        </div>
      </Karta>
    </>
  );
}
