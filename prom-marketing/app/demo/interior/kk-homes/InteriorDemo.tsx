"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import type { MarkaId, StaiaBtn } from "./danni";
import { AgentRun } from "./AgentRun";
import { Ekran3D } from "./Ekran3D";
import { EkranKlient } from "./EkranKlient";
import { EkranMarki } from "./EkranMarki";
import { EkranMashtab } from "./EkranMashtab";
import { EkranSmetka } from "./EkranSmetka";
import { EkranVaprosnik } from "./EkranVaprosnik";
import {
  AGENT_EKRAN,
  EKRANI,
  KLIENT_BRIF_URL,
  PLAY,
  STAPKI,
  UVOD,
  skroliDo,
  useNamalenoDvizhenie,
  type Demo,
  type Pogled,
  type Snimka,
  type Status3D,
  type Video,
} from "./obshti";
import { sglobiProekt } from "./proekt";
import { Sekcii } from "./Sekcii";
import { sametni } from "./smetka";
import {
  NACHALEN_VHOD,
  type Scena3DApi,
  type Scena3DProps,
  type Scena3DRezhim,
  type Vhod,
} from "./tipove";
import { Nachalo } from "./Nachalo";
import { Vodach } from "./Vodach";
import st from "./interior.module.css";

/* Демото за KK Homes: агентът за интериор с примерен апартамент.
   Отваря се и от входа за клиента (ot=klient) с готов начален Vhod.
   Едно състояние (vhod) → proekt → smetka. Всеки екран чете от тях, затова
   промяна на един екран се вижда навсякъде. */

export function InteriorDemo({
  nachalenVhod = NACHALEN_VHOD,
  otKlient = false,
}: {
  nachalenVhod?: Vhod;
  otKlient?: boolean;
}) {
  const namaleno = useNamalenoDvizhenie();

  const [vhod, setVhod] = useState<Vhod>(nachalenVhod);
  const proekt = useMemo(() => sglobiProekt(vhod), [vhod]);
  const smetka = useMemo(() => sametni(proekt), [proekt]);

  const [pogled, setPogled] = useState<Pogled>("3d");
  const [vidyani, setVidyani] = useState<Pogled[]>(["3d"]);
  const [stapka, setStapka] = useState(0);
  const [vidyaniStapki, setVidyaniStapki] = useState<number[]>([0]);

  const [status, setStatus] = useState<Status3D>("chaka");
  const [rezhim, setRezhim] = useState<Scena3DRezhim>("otgore");
  const [cel, setCel] = useState<Scena3DProps["cel"]>(null);
  const [razmeri, setRazmeri] = useState(false);
  const [video, setVideo] = useState<Video>("spryano");
  const [api, setApi] = useState<Scena3DApi | null>(null);
  const [snimki, setSnimki] = useState<Snimka[]>([]);
  const snimkaBroi = useRef(0);

  const [klientGotovo, setKlientGotovo] = useState(false);
  const [katalog, setKatalog] = useState(false);
  const [nulirane, setNulirane] = useState(0);
  const [lepkav, setLepkav] = useState(false);
  const meniu = useRef<HTMLUListElement>(null);

  /* ── действията ── */
  const promeni = useCallback(
    (p: Partial<Vhod>) => setVhod((v) => ({ ...v, ...p })),
    [],
  );
  const smeniMarka = useCallback((m: MarkaId, vkluchena: boolean) => {
    setVhod((v) => ({
      ...v,
      bezMarki: vkluchena
        ? v.bezMarki.filter((x) => x !== m)
        : v.bezMarki.includes(m)
          ? v.bezMarki
          : [...v.bezMarki, m],
    }));
  }, []);

  const zapochni3d = useCallback(
    () => setStatus((s) => (s === "chaka" ? "zarezhda" : s)),
    [],
  );
  const letiDo = useCallback(
    (s: StaiaBtn) => setCel((c) => ({ staia: s, n: (c?.n ?? 0) + 1 })),
    [],
  );

  const snimai = () => {
    const src = api?.snimka() ?? null;
    if (!src) return false;
    snimkaBroi.current += 1;
    const nova: Snimka = { id: snimkaBroi.current, src, variant: vhod.variant };
    setSnimki((x) => [...x, nova].slice(-6));
    return true;
  };

  const idi = (p: Pogled, skroli = true) => {
    setPogled(p);
    setVidyani((v) => (v.includes(p) ? v : [...v, p]));
    if (p !== "3d") setVideo((x) => (x === "varvi" ? "pauza" : x));
    if (skroli) skroliDo("sistema", !namaleno);
  };

  const otbelezhiStapka = (i: number) =>
    setVidyaniStapki((v) => (v.includes(i) ? v : [...v, i]));

  const kamStapka = (i: number) => {
    setStapka(i);
    otbelezhiStapka(i);
    idi(STAPKI[i].ekran);
  };

  // От менюто: водачът отива на първата стъпка за този екран.
  const otMeniu = (p: Pogled) => {
    if (STAPKI[stapka]?.ekran !== p) {
      const i = STAPKI.findIndex((x) => x.ekran === p);
      if (i >= 0) {
        setStapka(i);
        otbelezhiStapka(i);
      }
    }
    idi(p, false);
  };

  const vlez = (e?: MouseEvent) => {
    e?.preventDefault();
    setStapka(0);
    otbelezhiStapka(0);
    const tesen = typeof window !== "undefined" && window.innerWidth < 700;
    idi("3d", !tesen);
    if (tesen) skroliDo("platno", !namaleno, "center");
    zapochni3d();
  };

  const otnachalo = () => {
    setVhod(nachalenVhod);
    setPogled("3d");
    setVidyani(["3d"]);
    setStapka(0);
    setVidyaniStapki([0]);
    setStatus("chaka");
    setRezhim("otgore");
    setCel(null);
    setRazmeri(false);
    setVideo("spryano");
    setApi(null);
    setSnimki([]);
    setKlientGotovo(false);
    setKatalog(false);
    setNulirane((n) => n + 1);
    window.scrollTo({ top: 0, behavior: namaleno ? "auto" : "smooth" });
  };

  // Менюто: активният екран се центрира в лентата, без да мърда страницата.
  useEffect(() => {
    const ul = meniu.current;
    const btn = ul?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!ul || !btn) return;
    ul.scrollTo({
      left: btn.offsetLeft - (ul.clientWidth - btn.offsetWidth) / 2,
      behavior: namaleno ? "auto" : "smooth",
    });
  }, [pogled, namaleno]);

  // Лепкавият бутон долу: само когато нито началото, нито рамката, нито краят се виждат.
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const vidimi = new Set<string>();
    const io = new IntersectionObserver((zapisi) => {
      for (const z of zapisi) {
        if (z.isIntersecting) vidimi.add(z.target.id);
        else vidimi.delete(z.target.id);
      }
      setLepkav(vidimi.size === 0);
    });
    for (const id of ["nachalo", "sistema", "krai"]) {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, []);

  const d: Demo = {
    vhod,
    proekt,
    smetka,
    namaleno,
    promeni,
    smeniMarka,
    idi,
    status,
    setStatus,
    zapochni3d,
    rezhim,
    setRezhim,
    cel,
    letiDo,
    razmeri,
    setRazmeri,
    video,
    setVideo,
    api,
    setApi,
    snimki,
    snimai,
    klientGotovo,
    setKlientGotovo,
    katalog,
    setKatalog,
  };

  const ekranInfo = pogled === "agent" ? AGENT_EKRAN : EKRANI.find((x) => x.id === pogled);

  return (
    <div className={st.koren}>
      {/* Под страницата (при „ластика“ на iPhone) остава светло, без тъмния фон на /demo. */}
      <style>{"html,body{background:#f6f5f2;color-scheme:light}"}</style>

      <main>
        {otKlient ? (
          <p className={`${st.otKlient} ${st.nePechat}`}>
            <span>Построено от отговорите на клиента във входа</span>
            <a href={KLIENT_BRIF_URL}>← Към брифа</a>
          </p>
        ) : null}
        <Nachalo proekt={proekt} vlez={vlez} />

        {/* 3. Демото в рамка */}
        <section className={`${st.sekcia} ${st.demo}`} aria-labelledby="demo-z">
          <div className={st.obvivka}>
            <h2 id="demo-z" className={`${st.h2} ${st.nePechat}`}>
              Един проект от размерите до бюджета
            </h2>
            <p className={`${st.sekciaPod} ${st.nePechat}`}>
              Минавай стъпките една след друга или натискай където искаш.
              Апартаментът, марките и цените са примерни.
            </p>

            <div id="sistema" className={st.sistema}>
              <div className={`${st.sistemaGlava} ${st.nePechat}`}>
                <p className={st.sistemaIme}>
                  <span className={st.sistemaLogo} aria-hidden="true">
                    ИА
                  </span>
                  <span>
                    <b>Интериор агент</b> · Проект: 3-стаен, до ключ
                  </span>
                </p>
                <p className={st.znachki}>
                  <span className={st.znachka}>{PLAY} Симулация</span>
                  <span className={st.znachka}>
                    🤖 Дизайн от AI агента · примерна симулация
                  </span>
                </p>
              </div>

              <nav className={`${st.meniu} ${st.nePechat}`} aria-label="Екраните на агента">
                <ul ref={meniu}>
                  {EKRANI.map((x) => (
                    <li key={x.id}>
                      <button
                        type="button"
                        aria-current={x.id === pogled ? "page" : undefined}
                        onClick={() => otMeniu(x.id)}
                      >
                        <span className={st.meniuIme}>
                          {x.ime}
                          {vidyani.includes(x.id) ? (
                            <span className={st.meniuOtmetka}>
                              <span aria-hidden="true"> ✓</span>
                              <span className={st.skrito}>, видян</span>
                            </span>
                          ) : null}
                        </span>
                        <span className={st.meniuZa}>{x.zaKogo}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </nav>

              <div className={st.ekran} key={nulirane}>
                <h3 className={st.ekranZ}>
                  {ekranInfo?.ime}
                  <span>{ekranInfo?.zaKogo}</span>
                </h3>
                <p className={`${st.ekranUvod} ${st.nePechat}`}>{UVOD[pogled]}</p>

                {pogled === "3d" || status !== "chaka" ? (
                  <Ekran3D d={d} skrit={pogled !== "3d"} />
                ) : null}
                {pogled === "mashtab" ? <EkranMashtab d={d} /> : null}
                {pogled === "vaprosnik" ? <EkranVaprosnik d={d} /> : null}
                {pogled === "smetka" ? <EkranSmetka d={d} /> : null}
                {pogled === "zaKlienta" ? <EkranKlient d={d} /> : null}
                {pogled === "marki" ? <EkranMarki d={d} /> : null}
                {pogled === "agent" ? <AgentRun d={d} /> : null}

                <div className={st.nePechat}>
                  <Vodach
                    d={d}
                    stapka={stapka}
                    vidyani={vidyaniStapki}
                    kamStapka={kamStapka}
                    kamKraya={() => skroliDo("nakratko", !namaleno)}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        <Sekcii proekt={proekt} otnachalo={otnachalo} />
      </main>

      <footer className={`${st.dolu} ${st.nePechat}`}>
        <div className={st.obvivka}>
          ProMarketing · AI автоматизации за фирми · 🌐 petevai.com ·
          promarketing.pw
        </div>
      </footer>

      <div className={`${st.lepkavPrazno} ${st.nePechat}`} aria-hidden="true" />
      <div
        className={`${st.lepkav} ${st.nePechat}`}
        data-vidim={lepkav ? "1" : undefined}
        inert={!lepkav}
      >
        {status === "chaka" ? (
          <button type="button" className={`${st.btn} ${st.btnGlaven}`} onClick={() => vlez()}>
            {PLAY} Влез в апартамента
          </button>
        ) : (
          <button
            type="button"
            className={`${st.btn} ${st.btnGlaven}`}
            onClick={() => skroliDo("sistema", !namaleno)}
          >
            Обратно към демото · стъпка {stapka + 1} от {STAPKI.length}
          </button>
        )}
      </div>
    </div>
  );
}
