"use client";

import { useActionState, useState } from "react";
import { novLink } from "@/app/afiliat/actions";
import { facebookUrl, linkUrl, viberUrl, whatsappUrl } from "@/lib/afiliat/link";
import { Izprati, POLE, Pole, Rezultat } from "./poleta";
import { VavViber } from "./VavViber";

const MALAK = { padding: "13px 18px", fontSize: 14.5 } as const;

export function Kopirai({ text, nadpis = "📋 Копирай" }: { text: string; nadpis?: string }) {
  const [ok, setOk] = useState(false);
  async function kopirai() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const t = document.createElement("textarea");
      t.value = text;
      document.body.appendChild(t);
      t.select();
      document.execCommand("copy");
      t.remove();
    }
    setOk(true);
    setTimeout(() => setOk(false), 1800);
  }
  return (
    <button type="button" onClick={kopirai} className="v2-btn" style={MALAK}>
      {ok ? "✅ Копирано" : nadpis}
    </button>
  );
}

/** Копиране, Viber и Facebook за един линк. */
export function SpodeliLink({ kod }: { kod: string }) {
  const url = linkUrl(kod);
  return (
    <div className="flex flex-wrap gap-2">
      <Kopirai text={url} nadpis="📋 Копирай линка" />
      <a href={viberUrl(url)} className="v2-btn" style={MALAK}>
        💜 Сподели във Viber
      </a>
      <a href={facebookUrl(url)} target="_blank" rel="noopener noreferrer" className="v2-btn" style={MALAK}>
        Facebook
      </a>
    </div>
  );
}

export function SpodeliTekst({ tekst }: { tekst: string }) {
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      <Kopirai text={tekst} />
      <VavViber tekst={tekst} klas="v2-btn" stil={MALAK} nadpis="💜 Прати във Viber" />
      <a href={whatsappUrl(tekst)} target="_blank" rel="noopener noreferrer" className="v2-btn" style={MALAK}>
        💬 WhatsApp
      </a>
    </div>
  );
}

/** Сваля файла (видео или снимка от клиент) на телефона, за да се прати направо в чата. */
export function Iztegli({ src, ime, nadpis }: { src: string; ime: string; nadpis: string }) {
  return (
    <a href={src} download={ime} className="v2-btn" style={MALAK}>
      {nadpis}
    </a>
  );
}

const mailtoUrl = (tema: string, tekst: string) => `mailto:?subject=${encodeURIComponent(tema)}&body=${encodeURIComponent(tekst.replace(/\r?\n/g, "\r\n"))}`;

/** Готовият имейл: темата и писмото се копират отделно или се отварят направо в пощата. */
export function SpodeliImeil({ tema, tekst }: { tema: string; tekst: string }) {
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      <Kopirai text={tema} nadpis="📋 Копирай темата" />
      <Kopirai text={tekst} nadpis="📋 Копирай писмото" />
      <a href={mailtoUrl(tema, tekst)} className="v2-btn" style={MALAK}>
        ✉️ Отвори в пощата
      </a>
    </div>
  );
}

/** „Вземи моя линк към това“: има ли вече линк към страницата, го показва; иначе го прави. */
export function VzemiLink({ cel, kod }: { cel: string; kod: string | null }) {
  const [s, act] = useActionState(novLink, null);
  const gotov = kod ?? s?.poleta?.kod ?? null;
  if (gotov)
    return (
      <div className="flex flex-col gap-2">
        <p className="v2-mono break-all text-[13px] text-[var(--v2-cyan-2)]">{linkUrl(gotov)}</p>
        <SpodeliLink kod={gotov} />
      </div>
    );
  return (
    <form action={act} className="flex flex-col gap-2">
      <input type="hidden" name="cel" value={cel} />
      <button type="submit" className="v2-btn self-start" style={MALAK}>
        🔗 Вземи моя линк към това
      </button>
      <Rezultat s={s} />
    </form>
  );
}

export function NovLink({ celi }: { celi: { path: string; ime: string }[] }) {
  const [s, act] = useActionState(novLink, null);
  const [cel, setCel] = useState(celi[0]?.path ?? "/");
  return (
    <form action={act} className="flex max-w-[560px] flex-col gap-4">
      <Pole ime="cel" etiket="Към коя страница да води">
        <select value={cel} onChange={(e) => setCel(e.target.value)} className={POLE}>
          {celi.map((c) => (
            <option key={c.path} value={c.path}>
              {c.ime}
            </option>
          ))}
        </select>
      </Pole>
      <input type="hidden" name="cel" value={cel} />
      <Pole ime="etiket" etiket="Име за теб (по желание)" maxLength={60} placeholder="Група „Бизнес Русе“" pomosht="Направи отделен линк за всяка група и ще виждаш коя ти носи клиенти." />
      <Rezultat s={s} />
      <Izprati>Направи линк</Izprati>
    </form>
  );
}
