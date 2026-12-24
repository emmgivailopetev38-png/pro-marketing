"use client";
import { useId, useRef, useState } from "react";
import { izpratiAction } from "@/app/ekip/dogovori/actions";
import { LINK_VALIDEN_DNI } from "@/lib/dogovori/stoinosti";
import type { ProverkaVhod } from "@/app/ekip/dogovori/actions";
import { PredaiNaIvailo } from "./PredaiNaIvailo";
import { DE_BUTON, DE_GRESHKA, DE_POLE, DE_SIVO, NYAMA_VRAZKA } from "./vid";

type Kanal = NonNullable<ProverkaVhod["kanal_link"]>;
const KANALI: Kanal[] = ["Viber", "WhatsApp", "имейл", "телефон", "лично"];

/**
 * „Готов за подпис“: замразява текста и отваря линка. Нищо не тръгва към клиента само.
 * Преди това търговецът отбелязва кого е видял в регистъра и откъде има имейла, на който ще дойде кодът.
 */
export function Izprashtane(p: {
  id: string;
  /** updated_at на черновата, показана долу: друга версия не тръгва */
  versia: string;
  prechka: string | null;
  predstavlyavasht: string | null;
  imeil: string;
  sverka: "savpada" | "razlichen" | "nyama";
  dnes: string;
  eSobstvenik: boolean;
  /** кога търговецът я е предал на Ивайло */
  predaden_na: string | null;
}) {
  const { id, versia, prechka, predstavlyavasht, imeil, sverka, dnes, eSobstvenik, predaden_na } = p;
  const [reg, setReg] = useState(false);
  const [regData, setRegData] = useState(dnes);
  const [nachin, setNachin] = useState("");
  const [adr, setAdr] = useState(false);
  const [adrData, setAdrData] = useState(dnes);
  const [adrKanal, setAdrKanal] = useState("");
  const [kanal, setKanal] = useState("");
  const iskaReg = predstavlyavasht !== null;
  const iskaAdr = sverka !== "savpada";
  const zaedno = iskaReg && nachin === "zaedno";
  const uid = useId();
  const [dni, setDni] = useState(LINK_VALIDEN_DNI);
  const [prochetoh, setProchetoh] = useState(false);
  const [zaet, setZaet] = useState(false);
  const [greshka, setGreshka] = useState<string | null>(null);
  const [natisnat, setNatisnat] = useState(false);
  const forma = useRef<HTMLFormElement>(null);
  // бутонът не мълчи: натиснат рано, казва какво остава и отваря първото поле
  const ostava = [
    !prochetoh && { pole: "p", kakvo: "прочети договора и го отбележи" },
    iskaReg && !reg && { pole: "r", kakvo: "отбележи проверката в регистъра" },
    iskaReg && !regData && { pole: "rd", kakvo: "дата на проверката" },
    iskaReg && !nachin && { pole: "rn", kakvo: "начин на представляване" },
    iskaAdr && !adr && { pole: "a", kakvo: "потвърди имейла на клиента" },
    iskaAdr && !adrData && { pole: "ad", kakvo: "кога ти е даден имейлът" },
    iskaAdr && !adrKanal && { pole: "ak", kakvo: "по какво ти е даден имейлът" },
  ].filter((x) => x !== false);

  async function prati() {
    if (zaet) return;
    setNatisnat(true);
    if (zaedno && !eSobstvenik) return; // при търговеца на мястото на бутона стои „Предай на Ивайло“
    if (ostava.length) {
      forma.current?.querySelector<HTMLElement>(`[data-pole="${ostava[0].pole}"]`)?.focus();
      return;
    }
    setZaet(true);
    setGreshka(null);
    try {
      const r = await izpratiAction(id, dni, {
        registar: iskaReg ? { data: regData, nachin: zaedno ? "zaedno" : "podelno" } : null,
        adres: iskaAdr ? { data: adrData, kanal: adrKanal as Kanal } : null,
        kanal_link: (kanal || null) as Kanal | null,
      }, versia);
      if (r.ok) return; // страницата се обновява сама и показва линка
      setGreshka(r.greshka);
    } catch {
      setGreshka(NYAMA_VRAZKA);
    }
    setZaet(false);
  }

  if (prechka) return <p className="rounded-xl border border-amber-400/45 bg-amber-400/10 p-3 text-sm text-amber-200">{prechka}</p>;
  return (
    <form
      ref={forma}
      noValidate
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        void prati();
      }}
    >
      <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
        <input type="checkbox" data-pole="p" checked={prochetoh} onChange={(e) => setProchetoh(e.target.checked)} className="size-5 shrink-0" />
        Прочетох договора долу и данните са верни
      </label>
      {iskaReg && (
        <fieldset className="space-y-2 rounded-xl border border-white/15 p-3">
          <label className="flex cursor-pointer items-start gap-2 text-sm">
            <input type="checkbox" data-pole="r" checked={reg} onChange={(e) => setReg(e.target.checked)} className="mt-0.5 size-5 shrink-0" />
            <span>
              Проверих в Търговския регистър или в регистър БУЛСТАТ. Представлява се от <strong>{predstavlyavasht}</strong>
            </span>
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={`${uid}-rd`} className="text-sm font-semibold">
                Проверено на
              </label>
              <input id={`${uid}-rd`} data-pole="rd" type="date" value={regData} max={dnes} onChange={(e) => setRegData(e.target.value)} className={DE_POLE} />
            </div>
            <div>
              <label htmlFor={`${uid}-rn`} className="text-sm font-semibold">
                Начин на представляване
              </label>
              <select id={`${uid}-rn`} data-pole="rn" value={nachin} onChange={(e) => setNachin(e.target.value)} className={DE_POLE}>
                <option value="">Избери</option>
                <option value="podelno">поотделно или само той</option>
                <option value="zaedno">само заедно с друг</option>
              </select>
            </div>
          </div>
          {zaedno && eSobstvenik && <p className="text-sm text-amber-200">Договорът ще е само за подпис на хартия, от всички управители. След „Готов за подпис“ свали PDF-а, а после качи скана.</p>}
        </fieldset>
      )}
      {zaedno && !eSobstvenik ? (
        <PredaiNaIvailo id={id} prichina="zaedno" zashto="Управителите представляват само заедно. Договорът се подписва на хартия и го изпраща Ивайло." predaden_na={predaden_na} />
      ) : (
        <>
      {iskaAdr && (
        <fieldset className="space-y-2 rounded-xl border border-white/15 p-3">
          <label className="flex cursor-pointer items-start gap-2 text-sm">
            <input type="checkbox" data-pole="a" checked={adr} onChange={(e) => setAdr(e.target.checked)} className="mt-0.5 size-5 shrink-0" />
            <span className="[overflow-wrap:anywhere]">
              Адресът {imeil} ми е даден от клиента. {sverka === "razlichen" ? "В картона е друг." : "В картона няма имейл, с който да се сравни."}
            </span>
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={`${uid}-ad`} className="text-sm font-semibold">
                Кога
              </label>
              <input id={`${uid}-ad`} data-pole="ad" type="date" value={adrData} max={dnes} onChange={(e) => setAdrData(e.target.value)} className={DE_POLE} />
            </div>
            <div>
              <label htmlFor={`${uid}-ak`} className="text-sm font-semibold">
                По какво
              </label>
              <select id={`${uid}-ak`} data-pole="ak" value={adrKanal} onChange={(e) => setAdrKanal(e.target.value)} className={DE_POLE}>
                <option value="">Избери</option>
                {KANALI.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </div>
          </div>
        </fieldset>
      )}
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor={uid} className="text-sm font-semibold">
            Линкът важи
          </label>
          <select id={uid} value={dni} onChange={(e) => setDni(Number(e.target.value))} className={DE_POLE}>
            {[7, 14, 30].map((n) => (
              <option key={n} value={n}>
                {n} дни
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${uid}-kl`} className="text-sm font-semibold">
            Ще пратя линка по <span className={`font-normal ${DE_SIVO}`}>(по желание)</span>
          </label>
          <select id={`${uid}-kl`} value={kanal} onChange={(e) => setKanal(e.target.value)} className={DE_POLE}>
            <option value="">Избери</option>
            {KANALI.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </div>
        <button type="submit" disabled={zaet} className={DE_BUTON}>
          {zaet ? "Подготвя…" : "Готов за подпис"}
        </button>
      </div>
      <p role="status" className={natisnat && ostava.length ? "text-sm text-amber-200" : "sr-only"}>
        {natisnat && ostava.length > 0 && `Остава: ${ostava.map((x) => x.kakvo).join(", ")}.`}
      </p>
      <p className={`text-xs ${DE_SIVO}`}>След това текстът не се променя и получаваш линк. Клиентът не получава нищо, докато ти не му го пратиш.</p>
        </>
      )}
      <p role="alert" className={greshka ? DE_GRESHKA : "sr-only"}>
        {greshka}
      </p>
    </form>
  );
}
