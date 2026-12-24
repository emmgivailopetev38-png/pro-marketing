"use client";
import { useEffect, useId, useRef, useState } from "react";
import { podpishiAction, poiskaiKodAction } from "@/app/dogovor/[token]/actions";
import type { GotovoSaglasie } from "@/lib/dogovori/tipove";
import { KACHESTVO_IZBOR, chistKodVhod, greshkiPodpis, iskaKachestvo } from "./podpis-rules";
import { DG_BUTON, DG_BUTON_2, DG_GRESHKA, DG_NOTA, DG_POLE, NYAMA_VRAZKA } from "./vid";

const PAK_SLED_S = 60;

/**
 * Подписът на клиента: име → отметки (никоя не е отметната) → код по имейл → бутонът.
 * `buton` идва от сървъра (BUTON_PODPIS): за потребителя надписът е по чл. 49, ал. 2 ЗЗП.
 * `predi` е „Важното накратко“, което стои непосредствено над бутона.
 */
export function PodpisForma({
  token,
  tekst_sha256,
  saglasia,
  organizacia,
  predlozhi,
  imeil,
  buton,
  danni,
  dnes,
  predi,
}: {
  token: string;
  tekst_sha256: string;
  saglasia: GotovoSaglasie[];
  organizacia: boolean;
  predlozhi: { ime: string; dlazhnost: string };
  imeil: string;
  buton: string;
  /** какво се записва и защо (чл. 13 GDPR); стои над бутона */
  danni: React.ReactNode;
  /** днес по София; пълномощно с бъдеща дата не съществува */
  dnes?: string;
  predi?: React.ReactNode;
}) {
  const id = useId();
  const forma = useRef<HTMLFormElement>(null);
  const kodPole = useRef<HTMLInputElement>(null);
  const [ime, setIme] = useState(predlozhi.ime);
  const [dlazhnost, setDlazhnost] = useState(predlozhi.dlazhnost);
  const [otm, setOtm] = useState<Record<string, boolean>>({});
  const [kach, setKach] = useState<{ vid: string; data: string }>({ vid: "", data: "" });
  const [smeneno, setSmeneno] = useState(false);
  const [kod, setKod] = useState("");
  const [imaKod, setImaKod] = useState(false);
  const [prateno, setPrateno] = useState<{ imeil: string; minuti: number } | null>(null);
  const [pakSled, setPakSled] = useState(0);
  const [greshki, setGreshki] = useState<Record<string, string>>({});
  const [greshka, setGreshka] = useState<string | null>(null);
  const [zaet, setZaet] = useState<null | "kod" | "podpis" | "gotovo">(null);

  const broi = pakSled > 0;
  useEffect(() => {
    if (!broi) return;
    const t = setInterval(() => setPakSled((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [broi]);
  // Полето за кода току-що се е появило: курсорът отива в него.
  useEffect(() => {
    if (imaKod) kodPole.current?.focus();
  }, [imaKod, prateno]);

  const drugChovek = iskaKachestvo(ime, { organizacia, vpisan: predlozhi.ime });
  const kachestvo = drugChovek ? { vid: kach.vid, ...(kach.vid === "palnomoshtnik" ? { data: kach.data } : {}) } : null;
  /** Кодът важи само за съгласието, с което е поискан: след промяна трябва нов. */
  function promyana(k: string) {
    mahni(k);
    if (!prateno) return;
    setPrateno(null);
    setImaKod(false);
    setKod("");
    setSmeneno(true);
  }
  const mahni = (k: string) => setGreshki((g) => (g[k] ? Object.fromEntries(Object.entries(g).filter(([x]) => x !== k)) : g));

  function pokazhi(g: Record<string, string>, obshto: string) {
    setGreshki(g);
    setGreshka(obshto);
    const parvo = ["ime", "dlazhnost", "kachestvo", ...saglasia.map((s) => s.klyuch), "kod"].find((k) => g[k]);
    if (parvo) forma.current?.querySelector<HTMLElement>(`[data-pole="${parvo}"]`)?.focus();
  }
  function nared(): boolean {
    const g = greshkiPodpis({ ime, dlazhnost, saglasia: otm, kachestvo }, { organizacia, vpisan: predlozhi.ime, saglasia });
    if (!Object.keys(g).length) {
      setGreshki({});
      setGreshka(null);
      return true;
    }
    pokazhi(g, "Попълнете отбелязаните места.");
    return false;
  }

  const otmetnato = () => Object.fromEntries(saglasia.map((s) => [s.klyuch, otm[s.klyuch] === true]));

  async function iskamKod() {
    if (zaet || !nared()) return;
    setZaet("kod");
    try {
      const r = await poiskaiKodAction({ token, tekst_sha256, ime, dlazhnost: organizacia ? dlazhnost : "", saglasia: otmetnato(), kachestvo });
      if (r.ok) {
        setSmeneno(false);
        setPrateno({ imeil: r.imeil, minuti: r.minuti });
        setKod("");
        setImaKod(true);
        setPakSled(PAK_SLED_S);
      } else pokazhi(r.poleta ?? {}, r.greshka);
    } catch {
      setGreshka(NYAMA_VRAZKA);
    }
    setZaet(null);
  }

  async function podpis() {
    if (zaet || !nared()) return;
    if (kod.length !== 6) return pokazhi({ kod: "Впишете шестте цифри от имейла" }, "Впишете кода от имейла.");
    setZaet("podpis");
    try {
      const r = await podpishiAction({ token, tekst_sha256, ime, dlazhnost: organizacia ? dlazhnost : "", saglasia: otmetnato(), kod });
      if (r.ok) return setZaet("gotovo"); // страницата се обновява сама с „подписан“
      pokazhi(r.poleta ?? {}, r.greshka);
    } catch {
      setGreshka("Връзката прекъсна. Презаредете страницата: ако подписът е записан, ще го видите най-горе.");
    }
    setZaet(null);
  }

  const opis = (k: string) => (greshki[k] ? { "aria-invalid": true as const, "aria-describedby": `${id}-${k}-g` } : {});
  const greshkaPod = (k: string) =>
    greshki[k] ? (
      <p id={`${id}-${k}-g`} className={DG_GRESHKA}>
        {greshki[k]}
      </p>
    ) : null;

  return (
    // method="post": натисне ли се бутон, преди скриптът да е зареден, името не отива в адреса
    <form
      ref={forma}
      method="post"
      noValidate
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        void (imaKod ? podpis() : iskamKod());
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className={organizacia ? "" : "sm:col-span-2"}>
          <label htmlFor={`${id}-ime`} className="font-semibold">
            Вашето име
          </label>
          <input id={`${id}-ime`} data-pole="ime" value={ime} onChange={(e) => (setIme(e.target.value), promyana("ime"))} autoComplete="name" maxLength={120} required className={DG_POLE} {...opis("ime")} />
          {greshkaPod("ime")}
        </div>
        {organizacia && (
          <div>
            <label htmlFor={`${id}-dl`} className="font-semibold">
              Длъжност
            </label>
            <input id={`${id}-dl`} data-pole="dlazhnost" value={dlazhnost} onChange={(e) => (setDlazhnost(e.target.value), promyana("dlazhnost"))} autoComplete="organization-title" maxLength={120} required className={DG_POLE} {...opis("dlazhnost")} />
            {greshkaPod("dlazhnost")}
          </div>
        )}
      </div>

      {drugChovek && (
        <div className="space-y-3 rounded-xl border border-[#e2e8f0] p-4">
          <p>В договора като представляващ е вписан {predlozhi.ime}.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={`${id}-ka`} className="font-semibold">
                Подписвам като
              </label>
              <select id={`${id}-ka`} data-pole="kachestvo" value={kach.vid} onChange={(e) => (setKach((x) => ({ ...x, vid: e.target.value })), promyana("kachestvo"))} required className={DG_POLE} {...opis("kachestvo")}>
                <option value="">Изберете</option>
                {KACHESTVO_IZBOR.map((x) => (
                  <option key={x.v} value={x.v}>
                    {x.etiket}
                  </option>
                ))}
              </select>
            </div>
            {kach.vid === "palnomoshtnik" && (
              <div>
                <label htmlFor={`${id}-kd`} className="font-semibold">
                  Дата на пълномощното
                </label>
                <input id={`${id}-kd`} type="date" max={dnes} value={kach.data} onChange={(e) => (setKach((x) => ({ ...x, data: e.target.value })), promyana("kachestvo"))} required className={DG_POLE} />
              </div>
            )}
          </div>
          {greshkaPod("kachestvo")}
        </div>
      )}

      <fieldset className="space-y-3">
        <legend className="font-semibold">Вашите съгласия</legend>
        {saglasia.map((s) => (
          <div key={s.klyuch}>
            <label className="flex cursor-pointer gap-3 rounded-xl border border-[#e2e8f0] p-3.5 leading-6 has-[:checked]:border-[#0e7490] has-[:checked]:bg-[#ecfeff]">
              <input
                type="checkbox"
                data-pole={s.klyuch}
                checked={otm[s.klyuch] === true}
                onChange={(e) => (setOtm((o) => ({ ...o, [s.klyuch]: e.target.checked })), promyana(s.klyuch))}
                required={s.zadalzhitelno}
                className="mt-0.5 size-6 shrink-0 accent-[#0e7490]"
                {...opis(s.klyuch)}
              />
              <span className="min-w-0 [overflow-wrap:anywhere]">
                {!s.zadalzhitelno && <strong className="font-semibold">По желание: </strong>}
                {s.tekst}
              </span>
            </label>
            {greshkaPod(s.klyuch)}
          </div>
        ))}
      </fieldset>

      <div className="space-y-3 rounded-xl bg-[#f4f6f8] p-4">
        <p className="font-semibold">Код за подпис</p>
        <p className={DG_NOTA} role="status">
          {prateno ? `Изпратихме 6 цифри на ${prateno.imeil}. Кодът важи ${prateno.minuti} минути. Ако го няма, вижте и в папка „Спам“.` : `Ще изпратим 6 цифри на ${imeil}. С тях потвърждавате подписа си.`}
          {smeneno && " Променихте данните си, затова е нужен нов код."}
        </p>
        <p className={DG_NOTA}>Това не е Вашият имейл? Натиснете „Има грешка в данните“ и ще получите поправен договор.</p>
        {imaKod && (
          <div>
            <label htmlFor={`${id}-kod`} className="font-semibold">
              Кодът от имейла
            </label>
            <input
              ref={kodPole}
              id={`${id}-kod`}
              data-pole="kod"
              value={kod}
              onChange={(e) => (setKod(chistKodVhod(e.target.value)), mahni("kod"))}
              inputMode="numeric"
              autoComplete="one-time-code"
              className={`${DG_POLE} max-w-52 text-xl font-semibold tracking-[0.3em]`}
              {...opis("kod")}
            />
            {greshkaPod("kod")}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => void iskamKod()} disabled={zaet !== null || pakSled > 0} className={imaKod ? DG_BUTON_2 : DG_BUTON}>
            {zaet === "kod" ? "Изпращаме…" : pakSled > 0 ? `Нов код след ${pakSled} s` : prateno ? "Пратете ми нов код" : "Пратете ми код"}
          </button>
          {!imaKod && (
            <button type="button" onClick={() => setImaKod(true)} className="min-h-11 text-base font-semibold text-[#0e7490] underline">
              Вече имам код
            </button>
          )}
        </div>
      </div>

      {predi}

      <div className={DG_NOTA}>{danni}</div>

      <div className="space-y-3">
        <p role="alert" className={greshka ? "rounded-xl border border-[#b42318] bg-[#fef3f2] p-3.5 font-medium text-[#912018]" : "sr-only"}>
          {greshka}
        </p>
        <button type="submit" disabled={zaet !== null || !imaKod} className={DG_BUTON}>
          {zaet === "podpis" ? "Записваме подписа…" : zaet === "gotovo" ? "Подписано" : buton}
        </button>
        {!imaKod && <p className={DG_NOTA}>Бутонът се включва, след като поискате код.</p>}
        <details className={DG_NOTA}>
          <summary className="min-h-12 cursor-pointer py-3 font-semibold">Отпечатък на текста</summary>
          <p className="[overflow-wrap:anywhere]">SHA-256: {tekst_sha256}</p>
          <p>
            Така всеки може да провери, че текстът не е сменян.{" "}
            <a href={`/dogovor/${token}/tekst`} className="font-semibold text-[#0e7490] underline">
              Изтегли текста за проверка
            </a>
          </p>
        </details>
      </div>
    </form>
  );
}
