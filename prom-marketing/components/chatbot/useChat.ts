"use client";
/* Разговорът: съобщение → готов отговор от двигателя в същия миг → дневник във фон. */

import { useCallback, useEffect, useRef, useState } from "react";
import { track } from "@/lib/analytics/track";
import { chat, edinVid, type Buton, type Deistvie, type Rezultat, type Vhod } from "@/lib/chatbot/gotovi";
import { eOtkazSledOtkaz, KLUCH_OTKAZ, oshteVazhi } from "@/lib/chatbot/gotovi/sled-otkaz";
import type { ChatZapis } from "@/lib/chatbot/gotovi/zapis";
import { ga4Event, gadsConversion } from "@/lib/google/gtag-client";
import { SAIT_TEL_DISPLAY, SAIT_TEL_HREF } from "@/lib/site/kontakt";
import { PRIZIV } from "@/lib/site/priziv";
import {
  chetiRazgovor,
  chistPosetitel,
  NAI_MNOGO_SAOBSHTENIYA,
  novRazgovor,
  zabraviPosetitel,
  zapaziPosetitel,
  zapaziRazgovor,
  type FormaDanni,
  type Razgovor,
  type Saobshtenie,
} from "./chat-pamet";
import { izchistiChernova } from "./chat-chernova";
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

/** Различно ли е донесеното от чата от това, което току-що е изпратено. */
const novoSpryamo = (l: Liid, d: FormaDanni): boolean =>
  (d.telefon !== undefined && edinVid(d.telefon) !== edinVid(l.telefon)) ||
  (d.imeil !== undefined && d.imeil.toLowerCase() !== (l.imeil ?? "").toLowerCase());

type Otkaz = Pick<ChatZapis, "message" | "kam" | "sastoyanie">;

/** Какво стана с формата след изпращането. */
export type Izprashtane = "neuspeh" | "zatvorena" | "ostana";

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
  /** Номерът и имейлът, написани в чата, докато формата се изпраща. */
  const doneseno = useRef<FormaDanni>({});
  /** „Спрете да ме търсите“, написано, докато формата се изпраща. Поиска ли пак формата, отпада. */
  const otkazano = useRef<Otkaz | null>(null);
  /** Имало ли е отказ, докато формата се изпраща. Остава и ако после я поиска: изтритото не се запомня пак. */
  const izchisteno = useRef(false);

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

  /** Връща действието на отговора: с него прозорецът попълва и показва формата, а при „spri“ я изпразва. */
  const kazhi = useCallback(
    (surovo: string, ot: "tekst" | "buton", kam?: string): Deistvie | "spri" | undefined => {
      const tekst = surovo.trim();
      if (!tekst) return undefined;
      const r = sega.current;
      const vhod: Vhod = kam ? { kam } : { tekst };
      let otg = chat.otgovori(vhod, r.sastoyanie);
      const nomerSledOtkaz = r.otkazal === true && !kam && !otg.spri && eOtkazSledOtkaz(tekst, otg);
      // Стои отговорът на отказа: екипът получава отказ, а не заявка за обаждане.
      if (nomerSledOtkaz) otg = chat.otgovori({ kam: KLUCH_OTKAZ }, r.sastoyanie);
      const d = otg.deistvie;
      if (d?.vid === "forma") {
        doneseno.current = slei(doneseno.current, d);
        otkazano.current = null;
      } else if (otg.spri) {
        // Повтаря се самият отказ, а не голият номер след него.
        if (!nomerSledOtkaz || !otkazano.current) otkazano.current = { message: tekst, kam, sastoyanie: r.sastoyanie };
        izchisteno.current = true;
        doneseno.current = {};
        // „Спрете“ = спира всичко: и запомненото в този браузър, и започнатата форма.
        zabraviPosetitel();
        izchistiChernova();
      }
      setNeuspeh(false);
      setPishe(!bezDvizhenie());
      smeni({
        saobshteniya: dobavi(r.saobshteniya, { ot: "chovek", tekst }, { ot: "bot", tekst: otg.tekst }),
        butoni: butoniZa(otg),
        sastoyanie: otg.sastoyanie,
        // Отворената форма остава и при следващ въпрос: написаното в нея не се губи. Прибира я само отказ.
        forma: d?.vid === "forma" ? slei(r.forma, d) : otg.bezForma ? null : r.forma,
        ...((r.otkazal || otg.spri) && oshteVazhi(tekst, otg) ? { otkazal: true as const } : {}),
      });
      track("chat_message", { namerenie: otg.namerenie, ot });
      vDnevnika({ message: tekst, kam, sastoyanie: r.sastoyanie });
      return d ?? (otg.spri ? "spri" : undefined);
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
      otkazano.current = null;
      setNeuspeh(false);
      smeni({ ...r, forma: slei(r.forma, d), otkazal: undefined });
    },
    [smeni],
  );

  const zatvoriForma = useCallback(() => {
    setNeuspeh(false);
    smeni({ ...sega.current, forma: null });
  }, [smeni]);

  /** „neuspeh“ = лийдът не е стигнал до сървъра или вече се праща. След отказ е „zatvorena“. */
  const ostaviTelefon = useCallback(
    async (l: Liid): Promise<Izprashtane> => {
      // ref, а не състояние: вторият от двоен клик идва преди прерисуването
      if (liidVarvi.current) return "neuspeh";
      liidVarvi.current = true;
      doneseno.current = {};
      otkazano.current = null;
      izchisteno.current = false;
      const predi = sega.current.saobshteniya.at(-1)?.id;
      setPrashta(true);
      setNeuspeh(false);
      const stana = await pratiLiid(l, sega.current.saobshteniya);
      liidVarvi.current = false;
      setPrashta(false);

      const r = sega.current;
      // kazhi() може да го е сменил, докато чакахме; TypeScript още помни null отпреди изпращането
      const otkaz = otkazano.current as Otkaz | null;
      // Питал ли е нещо, докато се изпращаше: бутоните под този отговор са негови и остават.
      const pital = r.saobshteniya.at(-1)?.id !== predi && r.butoni.length > 0;
      if (!stana) {
        // „Спрете“ = спира всичко: формата не се връща и нищо не го кани да опита пак.
        if (otkaz) return "zatvorena";
        // Грешката излиза във формата (ChatForma). Балон в разговора оставаше над нея, извън видимото.
        setNeuspeh(true);
        smeni({
          ...r,
          forma: r.forma ?? { telefon: l.telefon, imeil: l.imeil },
          butoni: pital
            ? r.butoni
            : [{ tekst: `Звънни на ${SAIT_TEL_DISPLAY}`, deistvie: { vid: "vrazka", adres: SAIT_TEL_HREF } }],
        });
        return "neuspeh";
      }
      const posetitel = chistPosetitel({ name: l.ime, phone: l.telefon, email: l.imeil });
      // След отказ изпратеното не се запомня в браузъра.
      if (!izchisteno.current) zapaziPosetitel(posetitel);
      // „Сгреших, номерът е…“, написано по време на изпращането: формата остава с верния номер.
      const ostava = r.forma !== null && novoSpryamo(l, doneseno.current);
      const tekst = ostava
        ? // Стигнал е старият номер: обаждане на него не се обещава, а новият чака човека да го прати.
          `Благодаря, ${l.ime}! Получихме ${l.telefon}. За новите данни натисни „Обадете ми се“ още веднъж.`
        : `Благодаря, ${l.ime}! Ще ти звъннем на ${l.telefon} в работен ден.`;
      smeni({
        ...r,
        // След отказ последната дума остава неговият отговор: никакво „Ще ти звъннем“.
        saobshteniya: otkaz ? r.saobshteniya : dobavi(r.saobshteniya, { ot: "bot", tekst }),
        butoni: pital ? r.butoni : [],
        forma: ostava ? r.forma : null,
      });
      // Meta Lead не се праща нарочно: рекламите се учат по него, а сродните форми не го пращат.
      track("chat_lead");
      gadsConversion("lead");
      ga4Event("generate_lead", { form: "ChatWidget" });
      vDnevnika({ message: "Остави телефон", sabitie: "liid", sastoyanie: r.sastoyanie, visitor: posetitel });
      // Написаният отказ е стигнал преди лийда, когато сървърът още не е знаел кого да спрем. Затова се
      // повтаря, и то с изпратения номер: коя от двете заявки ще се запише първа, не е сигурно.
      if (otkaz) vDnevnika({ ...otkaz, visitor: posetitel });
      return ostava ? "ostana" : "zatvorena";
    },
    [smeni],
  );

  return { razgovor, pishe, prashta, neuspeh, kazhi, deistvai, zatvoriForma, ostaviTelefon };
}
