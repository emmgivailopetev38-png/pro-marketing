/* Защо чатът е отговорил така: пътят, кандидатите с точките, ядрото и законът. */

import type { ReactNode } from "react";
import { imeNaKluch, PAT_S_DUMI, tochkiSDumi, ZAKON_S_DUMI } from "@/lib/admin/chat-dumi";
import type { Obyasnenie } from "@/lib/chatbot/gotovi/umen";

/** Победителят и толкова след него; останалите са шум. */
const NAI_KANDIDATI = 6;
const NAI_BLIZKI = 3;

/** Законът гледа написан текст. Натиснатият бутон минава покрай него, освен след отказ. */
function zakonat({ zakon, rezultat }: Obyasnenie): string {
  if (zakon && (zakon === "tiho" || rezultat.pat !== "buton")) {
    return `Да: ${ZAKON_S_DUMI[zakon]}. Показва се отговорът на ядрото.`;
  }
  return rezultat.pat === "buton" ? "Не: натиснат е бутон и отговорът е неговият." : "Не.";
}

const spisak = (redove: { kluch: string; tochki: number }[]): string =>
  redove.map((r) => `${imeNaKluch(r.kluch)} (${tochkiSDumi(r.tochki)})`).join(", ");

export function ObyasnenieNaOtgovora({ o, nomerSledOtkaz }: { o: Obyasnenie; nomerSledOtkaz: boolean }) {
  const { rezultat, yadro, kandidati, blizki, stranici, chasti } = o;
  const [parvi, ...drugi] = kandidati.slice(0, NAI_KANDIDATI);
  const sashtoto = yadro.namerenie === rezultat.namerenie && yadro.tekst === rezultat.tekst;
  return (
    <dl className="space-y-2 text-sm">
      {nomerSledOtkaz && <Red ime="Внимание">Контакт след отказ: чатът повтаря отговора за отказа и не отваря формата.</Red>}
      <Red ime="Път">{rezultat.pat ? PAT_S_DUMI[rezultat.pat] : "няма"}</Red>
      <Red ime="Отговор">
        {imeNaKluch(rezultat.namerenie)} <Kluch>{rezultat.namerenie}</Kluch>
      </Red>
      <Red ime="Печели">
        {parvi ? (
          <>
            {parvi.etiket} <Kluch>{parvi.kluch}</Kluch>, {tochkiSDumi(parvi.tochki)} точки, {parvi.siguren ? "сигурно" : "несигурно"}
          </>
        ) : (
          "Нито едно намерение не съвпадна."
        )}
      </Red>
      {drugi.length > 0 && (
        <Red ime="Следващи">
          <ol className="space-y-0.5">
            {drugi.map((k) => (
              <li key={k.kluch}>
                {k.etiket} <Kluch>{k.kluch}</Kluch>, {tochkiSDumi(k.tochki)}
                {k.siguren ? "" : ", несигурно"}
              </li>
            ))}
          </ol>
        </Red>
      )}
      <Red ime="Ядрото казва">
        {sashtoto ? (
          "Същото."
        ) : (
          <>
            {imeNaKluch(yadro.namerenie)} <Kluch>{yadro.namerenie}</Kluch>
            <span className="mt-0.5 block whitespace-pre-line text-[var(--color-text-secondary)]">{yadro.tekst}</span>
          </>
        )}
      </Red>
      <Red ime="Законът спря ли слоевете">{zakonat(o)}</Red>
      {blizki.length > 0 && <Red ime="Близки думи">{spisak(blizki.slice(0, NAI_BLIZKI))}</Red>}
      {stranici.length > 0 && (
        <Red ime="Страници по темата">{stranici.map((s) => `${s.etiket} (${s.adres}, ${tochkiSDumi(s.tochki)})`).join(", ")}</Red>
      )}
      {chasti.length > 1 && <Red ime="Части на въпроса">{chasti.map((c) => `„${c}“`).join(", ")}</Red>}
    </dl>
  );
}

function Red({ ime, children }: { ime: string; children: ReactNode }) {
  return (
    <div className="grid gap-x-3 gap-y-0.5 sm:grid-cols-[11rem_1fr]">
      <dt className="text-xs leading-5 text-[var(--color-text-tertiary)]">{ime}</dt>
      <dd className="min-w-0 break-words text-[var(--color-text-primary)]">{children}</dd>
    </div>
  );
}

function Kluch({ children }: { children: string }) {
  return <code className="font-mono text-xs text-[var(--color-text-tertiary)]">{children}</code>;
}
