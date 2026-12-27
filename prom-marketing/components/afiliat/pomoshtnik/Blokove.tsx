"use client";
/* Един компонент на вид блок. Готовите текстове и линковете се копират и пращат оттук. */

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { novLink } from "@/app/afiliat/actions";
import { linkUrl, viberUrl, whatsappUrl } from "@/lib/afiliat/link";
import type { Blok } from "@/lib/afiliat/pomoshtnik";
import { kopiraiTekst } from "../kopirai";
import { VavViber } from "../VavViber";
import { nashAdres } from "./pamet";
import { bezDelene, zaEkrana } from "./tekst";

type Na<V extends Blok["vid"]> = Extract<Blok, { vid: V }>;

/** `vodesht`: копирането е главното в картата; темата на писмото е второстепенна. */
function Kopirai({ tekst, nadpis = "Копирай", vodesht = true }: { tekst: string; nadpis?: string; vodesht?: boolean }) {
  const [vid, setVid] = useState<"ok" | "ne" | null>(null);
  const taimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(taimer.current), []);
  const natisni = async () => {
    const stana = await kopiraiTekst(tekst);
    setVid(stana ? "ok" : "ne");
    clearTimeout(taimer.current);
    taimer.current = setTimeout(() => setVid(null), 2000);
  };
  return (
    <>
      <button type="button" className={vodesht ? "pmh-btn is-vodesht" : "pmh-btn"} onClick={natisni}>
        {vid === "ok" ? "Копирано" : vid === "ne" ? "Маркирай го и го копирай" : nadpis}
      </button>
      <span className="sr-only" aria-live="polite">
        {vid === "ok" ? "Копирано" : vid === "ne" ? "Не се копира. Маркирай текста и го копирай на ръка." : ""}
      </span>
    </>
  );
}

/** Менюто за споделяне на телефона. Няма ли го браузърът, няма и бутон. */
function Spodeli({ danni }: { danni: ShareData }) {
  if (typeof navigator.share !== "function") return null;
  return (
    <button type="button" className="pmh-btn" onClick={() => void navigator.share(danni).catch(() => {})}>
      Сподели
    </button>
  );
}

const Navan = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a className="pmh-btn" href={href} {...(href.startsWith("https:") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
    {children}
  </a>
);

const mailto = (tema: string, tekst: string) => `mailto:?subject=${encodeURIComponent(tema)}&body=${encodeURIComponent(tekst.replace(/\r?\n/g, "\r\n"))}`;

function Gotov({ b, vlyazal }: { b: Na<"gotov">; vlyazal: boolean }) {
  return (
    <section className="pmh-karta" aria-label={b.ime}>
      <p className="pmh-karta-ime">{b.ime}</p>
      {b.tema ? <p className="pmh-tema">Тема: {bezDelene(b.tema)}</p> : null}
      <p className="pmh-gotov">{bezDelene(b.tekst)}</p>
      {b.gotovZaPrashtane ? (
        <div className="pmh-red">
          <Kopirai tekst={b.tekst} />
          {b.kanal === "chat" ? (
            <>
              <VavViber tekst={b.tekst} klas="pmh-btn" nadpis="Viber" />
              <Navan href={whatsappUrl(b.tekst)}>WhatsApp</Navan>
            </>
          ) : b.kanal === "imeil" ? (
            <>
              {b.tema ? <Kopirai tekst={b.tema} nadpis="Копирай темата" vodesht={false} /> : null}
              <Navan href={mailto(b.tema ?? "", b.tekst)}>Отвори в пощата</Navan>
            </>
          ) : (
            <Spodeli danni={{ text: b.tekst }} />
          )}
        </div>
      ) : vlyazal ? (
        <p className="pmh-malko">
          Линкът ти не се зареди. Вземи текста с него от <Link href="/afiliat/materiali">„Материали“</Link>.
        </p>
      ) : (
        <p className="pmh-malko">
          С профил тук влиза твоят личен линк. <Link href="/afiliat/registracia">Направи си профил</Link>
        </p>
      )}
    </section>
  );
}

function LinkBlok({ etiket, url }: { etiket: string; url: string }) {
  const id = useId();
  return (
    <div className="pmh-karta">
      <label className="pmh-karta-ime" htmlFor={id}>
        {etiket}
      </label>
      <input id={id} className="pmh-pole" readOnly value={url} onFocus={(e) => e.currentTarget.select()} />
      <div className="pmh-red">
        <Kopirai tekst={url} />
        {typeof navigator.share === "function" ? <Spodeli danni={{ url }} /> : <Navan href={viberUrl(url)}>Сподели във Viber</Navan>}
      </div>
    </div>
  );
}

const NE_STANA = "Линкът не се направи. Опитай пак след малко.";

function VzemiLink({ b, vlyazal }: { b: Na<"vzemi-link">; vlyazal: boolean }) {
  const [kod, setKod] = useState<string | null>(null);
  const [vid, setVid] = useState<"pravi" | "ima" | null>(null);
  const [greshka, setGreshka] = useState<string | null>(null);
  if (kod) return <LinkBlok etiket={b.etiket} url={linkUrl(kod)} />;

  const vzemi = async () => {
    setVid("pravi");
    setGreshka(null);
    const fd = new FormData();
    fd.set("cel", b.cel);
    try {
      const s = await novLink(null, fd);
      if (s.poleta?.kod) setKod(s.poleta.kod);
      // Линкът вече съществува: действието го казва, но не връща кода му.
      setVid(s.ok && !s.poleta?.kod ? "ima" : null);
      if (!s.ok) setGreshka(s.greshka ?? NE_STANA);
    } catch {
      setVid(null);
      setGreshka(NE_STANA);
    }
  };

  return (
    <div className="pmh-karta">
      <p className="pmh-karta-ime">{b.etiket}</p>
      <div className="pmh-red">
        {vlyazal && vid !== "ima" ? (
          <button type="button" className="pmh-btn" disabled={vid === "pravi"} onClick={vzemi}>
            {vid === "pravi" ? "Правя го…" : "Вземи личен линк"}
          </button>
        ) : null}
        {nashAdres(b.cel) ? (
          <a className="pmh-btn" href={b.cel} target="_blank" rel="noopener noreferrer">
            Виж го
          </a>
        ) : null}
      </div>
      <div role="status">
        {vid === "ima" ? (
          <p className="pmh-malko">
            Този линк вече го имаш. Ще го намериш в <Link href="/afiliat/linkove">„Моите линкове“</Link>.
          </p>
        ) : null}
        {greshka ? <p className="pmh-greshka">{greshka}</p> : null}
      </div>
      {vlyazal ? null : (
        <p className="pmh-malko">
          С профил получаваш личен линк към това. <Link href="/afiliat/registracia">Направи си профил</Link>
        </p>
      )}
    </div>
  );
}

/** „250 € · от 5-ата 300 €“: голямото е числото, уточнението след точката е на свой ред. */
function Stoinost({ tekst }: { tekst: string }) {
  const [glavno, ...drugo] = zaEkrana(tekst).split(" · ");
  return (
    <dd>
      {glavno}
      {drugo.length > 0 ? <span className="pmh-oshte"> {drugo.join(" · ")}</span> : null}
    </dd>
  );
}

export function BlokVid({ b, vlyazal }: { b: Blok; vlyazal: boolean }) {
  switch (b.vid) {
    case "tekst":
      return <p className="pmh-tekst">{zaEkrana(b.tekst)}</p>;
    case "spisak": {
      const T = b.nomeriran ? "ol" : "ul";
      return (
        <T className="pmh-spisak">
          {b.redove.map((r, i) => (
            <li key={i}>{zaEkrana(r)}</li>
          ))}
        </T>
      );
    }
    case "gotov":
      return <Gotov b={b} vlyazal={vlyazal} />;
    case "link":
      return <LinkBlok etiket={b.etiket} url={b.url} />;
    case "vzemi-link":
      return <VzemiLink b={b} vlyazal={vlyazal} />;
    case "chisla":
      return (
        <dl className="pmh-chisla">
          {b.redove.map((r, i) => (
            <div key={i}>
              <dt>{zaEkrana(r.etiket)}</dt>
              <Stoinost tekst={r.stoinost} />
            </div>
          ))}
        </dl>
      );
  }
}
