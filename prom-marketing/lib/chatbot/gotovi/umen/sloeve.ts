/* ---------------------------------------------------------------------------
   Слоевете на обвивката (стъпки 5–11). Дотук се стига само когато законът мълчи (zakon.ts):
   в съобщението няма отказ, контакт или действие, затова нито един отговор тук няма spri/bezForma.

   Редът: избор след уточняване → водач → поправка → сигурен отговор → плах → празно класиране.
   Слой без текст в знанията (празните знания в тестовете) се прескача и отговаря ядрото.
--------------------------------------------------------------------------- */

import { NAI_DALAG_ZA_KONTAKT, type Dvigatel, type Razbor } from "../dvigatel";
import { SIGURNO, type Podgotveno } from "../razpoznai";
import { KLUCH_NERAZBRAN, type Buton, type Pat, type Rezultat, type Sastoyanie } from "../tipove";
import { blizki } from "./blizki";
import { BEZ_IZBORA, otSloenKluch, pametSledButon } from "./buton";
import { TELEFON } from "./butoni-kletki";
import { imaVodach, stavaKam } from "./chisti";
import { imaOtricanie } from "./dve";
import { reshiDve } from "./dve-otgovor";
import { aspektKluch, bolkaKluch, K_DRUGO, K_KOE_E_ZA_MEN, K_POPRAVKA, K_POVTOR, K_TARSENE, K_UTOCHNI, K_ZAKACHKA, otpechatak, vodachKluch } from "./kluchove";
import { butoniZaKletka, reshiAspekt, reshiBolka, type Kletka } from "./kontekst";
import { siTragva } from "./otdrapva";
import { ePopravka } from "./popravka";
import { bezSloeve, NAI_DRUGI, sledvashto, zaYadroto } from "./sastoyanie";
import type { NamerenaStranica } from "./tarsene";
import type { Umen, Znaniya } from "./tipove";
import { izborOtTekst, sePredlaga, sglobiPovtor, sglobiUtochnenie, tyasnoUtochnenie, zaUtochnenie } from "./utochni";
import { vodachOtTekst } from "./vodach";
import { zakachka } from "./zakachki";

const NAI_MNOGO_BUTONI = 4;
/** Толкова от другите сигурни теми стават бутони, за да останат и собствените на отговора. */
const NAI_MNOGO_VTORI = 2;
/** След тях на екрана стои списък, затова „първото“ и „да“ избират от него. */
const SAS_SPISAK: ReadonlySet<string | null> = new Set([K_UTOCHNI, K_POVTOR, K_POPRAVKA, K_DRUGO]);
/** „Отговорът ми за това е същият“ към обиден човек или на български към англичанин. */
const BEZ_POVTOR = new Set(["obida", "en"]);
const NE_SE_PREDLAGA = new Set(["obida", "en"]);
/** Човек с проблем или с работа към нас: без бутон, който му продава нещо. */
const BEZ_PRODAZHBA = new Set(["obida", "en", "rabota", "klient-problem", "haknat"]);
/** „Интересува ме цената, не демото“: темата е посочена, за да се изключи. */
const IZKLYUCHENA_TEMA = /,\s*(?:а\s+)?не\s+[^\s,]+\s*[.!?]*$/iu;

const ima = (o: object, k: string): boolean => Object.prototype.hasOwnProperty.call(o, k);

/** Реже до четири, главният остава. */
function doChetiri(b: Buton[]): Buton[] {
  if (b.length <= NAI_MNOGO_BUTONI) return b;
  const glaven = b.find((x) => x.glaven);
  const izhod = b.slice(0, NAI_MNOGO_BUTONI);
  if (glaven && !izhod.includes(glaven)) izhod[NAI_MNOGO_BUTONI - 1] = glaven;
  return izhod;
}
const imaGo = (b: Buton[], nov: Buton): boolean => b.some((x) => x.tekst === nov.tekst || (nov.kam !== undefined && x.kam === nov.kam));
const otpred = (b: Buton[], novi: Buton[]): Buton[] => doChetiri([...novi.filter((n) => !imaGo(b, n)), ...b]);
/** Накрая; ако са четири, на мястото на последния, който не е главен. */
function nakraya(b: Buton[], nov: Buton): Buton[] {
  if (imaGo(b, nov)) return b;
  if (b.length < NAI_MNOGO_BUTONI) return [...b, nov];
  const mahni = b.map((x) => !x.glaven).lastIndexOf(true);
  return [...b.filter((_, i) => i !== mahni), nov];
}

/** „Кое е за мен?“ на мястото от знанията (obhvat-faza1.md, т. 6). */
export function sVodach(butoni: Buton[], kade: "pozdrav" | "nerazbran", yadro: Dvigatel, z: Znaniya): Buton[] {
  const nov = z.tekstove.vodachButon;
  if (!nov.tekst || !imaVodach(yadro, z) || imaGo(butoni, nov)) return butoni;
  return butoni.map((b, i) => (i === z.tekstove.vodachVhod[kade] ? { ...nov } : b));
}

export interface ZaSloevete {
  /** Написаното, както е. */
  surov: string;
  r: Razbor;
  /** Отговорът на ядрото: без spri и без bezForma. */
  y: Rezultat;
  s: Sastoyanie;
}

interface Pomosht {
  tarsi: (tekst: string) => NamerenaStranica[];
  butoniNa: Umen["butoniNa"];
}

export function napraviSloeve(yadro: Dvigatel, z: Znaniya, { tarsi, butoniNa }: Pomosht): (v: ZaSloevete) => Rezultat {
  const t = z.tekstove;
  const etiket = (k: string): string => yadro.poKluch.get(k)?.n.etiket ?? "";
  const kam = (k: string): Buton => ({ tekst: etiket(k), kam: k });
  const mozheDaSePredlozhi = (p: Podgotveno | undefined): boolean => p !== undefined && !NE_SE_PREDLAGA.has(p.n.kluch) && sePredlaga({ p, tochki: 0 });
  /** Запомнените предложения; пътуват през браузъра, затова се проверяват пак. */
  const predlozheni = (s: Sastoyanie): string[] => (s.drugi ?? []).filter((k) => mozheDaSePredlozhi(yadro.poKluch.get(k)));

  /** За какво се говори след обикновен отговор: победителят, а до бранш или въпрос и назованата услуга. */
  function temata({ red, tekst }: Razbor): Partial<Sastoyanie> {
    const parvi = red[0].p.n.kluch;
    const aspekt = ima(z.aspektOt, parvi) ? z.aspektOt[parvi] : undefined;
    const siguren = red.filter((k) => k.tochki >= SIGURNO && ima(z.temi, k.p.n.kluch)).map((k) => k.p.n.kluch);
    if (ima(z.temi, parvi)) {
      const usluga = z.temi[parvi].vid === "bransh" && !imaOtricanie(tekst) ? siguren.find((k) => z.temi[k].vid === "usluga") : undefined;
      return { tema: usluga ?? parvi, aspekt };
    }
    if (aspekt) return { aspekt };
    return siguren.length > 0 && !imaOtricanie(tekst) ? { tema: siguren[0], aspekt: undefined } : {};
  }

  return ({ surov, r, y, s }) => {
    const { red, tekst } = r;
    const parvi = red[0]?.p.n;
    const osnova: Sastoyanie = { ...s, ...zaYadroto(y.sastoyanie) };
    const otp = otpechatak(tekst);

    const zapomni = (promeni: Partial<Sastoyanie>): Sastoyanie => sledvashto(osnova, { ...BEZ_IZBORA, otp, ...promeni });
    const novo = (pat: Pat, kluch: string, otgovor: string, butoni: Buton[], promeni: Partial<Sastoyanie> = {}): Rezultat => ({
      namerenie: kluch, tekst: otgovor, butoni, tochki: y.tochki, pat, sastoyanie: zapomni({ posledno: kluch, nerazbrani: 0, ...promeni }),
    });
    const otYadroto = (pat: Pat, promeni: Partial<Sastoyanie> = {}, butoni = y.butoni): Rezultat => ({ ...y, butoni, pat, sastoyanie: zapomni(promeni) });

    /** Следващите предположения, без вече отговореното. */
    const sledvashti = (bez: string[]): string[] => red.map((k) => k.p).filter((p) => mozheDaSePredlozhi(p) && !bez.includes(p.n.kluch)).map((p) => p.n.kluch).slice(0, NAI_DRUGI);

    /** Последното преди показване: другите предположения и пътят обратно към водача. */
    function zavarshi(o: Rezultat): Rezultat {
      const drugi = sledvashti([parvi?.kluch ?? "", ...o.namerenie.split(/[+:]/)]);
      const sastoyanie = o.sastoyanie.drugi || drugi.length === 0 ? o.sastoyanie : { ...o.sastoyanie, drugi };
      const obratno = s.vodach && t.kamVaprosite && o.butoni.length < NAI_MNOGO_BUTONI ? [{ tekst: t.kamVaprosite, kam: s.vodach }] : [];
      return { ...o, sastoyanie, butoni: [...o.butoni, ...obratno] };
    }

    /** Избран ключ: отговорът е като на бутона. null, ако такъв отговор няма. */
    function kato(k: string, pat: Pat, promeni: Partial<Sastoyanie> = {}): Rezultat | null {
      if (!yadro.poKluch.has(k) || k === K_KOE_E_ZA_MEN) {
        const o = otSloenKluch(k, s, yadro, z);
        if (o) return { ...o, pat };
      }
      if (!mozheDaSePredlozhi(yadro.poKluch.get(k))) return null;
      const o = yadro.otgovori({ kam: k }, zaYadroto(s));
      return { ...o, pat, sastoyanie: sledvashto(pametSledButon(k, o, s, z), { temaNa: undefined, ...promeni }) };
    }

    // Тръгва си с думи, които законът не познава: нищо не се предлага и нищо не се помни
    if (siTragva(tekst) || (surov.length > tekst.length && siTragva(surov.slice(0, NAI_DALAG_ZA_KONTAKT)))) {
      return { ...y, sastoyanie: bezSloeve(y.sastoyanie), pat: y.namerenie === KLUCH_NERAZBRAN ? "nerazbran" : "yadro" };
    }

    return izbor() ?? vodach() ?? popravka() ?? zavarshi(!parvi ? prazno() : red[0].tochki >= SIGURNO ? siguren() : plah());

    /* ── 5. Избор след уточняване ─────────────────────────────────────────── */
    function izbor(): Rezultat | null {
      const drugi = predlozheni(s);
      const spisak = SAS_SPISAK.has(s.posledno);
      if (spisak && parvi?.saglasie && r.chisto && drugi.length === 1) return kato(drugi[0], "saglasie");

      // без списък на екрана „първото“ не значи нищо, но „друго“ значи
      const izbran = spisak && drugi.length > 0 ? izborOtTekst(tekst, drugi, etiket) : izborOtTekst(tekst, [K_DRUGO], () => "");
      const samoDrugo = izbran === K_DRUGO && (spisak || izborOtTekst(tekst, [KLUCH_NERAZBRAN], () => "") === K_DRUGO);
      if (samoDrugo && s.posledno && s.posledno !== KLUCH_NERAZBRAN && s.posledno !== K_DRUGO && stavaKam(K_DRUGO, yadro, z)) {
        // показаният списък вече е отхвърлен; иначе „друго“ го показва
        const o = otSloenKluch(K_DRUGO, spisak ? { ...s, posledno: K_UTOCHNI } : s, yadro, z);
        if (o) return { ...o, pat: "saglasie" };
      }
      if (izbran && izbran !== K_DRUGO) {
        const o = kato(izbran, "saglasie");
        if (o) return o;
      }

      if (r.kak === "saglasie") return otYadroto("saglasie");
      if (parvi?.saglasie && s.posledno && !yadro.poKluch.has(s.posledno)) {
        const r2 = yadro.razbor({ tekst: surov }, zaYadroto(s), { predishni: butoniNa(s.posledno, s) });
        if (r2.kak === "saglasie") return { ...r2.rezultat, pat: "saglasie", sastoyanie: sledvashto({ ...s, ...zaYadroto(r2.rezultat.sastoyanie) }, { ...BEZ_IZBORA, otp }) };
      }
      return null;
    }

    /* ── 6. Водачът ───────────────────────────────────────────────────────── */
    function vodach(): Rezultat | null {
      const k = s.vodach ? vodachOtTekst(tekst, s.vodach, red, z) : null;
      return k ? kato(k, "vodach") : null;
    }

    /* ── 7. „Не това питах“ ───────────────────────────────────────────────── */
    function popravka(): Rezultat | null {
      const p = t.popravka ? ePopravka(surov.slice(0, NAI_DALAG_ZA_KONTAKT)) : null;
      if (!p) return null;
      const otOstatak = p.ostatak ? yadro.razbor({ tekst: p.ostatak }, zaYadroto(s)).red.filter((k) => mozheDaSePredlozhi(k.p)).map((k) => k.p.n.kluch) : [];
      const drugi = [...new Set([...otOstatak, ...predlozheni(s)])].filter((k) => k !== s.posledno).slice(0, NAI_DRUGI);
      const butoni = drugi.length > 0 ? drugi.map(kam) : [...(yadro.poKluch.has("uslugi") ? [kam("uslugi")] : []), ...(imaVodach(yadro, z) ? [{ ...t.vodachButon }] : [])];
      const o = novo("popravka", K_POPRAVKA, t.popravka, [...butoni, { ...TELEFON }], { nerazbrani: s.nerazbrani, ...(drugi.length > 0 ? { drugi } : {}) });
      return drugi.length > 0 ? o : zavarshi(o);
    }

    function povtor(): Rezultat {
      const drugi = [...new Set([...sledvashti([parvi?.kluch ?? ""]), ...predlozheni(s)])].filter((k) => k !== parvi?.kluch).slice(0, NAI_DRUGI);
      const { tekst: otgovor, butoni } = sglobiPovtor(drugi, etiket, t);
      // текстът казва „избери отдолу“, затова има какво
      const izbori = drugi.length === 0 && imaVodach(yadro, z) ? [{ ...t.vodachButon }, ...butoni] : butoni;
      return novo("povtor", K_POVTOR, otgovor, izbori, { pak: (s.pak ?? 0) + 1, ...(drugi.length > 0 ? { drugi } : {}) });
    }

    function utochni(kluchove: string[], pat: Pat, promeni: Partial<Sastoyanie> = {}): Rezultat {
      const { tekst: otgovor, butoni } = sglobiUtochnenie(kluchove, etiket, t);
      return novo(pat, K_UTOCHNI, otgovor, butoni, { drugi: kluchove, ...promeni });
    }

    /* ── 8. Сигурен победител ─────────────────────────────────────────────── */
    function siguren(): Rezultat {
      if (parvi.tezhest === 0) return otYadroto("yadro");
      if (parvi.kluch === K_KOE_E_ZA_MEN && imaVodach(yadro, z)) {
        // „какво препоръчвате за салон“: браншът вече е казан
        const b = red.find((k) => k.tochki >= SIGURNO && ima(z.vodach.zaBransh, k.p.n.kluch))?.p.n.kluch;
        const o = kato(b ? vodachKluch({ bransh: b }) : K_KOE_E_ZA_MEN, "vodach");
        if (o) return o;
      }

      const dve = reshiDve(r, s, y.namerenie, yadro, z);
      if (dve) {
        if (dve.kluch === s.posledno && t.povtor) return povtor();
        return novo("dve", dve.kluch, dve.tekst, dve.butoni, { ...(dve.tema ? { tema: dve.tema } : {}), ...(dve.aspekt ? { aspekt: dve.aspekt } : {}) });
      }

      const bolka = imaOtricanie(tekst) ? null : reshiBolka({ red }, z);
      if (bolka) return kletka("bolka", bolkaKluch(bolka.bransh, bolka.usluga), bolka.usluga, bolka.kletka, { tema: bolka.usluga, aspekt: undefined });
      const a = IZKLYUCHENA_TEMA.test(tekst) ? null : reshiAspekt({ red, s, tekst }, z);
      if (a?.kletka) return kletka("aspekt", aspektKluch(a.tema, a.aspekt), a.tema, a.kletka, { tema: a.tema, aspekt: a.aspekt });
      return obshto(a ? { tema: a.tema, aspekt: a.aspekt } : temata(r));
    }

    function kletka(pat: "bolka" | "aspekt", kluch: string, tema: string, k: Kletka, promeni: Partial<Sastoyanie>): Rezultat {
      if (kluch !== s.posledno) return novo(pat, kluch, k.otgovor, butoniZaKletka(tema, k, yadro, z), promeni);
      if (s.pak && t.povtor) return povtor();
      // втори път: общият отговор; ключът на клетката остава, за да се познае и третият
      return otYadroto("yadro", { ...promeni, posledno: kluch, pak: 1 }, tema === parvi.kluch ? y.butoni : otpred(y.butoni, [kam(tema)]));
    }

    function obshto(promeni: Partial<Sastoyanie>): Rezultat {
      const pak = parvi.kluch === s.posledno;
      if (pak && t.povtor && !BEZ_POVTOR.has(parvi.kluch)) {
        if (parvi.otgovorPak && !s.pak) return otYadroto("yadro", { ...promeni, pak: 1 });
        // тема, за която човекът добавя нещо ново, не е повторение
        if (parvi.tezhest === 2 || otp === s.otp) return povtor();
      }
      const dvama = !pak && t.utochniNyakolko && s.posledno !== K_UTOCHNI ? tyasnoUtochnenie(red, tekst) : null;
      if (dvama) return utochni(dvama, "utochni");
      // ядрото слага бутон към второто намерение и след „нямам нужда от crm и реклами“
      if (t.drugoButon && (imaOtricanie(tekst) || BEZ_PRODAZHBA.has(parvi.kluch))) return otYadroto("yadro", promeni, parvi.butoni);
      const vtori = !t.drugoButon ? [] : red.slice(1).filter((k) => k.tochki >= SIGURNO && k.p.n.tezhest >= 1 && !NE_SE_PREDLAGA.has(k.p.n.kluch)).map((k) => k.p.n.kluch);
      const tema = promeni.tema && promeni.tema !== parvi.kluch ? [promeni.tema] : [];
      return otYadroto("yadro", promeni, otpred(y.butoni, [...new Set([...tema, ...vtori])].slice(0, NAI_MNOGO_VTORI).map(kam)));
    }

    /* ── 9. Плах победител ────────────────────────────────────────────────── */
    function plah(): Rezultat {
      if (parvi.tezhest === 0 || !t.drugoButon) return otYadroto("yadro");
      if (parvi.kluch === s.posledno && otp === s.otp && t.povtor && !BEZ_POVTOR.has(parvi.kluch)) return povtor();
      const mezhdu = t.utochniNyakolko ? zaUtochnenie(red, s) : null;
      if (mezhdu) return utochni(mezhdu, "utochni");
      const drugi = [...new Set([...sledvashti([parvi.kluch]), ...blizki(tekst, yadro.podgotveni).filter((b) => !b.zabraneno).map((b) => b.kluch)])].filter((k) => k !== parvi.kluch).slice(0, NAI_DRUGI);
      return otYadroto("plah", { ...temata(r), ...(drugi.length > 0 ? { drugi } : {}) }, nakraya(y.butoni, { tekst: t.drugoButon, kam: K_DRUGO }));
    }

    /* ── 10. Нищо познато ─────────────────────────────────────────────────── */
    function prazno(): Rezultat {
      if (s.nerazbrani >= 1) return otYadroto("nerazbran");
      const shega = zakachka(tekst, z.zakachki);
      if (shega) return novo("zakachka", K_ZAKACHKA, shega, sVodach(yadro.pozdrav.butoni, "pozdrav", yadro, z), { nerazbrani: s.nerazbrani });

      const nerazbrani = s.nerazbrani + 1;
      const b = t.drugoButon && t.utochniNyakolko ? blizki(tekst, yadro.podgotveni) : [];
      if (b[0]?.zabraneno) return otYadroto("nerazbran");
      if (b.length >= 2) return utochni(b.map((x) => x.kluch), "blizki", { nerazbrani });
      const edno = b.length === 1 ? kato(b[0].kluch, "blizki", { nerazbrani, otp }) : null;
      if (edno) return { ...edno, butoni: nakraya(edno.butoni, { tekst: t.drugoButon, kam: K_DRUGO }) };

      const stranici = t.tarsene ? tarsi(tekst) : [];
      if (stranici.length > 0) {
        const vrazki = stranici.map((x): Buton => ({ tekst: x.etiket, deistvie: { vid: "vrazka", adres: x.adres } }));
        return novo("tarsene", K_TARSENE, t.tarsene, [...vrazki, { ...TELEFON }], { nerazbrani });
      }
      return otYadroto("nerazbran", {}, sVodach(y.butoni, "nerazbran", yadro, z));
    }
  };
}
