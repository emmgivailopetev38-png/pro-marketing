"use client";
/* Разговорът: съобщение → готов отговор от двигателя в същия миг → дневник във фон. */

import { useCallback, useEffect, useRef, useState } from "react";
import { track } from "@/lib/analytics/track";
import { chat, type Buton, type Deistvie, type Rezultat, type Vhod } from "@/lib/chatbot/gotovi";
import { ga4Event, gadsConversion } from "@/lib/google/gtag-client";
import { SAIT_TEL_DISPLAY, SAIT_TEL_HREF } from "@/lib/site/kontakt";
import { PRIZIV } from "@/lib/site/priziv";
import {
  chetiRazgovor,
  chistPosetitel,
  NAI_MNOGO_SAOBSHTENIYA,
  novRazgovor,
  zapaziPosetitel,
  zapaziRazgovor,
  type FormaDanni,
  type Razgovor,
  type Saobshtenie,
} from "./chat-pamet";
import { pratiLiid, vDnevnika, type Liid } from "./chat-prati";

/** Колко стоят трите точки: само да се усети, че отговорът е нов. */
const PISHE_MS = 250;

function dobavi(stari: Saobshtenie[], ...novi: Omit<Saobshtenie, "id">[]): Saobshtenie[] {
  let id = stari.at(-1)?.id ?? 0;
  return [...stari, ...novi.map((n) => ({ ...n, id: ++id }))].slice(-NAI_MNOGO_SAOBSHTENIYA);
}

/** Действието на самия отговор винаги има видим главен бутон: без клик никого не пренасочваме. */
export function butoniZa(r: Pick<Rezultat, "butoni" | "deistvie">): Buton[] {
  const d = r.deistvie;
  if (!d || d.vid === "forma") return r.butoni;
  const same = (b: Buton) =>
    b.deistvie?.vid === d.vid && (d.vid !== "vrazka" || (b.deistvie as { adres?: string }).adres === d.adres);
  const glaven: Buton = {
    ...(r.butoni.find(same) ?? { tekst: d.vid === "zapisvane" ? PRIZIV.butonKas : "Отвори", deistvie: d }),
    glaven: true,
  };
  const drugi = r.butoni.filter((b) => !same(b)).map((b) => ({ ...b, glaven: false }));
  return [glaven, ...drugi].slice(0, 4);
}

/** Новият номер или имейл от чата влиза във формата, а вече хванатото остава. */
const slei = (stara: FormaDanni | null, nova: FormaDanni): FormaDanni => ({
  telefon: nova.telefon ?? stara?.telefon,
  imeil: nova.imeil ?? stara?.imeil,
});

const bezDvizhenie = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

export function useChat() {
  const [razgovor, setRazgovor] = useState<Razgovor>(() => chetiRazgovor() ?? novRazgovor());
  const [pishe, setPishe] = useState(false);
  const [prashta, setPrashta] = useState(false);
  /** Последното изпращане на формата не е стигнало: грешката стои в самата форма, под бутона. */
  const [neuspeh, setNeuspeh] = useState(false);
  // Огледало на разговора: две бързи съобщения трябва да стъпят едно върху друго,
  // без да чакат прерисуване.
  const sega = useRef(razgovor);
  const liidVarvi = useRef(false);

  const smeni = useCallback((sledvasht: Razgovor) => {
    sega.current = sledvasht;
    setRazgovor(sledvasht);
    zapaziRazgovor(sledvasht);
  }, []);

  const posledno = razgovor.saobshteniya.at(-1)?.id;
  useEffect(() => {
    if (!pishe) return;
    const t = window.setTimeout(() => setPishe(false), PISHE_MS);
    return () => window.clearTimeout(t);
  }, [pishe, posledno]);

  const kazhi = useCallback(
    (surovo: string, ot: "tekst" | "buton", kam?: string) => {
      const tekst = surovo.trim();
      if (!tekst) return;
      const r = sega.current;
      const vhod: Vhod = kam ? { kam } : { tekst };
      const otg = chat.otgovori(vhod, r.sastoyanie);
      const d = otg.deistvie;
      setNeuspeh(false);
      setPishe(!bezDvizhenie());
      smeni({
        saobshteniya: dobavi(r.saobshteniya, { ot: "chovek", tekst }, { ot: "bot", tekst: otg.tekst }),
        butoni: butoniZa(otg),
        sastoyanie: otg.sastoyanie,
        // Отворената форма остава и при следващ въпрос: написаното в нея не се губи. Прибира я само отказ.
        forma: d?.vid === "forma" ? slei(r.forma, d) : otg.bezForma ? null : r.forma,
      });
      track("chat_message", { namerenie: otg.namerenie, ot });
      vDnevnika({ message: tekst, kam, sastoyanie: r.sastoyanie });
    },
    [smeni],
  );

  /** Бутон с действие. Самото отваряне на връзка го прави браузърът (истински <a>). */
  const deistvai = useCallback(
    (b: Buton, d: Deistvie) => {
      const r = sega.current;
      track("chat_cta", { vid: d.vid, location: "chat" });
      vDnevnika({ message: b.tekst, sabitie: d.vid, sastoyanie: r.sastoyanie });
      if (d.vid !== "forma") return;
      setNeuspeh(false);
      smeni({ ...r, forma: slei(r.forma, d) });
    },
    [smeni],
  );

  const zatvoriForma = useCallback(() => {
    setNeuspeh(false);
    smeni({ ...sega.current, forma: null });
  }, [smeni]);

  /** true само когато лийдът е стигнал до сървъра. */
  const ostaviTelefon = useCallback(
    async (l: Liid): Promise<boolean> => {
      // ref, а не състояние: вторият от двоен клик идва преди прерисуването
      if (liidVarvi.current) return false;
      liidVarvi.current = true;
      setPrashta(true);
      setNeuspeh(false);
      const stana = await pratiLiid(l, sega.current.saobshteniya);
      liidVarvi.current = false;
      setPrashta(false);

      const r = sega.current;
      if (!stana) {
        // Грешката излиза във формата (ChatForma). Балон в разговора оставаше над нея, извън видимото.
        setNeuspeh(true);
        smeni({
          ...r,
          forma: r.forma ?? { telefon: l.telefon, imeil: l.imeil },
          butoni: [{ tekst: `Звънни на ${SAIT_TEL_DISPLAY}`, deistvie: { vid: "vrazka", adres: SAIT_TEL_HREF } }],
        });
        return false;
      }
      const posetitel = chistPosetitel({ name: l.ime, phone: l.telefon, email: l.imeil });
      zapaziPosetitel(posetitel);
      smeni({
        ...r,
        saobshteniya: dobavi(r.saobshteniya, {
          ot: "bot",
          tekst: `Благодаря, ${l.ime}! Ще ти звъннем на ${l.telefon} в работен ден.`,
        }),
        butoni: [],
        forma: null,
      });
      // Meta Lead не се праща нарочно: рекламите се учат по него, а сродните форми не го пращат.
      track("chat_lead");
      gadsConversion("lead");
      ga4Event("generate_lead", { form: "ChatWidget" });
      vDnevnika({ message: "Остави телефон", sabitie: "liid", sastoyanie: r.sastoyanie, visitor: posetitel });
      return true;
    },
    [smeni],
  );

  return { razgovor, pishe, prashta, neuspeh, kazhi, deistvai, zatvoriForma, ostaviTelefon };
}
