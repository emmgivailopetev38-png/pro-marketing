/* ---------------------------------------------------------------------------
   Двигателят на помощника в /afiliat: от написаното до отговора.

   Без AI и без мрежа. Чиста функция: едно и също съобщение в едно и също състояние
   дава един и същ отговор. Разпознаването е това на чата на сайта (razpoznai.ts),
   базата е от temi/, въпросите, допълнени от Ивайло, се търсят в dopalnenia.ts.
--------------------------------------------------------------------------- */

import { bezKontakti } from "@/lib/chatbot/gotovi/kontakt";
import { klasirai, podgotvi, SIGURNO, type Kandidat } from "@/lib/chatbot/gotovi/razpoznai";
import { skelet } from "@/lib/chatbot/gotovi/skelet";
import { IVAILO, kam, NAPRAVI_PROFIL, o, stranica, t } from "./blokove";
import { izvadiChernova, KLUCH_PROVERKA } from "./chernova";
import { imaEgn, imaKontakt, imaSmetka } from "./danni";
import { BARZI_GOST, BARZI_NOV, BARZI_S_KLIENTI, chestiteParvi, emodzhi, katoNamerenie, NAI_MNOGO_BUTONI, sVtori, type Barz } from "./dvigatel-obshto";
import { nameriDopalnenie, tochnoDopalnenie } from "./dopalnenia";
import { bezBranshove, bezTekstaZaFirmi, eObshta, eObuchenie, eZaFirmi, eZaPartnyora, KLUCH_MENYU, obeshtavaNeshto, vmestoZaFirmi } from "./granitsa-obuchenie";
import { goloBezFirma, kazvaBezFirma, kazvaFirma, kazvaSvoyBiznes, namekvaFirma, svoitePariBezFirma, yasnoBezFirma } from "./granitsa-znak";
import { eShum, napraviIzvan, samoLink } from "./izvan";
import { KLUCH_MOITE, klientPoIme } from "./klient-po-ime";
import { napraviPredlagach, predlozhenie } from "./predlozhi";
import { KLUCH_ZAPISVANE, podredi } from "./podredba";
import { izrichni } from "./prodalzhenie";
import { napraviPodobie } from "./podobie";
import { kratki } from "./prodalzhenie-kratki";
import { kamove, vKavichki, yadro, type Hod, type Razgovor } from "./prodalzhenie-obshto";
import { izpravi } from "./razgovorno";
import { eGolaSuma, osobenaSmetka, poKolkoVsyaka, prodalzhiSmetka, zaPomnene } from "./smetka";
import {
  GRUPI,
  KLUCH_DANNI,
  KLUCH_DOPALNENIE,
  KLUCH_NERAZBRAN,
  KLUCH_NESIGUREN,
  KLUCH_POZDRAV,
  NACHALO,
  NAI_DALAG_VAPROS,
  type Buton,
  type Dopalnenie,
  type Grupa,
  type Kontekst,
  type NovOtgovor,
  type Otgovor,
  type Predlozhenie,
  type Rezultat,
  type Sastoyanie,
  type Tema,
  type Vhod,
} from "./tipove";
import { napraviUverenost } from "./uverenost";

const NAI_MNOGO_VTORI = 2;
/** Телефонът се търси и малко след границата: срязаният наполовина номер пак е номер. */
const NAI_DALAG_ZA_KONTAKT = NAI_DALAG_VAPROS + 40;
/** „Не“ също е отговор на предложението ни, но не прави нищо. */
const KLUCH_NE = "ne";

const IVAILO_GLAVEN: Buton = { ...IVAILO, glaven: true };
/** Групите с личното на партньора: парите му и профилът му. */
const SVOITE = new Set(["pari", "profil"]);

const KLUCH_SMETKA = "smetachka";
/** Как плащаме на партньора, с фирма и без фирма. */
const KLUCH_SVOE_PLASHTANE = "kak-plashtate";
/** Темата зад бутона „Питам за фирма“: с него се минава към отговорите за фирми. */
const KLUCH_FIRMA = "kakvo-prodavame";
/** Отговорите, с които отклоняваме въпрос за фирми в нишката за човек без фирма: там подсказваме бутона. */
const S_NAMEK = new Set(["obuchenie-bez-demo", "obuchenie-cena", "obuchenie-garancia", "obuchenie-kakvo-e", "obuchenie-bez-firma"]);
/** След тях за същия човек не се пише пак; следващите го отменят. */
const OTKAZVAT = ["klient-otkaza", "kp-ne-me-interesuva"];
const NYAMA_OTKAZ = ["zapishi-klient", "klient-varna-se", "klient-kaza-da"];
/** Браншове без id в KLIENTI_BRANSHOVE: помни се ключът на темата. */
const BRANSH_BEZ_ID = ["bransh-restoranti", "bransh-magazin-kasa"];
/** До толкова думи въпросът е продължение на разговора, а не нова тема. */
const KRATKO = 5;
const SASHTOTO = "Това е същото, което ти писах.";

/** Когато нищо не прилича на въпроса. */
const OSNOVNI = ["kak-raboti", "kolko-poluchavam", "saobshtenia", "zapishi-klient"];

const ednakvi = (a: Otgovor, b: Otgovor): boolean => JSON.stringify(a.blokove) === JSON.stringify(b.blokove);

export function napraviPomoshtnik(temi: Tema[]) {
  const podgotveni = temi.map((x) => podgotvi(katoNamerenie(x)));
  const poKluch = new Map<string, Tema>(temi.map((x) => [x.kluch, x]));
  const podobie = napraviPodobie(temi, podgotveni);
  const { predlozhi, blizki } = napraviPredlagach(temi, podgotveni, poKluch, podobie);
  const { preceni } = napraviUverenost(podgotveni, podobie);
  const izvan = napraviIzvan(podgotveni, temi);

  const temaNa = (k: Kandidat): Tema => poKluch.get(k.p.n.kluch)!;
  const imaTema = (kluch: string): boolean => poKluch.has(kluch);
  const barzi = (spisak: Barz[]): Buton[] => spisak.filter(([, kluch]) => imaTema(kluch)).map(([tekst, kluch]) => kam(tekst, kluch));

  function rezultat(tema: string, otg: Otgovor, sastoyanie: Sastoyanie, tochki = 0, razbran = true): Rezultat {
    return { blokove: otg.blokove, butoni: otg.butoni.slice(0, NAI_MNOGO_BUTONI), tema, sastoyanie, tochki, razbran };
  }

  /** Темата, за която говорим: последната истинска, дори след „не разбрах“ или „благодаря“. */
  function posledna(s: Sastoyanie): Tema | undefined {
    const x = s.posledno ? poKluch.get(s.posledno) : undefined;
    return x && x.grupa !== null ? x : s.temaPredi ? poKluch.get(s.temaPredi) : undefined;
  }

  /** Паметта между съобщенията: `posledno` се сменя, останалото се носи нататък. */
  function sledvashto(s: Sastoyanie, posledno: string | null, drugo: Partial<Sastoyanie> = {}): Sastoyanie {
    const out: Sastoyanie = { ...s, predlozheno: undefined, pak: undefined, nerazbrani: 0, posledno, ...drugo };
    for (const [k, v] of Object.entries(out)) if (v === undefined) delete out[k as keyof Sastoyanie];
    return out;
  }

  function branshZaPomnene(x: Tema, sigurni: Tema[], s: Sastoyanie): Pick<Sastoyanie, "bransh" | "branshTema" | "otkazal"> {
    const nov = x.kluch.startsWith("bransh-") ? x : sigurni.find((y) => y.kluch.startsWith("bransh-") || y.bransh);
    const bezId = nov && BRANSH_BEZ_ID.includes(nov.kluch);
    const bransh = x.bransh ?? nov?.bransh ?? (bezId ? null : s.bransh);
    const branshTema = bezId ? nov.kluch : nov?.bransh ? undefined : s.branshTema;
    const otkazal = OTKAZVAT.includes(x.kluch) ? true : nov || NYAMA_OTKAZ.includes(x.kluch) ? undefined : s.otkazal;
    return { bransh, branshTema, otkazal };
  }

  function otTema(x: Tema, s: Sastoyanie, k: Kontekst, vapros = "", tochki = 0, red: Kandidat[] = [], nachisto = false): Rezultat {
    const sigurni = red.filter((q) => q.tochki >= SIGURNO).map(temaNa);
    // „дай ми съобщение за автосервиз“: печели съобщението, но браншът вече важи и за него
    const pomni = branshZaPomnene(x, sigurni, s);
    const sega: Sastoyanie = sledvashto(s, x.kluch === "demota" && pomni.branshTema ? pomni.branshTema : s.posledno, { ...pomni, nerazbrani: s.nerazbrani });
    const prekasnato = s.posledno === KLUCH_NERAZBRAN || s.posledno === KLUCH_NESIGUREN;
    const sashtata = !nachisto && (s.posledno === x.kluch || (prekasnato && s.temaPredi === x.kluch));
    const pak = sashtata ? x.otgovorPak : undefined;
    const smetka = x.kluch === KLUCH_SMETKA && vapros ? osobenaSmetka(k, vapros) : null;
    const otg = smetka ?? (pak ? pak(k, sega, vapros) : x.otgovor(k, sega, vapros));
    const vsyaka = x.kluch === KLUCH_SMETKA && vapros && !smetka ? poKolkoVsyaka(vapros) : null;
    const uvod = vsyaka ?? (sashtata && !pak && vapros && x.grupa !== null && x.kluch !== KLUCH_SMETKA && ednakvi(otg, x.otgovor(k, sega, "")) ? SASHTOTO : null);
    const vtori = sigurni.filter((y) => y !== x && y.grupa !== null).slice(0, NAI_MNOGO_VTORI);
    const sast = sledvashto(s, x.kluch, {
      ...pomni,
      pak: pak ? true : undefined,
      // главният бутон, който човекът вижда: „да“ е за него, дори отговорът да се смята наново по друг начин
      predlozheno: vapros || pak ? otg.butoni.find((q) => q.glaven && q.kam)?.kam : undefined,
      temaPredi: x.grupa !== null ? x.kluch : s.temaPredi,
      smetka: x.kluch === KLUCH_SMETKA ? (vapros && zaPomnene(vapros)) || s.smetka : x.grupa === "pari" ? s.smetka : undefined,
    });
    return rezultat(x.kluch, { blokove: uvod ? [t(uvod), ...otg.blokove] : otg.blokove, butoni: sVtori(otg.butoni, vtori) }, sast, tochki);
  }

  /** Какво прави правилото за нишката: отваря тема или казва своето, но оставаме при нея. */
  function poHod(h: Hod, s: Sastoyanie, k: Kontekst, vapros: string): Rezultat | null {
    if ("otg" in h) {
      const butoni = h.otg.butoni.filter((b) => !b.kam || imaTema(b.kam));
      return rezultat(h.tema, { blokove: h.otg.blokove, butoni }, sledvashto(s, h.tema, { temaPredi: poKluch.get(h.tema)?.grupa ? h.tema : s.temaPredi }), SIGURNO);
    }
    const x = poKluch.get(h.kam);
    if (!x) return null;
    const bransh = h.bransh ? poKluch.get(h.bransh) : undefined;
    const s2: Sastoyanie = { ...s, ...(bransh && branshZaPomnene(bransh, [], s)), ...(h.kato && { posledno: h.kato }) };
    const r = otTema(x, s2, k, h.vapros ?? (h.nachisto ? "" : vapros), SIGURNO, [], h.nachisto);
    const blokove = h.uvod ? [t(h.uvod), ...r.blokove] : r.blokove;
    return { ...r, blokove, butoni: bransh ? sVtori(r.butoni, [bransh]) : r.butoni };
  }

  function nerazbranOtgovor(tekst: string, pak: boolean): Otgovor {
    const n = pak ? 2 : 3;
    const izbrani = blizki(tekst, n);
    for (const kluch of OSNOVNI) {
      const x = poKluch.get(kluch);
      if (izbrani.length < n && x && !izbrani.some((p) => p.kluch === kluch)) izbrani.push(predlozhenie(x));
    }
    const kamTyah = izbrani.map((p) => kam(p.etiket, p.kluch));
    return pak
      ? o("И това не го знам. Питай направо Ивайло.", [IVAILO_GLAVEN, ...kamTyah])
      : o("Това още не го знам. Избери тема отдолу или питай Ивайло.", [...kamTyah, IVAILO]);
  }

  /** Кратко продължение, което не хванахме: питаме за същата тема, вместо да пращаме при Ивайло. */
  function oshteZaSashtoto(s: Sastoyanie, k: Kontekst, tekst: string): Otgovor | null {
    const x = posledna(s);
    if (!x || s.nerazbrani >= 2 || skelet(tekst).split(" ").length > KRATKO) return null;
    const butoni = kamove(x.otgovor(k, { ...s, posledno: null }, "")).filter((b) => imaTema(b.kam!));
    if (butoni.length === 0) return null;
    return o(s.nerazbrani === 0 ? `Не хванах. Още за ${vKavichki(x.etiket)} ли питаш?` : "Напиши го с няколко думи повече или избери оттук:", [...butoni, IVAILO]);
  }

  function nerazbran(s: Sastoyanie, k: Kontekst, tekst = ""): Rezultat {
    const nerazbrani = s.nerazbrani + 1;
    const otg = (tekst.trim() && oshteZaSashtoto(s, k, tekst)) || nerazbranOtgovor(tekst, nerazbrani >= 2);
    return rezultat(KLUCH_NERAZBRAN, otg, sledvashto(s, KLUCH_NERAZBRAN, { nerazbrani }), 0, false);
  }

  function nesiguren(red: Kandidat[], s: Sastoyanie, tekst: string): Rezultat {
    const poznati = red.map(temaNa).filter((x) => x.grupa !== null);
    // познатата тема е първа, останалите са най-близките по целия въпрос
    const izbrani = poznati.slice(0, 1);
    // Една сгрешена дума („ферма“ за „фирма“) не бива да е единственият избор.
    const oshte = blizki(tekst, 3).filter((p) => !izbrani.some((x) => x.kluch === p.kluch)).slice(0, 3 - izbrani.length);
    return rezultat(
      KLUCH_NESIGUREN,
      o("За това ли питаш?", [...[...izbrani, ...oshte].map((x) => kam(x.etiket, x.kluch)), IVAILO]),
      sledvashto(s, KLUCH_NESIGUREN, { nerazbrani: s.nerazbrani + 1, predlozheno: poznati.length === 1 ? poznati[0].kluch : undefined }),
      red[0].tochki,
      false,
    );
  }

  function danniOtgovor(k: Kontekst): Otgovor {
    return k.vlyazal
      ? o("Клиент не се записва в чата. Впиши го в „Запиши клиент“, оттам го поема екипът.", [
          stranica("Запиши клиент", "/afiliat/zapishi", true),
          imaTema("kakvo-vpisvam") && kam("Какво да впиша?", "kakvo-vpisvam"),
          IVAILO,
        ])
      : o("Клиент не се записва в чата. Направи си профил и го впиши в „Запиши клиент“, за да се води твой.", [NAPRAVI_PROFIL, IVAILO]);
  }

  /** Сметка, ЕГН и пароли не се пишат в чата: казваме го веднага, каквото и да е питал. */
  function smetkaOtgovor(): Otgovor {
    return o("Банкова сметка, номер на карта, ЕГН и пароли не се пишат тук. Кога и къде да дадеш сметката си, ти казва Ивайло.", [
      imaTema("bankova-smetka") && kam("Как давам сметката си", "bankova-smetka"),
      imaTema("koga-plashtate") && kam("Кога получавам парите", "koga-plashtate"),
      IVAILO,
    ]);
  }

  function pozdrav(k: Kontekst, novi: NovOtgovor[] = []): Rezultat {
    const ime = k.ime?.trim();
    const zdravei = ime ? `Здравей, ${ime}!` : "Здравей!";
    const otIvailo = novi.flatMap((n) => [t(`Ивайло отговори на въпроса ти: „${n.vapros}“`), t(n.otgovor)]);
    const uvod = k.vlyazal
      ? `${zdravei} Напиши какво ти трябва или избери тема.`
      : `${zdravei} Аз съм помощникът на афилиейт програмата и отговарям с готови отговори. Напиши въпроса си или избери тема.`;
    const butoni = !k.vlyazal ? [NAPRAVI_PROFIL, ...barzi(BARZI_GOST)] : barzi((k.chisla?.klienti ?? 0) > 0 ? BARZI_S_KLIENTI : BARZI_NOV);
    return rezultat(KLUCH_POZDRAV, o([...otIvailo, uvod], butoni), { ...NACHALO, posledno: KLUCH_POZDRAV });
  }

  /** Бутоните на предишния отговор: на главния от тях казва „да“ човекът. */
  function predishniButoni(s: Sastoyanie, k: Kontekst): Buton[] {
    if (s.predlozheno && imaTema(s.predlozheno)) return [kam("", s.predlozheno, true)];
    if (s.posledno === KLUCH_POZDRAV) return pozdrav(k).butoni;
    if (s.posledno === KLUCH_DANNI) return danniOtgovor(k).butoni;
    const x = posledna(s);
    if (s.posledno === KLUCH_NERAZBRAN) return x && s.nerazbrani <= 2 ? kamove(x.otgovor(k, s, "")) : nerazbranOtgovor("", s.nerazbrani >= 2).butoni;
    const sega = (s.posledno && poKluch.get(s.posledno)) || undefined;
    if (!sega) return [];
    return (s.pak && sega.otgovorPak ? sega.otgovorPak(k, s, "") : sega.otgovor(k, s, "")).butoni;
  }

  function sledSaglasie(s: Sastoyanie, k: Kontekst): Rezultat | null {
    const butoni = predishniButoni(s, k);
    const b = butoni.find((y) => y.glaven);
    const zapazi = sledvashto(s, s.posledno, { nerazbrani: s.nerazbrani, pak: s.pak });
    if (!b) {
      // нямаше главен бутон: „да“ не казва кое, затова питаме с темите от същия отговор
      const izbor = s.posledno && s.posledno !== KLUCH_POZDRAV && posledna(s) ? butoni.filter((y) => y.kam && imaTema(y.kam)) : [];
      if (izbor.length === 0) return null;
      const menyu = s.posledno === "saobshtenia" || s.posledno === "postove";
      return rezultat("da", o(menyu ? "Кой от случаите е твоят?" : "Кое от тези?", izbor), zapazi);
    }
    const x = b.kam ? poKluch.get(b.kam) : undefined;
    if (x) return otTema(x, s, k);
    // Действието е на бутона: никого не местим без натискане. Последната тема остава, за да важи и второ „да“.
    if (b.deistvie) return rezultat("da", o(`Натисни бутона „${b.tekst}“.`, [b]), zapazi);
    return null;
  }

  /** Какво знаят правилата за нишката за този въпрос. */
  function razgovor(s: Sastoyanie, k: Kontekst, izpraven: string, red: Kandidat[], uveren: boolean): Razgovor {
    const L = posledna(s);
    const sk = skelet(izpraven);
    return {
      s: sk,
      c: yadro(sk),
      dumi: sk ? sk.split(" ").length : 0,
      L: L?.kluch ?? null,
      grupa: L?.grupa ?? null,
      sigurna: uveren && red.length > 0 ? temaNa(red[0]).kluch : null,
      sigurni: red.filter((q) => q.tochki >= SIGURNO).map((q) => temaNa(q).kluch),
      st: s,
      k,
      imaTema,
      otg: (kluch) => poKluch.get(kluch)?.otgovor(k, { ...s, posledno: null }, "") ?? null,
      etiket: (kluch) => poKluch.get(kluch)?.etiket ?? "",
    };
  }

  const grupaNa = (kluch: string): Grupa | null => poKluch.get(kluch)?.grupa ?? null;
  const zaBranshove = podgotveni.filter((x) => x.n.kluch.startsWith("bransh-"));
  const eBransh = (tekst: string): boolean => klasirai(tekst, zaBranshove).some((q) => q.tochki >= SIGURNO);
  const sZnak = (s: Sastoyanie, bezFirma: boolean): Sastoyanie => (!!s.bezFirma === bezFirma ? s : sledvashto(s, s.posledno, { predlozheno: s.predlozheno, pak: s.pak, nerazbrani: s.nerazbrani, bezFirma: bezFirma || undefined }));

  /** Поставена чернова на съобщение: проверяваме я, вместо да търсим тема по думите в нея. Чужд телефон или имейл в нея спира преди това. */
  function naChernova(napisano: string, s: Sastoyanie, k: Kontekst): Rezultat | null {
    const x = poKluch.get(KLUCH_PROVERKA);
    const zaProverka = napisano.slice(0, NAI_DALAG_ZA_KONTAKT);
    if (!x || imaSmetka(zaProverka) || imaEgn(zaProverka)) return null;
    const vapros = napisano.slice(0, NAI_DALAG_VAPROS);
    if (!izvadiChernova(vapros, s.posledno)) return null;
    return imaKontakt(zaProverka) ? rezultat(KLUCH_DANNI, danniOtgovor(k), sledvashto(s, KLUCH_DANNI)) : otTema(x, s, k, vapros, SIGURNO, [], true);
  }

  function otgovori(vhod: Vhod, s: Sastoyanie, k: Kontekst, dop: Dopalnenie[] = []): Rezultat {
    if ("kam" in vhod) {
      const x = poKluch.get(vhod.kam);
      if (!x) return nerazbran(s, k);
      const bezFirma = eObuchenie(x.kluch) || (!!s.bezFirma && !eZaFirmi(x.kluch, x.grupa));
      const r = otTema(x, sZnak(s, bezFirma), k);
      if (bezFirma) return s.bezFirma && eObshta(x.kluch) ? zaChovek(r, s, k, "") : zaPartnyora(r, k);
      // бутон към тема за фирми сваля знака: казваме го, за да не остане мълчаливо
      return s.bezFirma ? { ...r, blokove: [t("Това вече е за фирма:"), ...r.blokove] } : r;
    }
    const chernova = naChernova(vhod.tekst, s, k);
    if (chernova) return chernova;
    const tekst = izpravi(vhod.tekst.slice(0, NAI_DALAG_VAPROS));
    const sk = skelet(tekst);
    // след въпрос за своите пари голото „без фирма“ е отговорът на партньора за самия него
    const zaSebeSi = !s.bezFirma && SVOITE.has(posledna(s)?.grupa ?? "") && goloBezFirma(sk);
    const kazano = !zaSebeSi && kazvaBezFirma(sk);
    const s1 = sZnak(s, kazano || !!s.bezFirma);
    // ясната новина, че фирма няма: направо менюто за човек без фирма, вместо отговор за самия партньор
    const nyama = !zaSebeSi && yasnoBezFirma(sk) ? poHod({ kam: KLUCH_MENYU, uvod: "Щом няма фирма, важи това:", nachisto: true }, s1, k, "") : null;
    if (nyama) return nyama;
    // свободният текст не сваля знака: и ясното „има фирма“ минава с бутона
    if (s.bezFirma && !kazano && kazvaFirma(tekst)) return potvardiFirma(s1);
    const r0 = naTekst(vhod.tekst, s1, k, dop);
    // партньор без фирма пита как му плащаме: „без фирма“ в изречението не го прави въпрос за обучението
    const svoe = !s1.bezFirma && eObuchenie(r0.tema) && svoitePariBezFirma(sk) ? poHod({ kam: KLUCH_SVOE_PLASHTANE, nachisto: true }, s1, k, "") : null;
    const r = svoe ?? r0;
    if (!s1.bezFirma) {
      const vdignat = r.tema.startsWith("obuchenie-") || (eObuchenie(r.tema) && (kazano || !namekvaFirma(tekst, eBransh)));
      return { ...r, butoni: vdignat ? bezBranshove(r.butoni) : r.butoni, sastoyanie: sZnak(r.sastoyanie, vdignat) };
    }
    const zaNego = zaChovek(r, s1, k, tekst);
    // още сме при човека без фирма, а изречението споменава фирма или бранш: не гадаем, подсказваме бутона
    if (!namekvaFirma(tekst, eBransh) || (zaNego.razbran && eZaPartnyora(zaNego.tema, grupaNa(zaNego.tema)))) return zaNego;
    // знакът се вдигна сега от „няма фирма“, а изречението назовава и фирма или бранш: показваме пътя към фирмите
    if (!s.bezFirma) return sNamek(zaNego, "Разбрах го като въпрос за човек без фирма. Ако питаш за фирма, натисни „Питам за фирма“.");
    return !zaNego.razbran || S_NAMEK.has(zaNego.tema) || kazvaSvoyBiznes(sk) ? sNamek(zaNego) : zaNego;
  }

  /** „Има фирма“ в свободен текст може да е фирмата на шефа или на родителите: към отговорите за фирми се минава с бутона. */
  const potvardiFirma = (s: Sastoyanie): Rezultat => {
    const menyu = poKluch.get(KLUCH_MENYU);
    const butoni = [{ ...kam("Питам за фирма", KLUCH_FIRMA), glaven: true }, ...(menyu ? [kam(menyu.etiket, menyu.kluch)] : [])];
    const tekst = "Ако вече питаш за фирма, натисни „Питам за фирма“ и минаваме на отговорите за фирми. Дотогава отговарям за човек без фирма.";
    return rezultat(posledna(s)?.kluch ?? KLUCH_MENYU, o(tekst, butoni), sledvashto(s, s.posledno), SIGURNO);
  };

  /** Бутонът „Питам за фирма“ е пръв навсякъде, където отклоняваме въпрос за фирми. */
  const sFirma = (butoni: Buton[]): Buton[] => [kam("Питам за фирма", KLUCH_FIRMA), ...butoni.filter((b) => b.kam !== KLUCH_FIRMA)];
  const sNamek = (r: Rezultat, uvod = "Още говорим за човек без фирма. Ако питаш за фирма, натисни „Питам за фирма“."): Rezultat => ({
    ...r,
    blokove: [t(uvod), ...r.blokove],
    butoni: sFirma(r.butoni),
  });
  /** Отговор на Ивайло от базата с цена или демо, излязъл в разговор за човек без фирма: казваме за кого е. */
  const dopZaFirmi = (r: Rezultat): Rezultat => {
    const menyu = poKluch.get(KLUCH_MENYU);
    const uvod = t("Това е за фирми. За човек без фирма е само безплатната консултация за AI обучение.");
    return { ...r, blokove: [uvod, ...r.blokove], butoni: menyu ? [kam(menyu.etiket, menyu.kluch), ...r.butoni] : r.butoni };
  };

  /** Тема за самия партньор при вдигнат знак: същият отговор, без готовите текстове и бутоните за фирми. */
  const zaPartnyora = (r: Rezultat, k: Kontekst): Rezultat =>
    eZaPartnyora(r.tema, grupaNa(r.tema)) ? { ...r, ...bezTekstaZaFirmi(r.tema, r, k, grupaNa) } : r;

  /** Говорим за човек без фирма: отговорът за фирми се сменя с този за обучението. */
  function zaChovek(otg: Rezultat, s: Sastoyanie, k: Kontekst, tekst: string): Rezultat {
    const r = { ...otg, butoni: bezBranshove(otg.butoni) };
    if (!r.razbran) {
      const butoni = r.butoni.filter((b) => !b.kam || !vmestoZaFirmi(b.kam, grupaNa(b.kam), [], "", "pari"));
      const menyu = poKluch.get(KLUCH_MENYU);
      return { ...r, butoni: menyu && !butoni.some((b) => b.kam === KLUCH_MENYU) ? [kam(menyu.etiket, menyu.kluch), ...butoni] : butoni };
    }
    const drugo = vmestoZaFirmi(r.tema, grupaNa(r.tema), r.blokove, tekst, posledna(s)?.grupa ?? null);
    const x = drugo ? poKluch.get(drugo) : undefined;
    if (!x) return r.tema === KLUCH_DOPALNENIE && obeshtavaNeshto(r.blokove) ? dopZaFirmi(r) : zaPartnyora(r, k);
    const novo = otTema(x, s, k, "", SIGURNO, [], true);
    return x.kluch === KLUCH_MENYU ? { ...novo, blokove: [t("Това важи за фирми. За човек без фирма върви така:"), ...novo.blokove], butoni: sFirma(novo.butoni) } : novo;
  }

  function naTekst(napisano: string, s: Sastoyanie, k: Kontekst, dop: Dopalnenie[]): Rezultat {
    const zaProverka = napisano.slice(0, NAI_DALAG_ZA_KONTAKT);
    if (imaSmetka(zaProverka) || imaEgn(zaProverka)) return rezultat(KLUCH_DANNI, smetkaOtgovor(), sledvashto(s, s.posledno, { pak: s.pak }));

    if (samoLink(zaProverka)) return nerazbran(s, k);
    // „??“, „еми“, „друго“ без разговор преди това: показваме какво можем, вместо „това не го знам“
    const menyu = poKluch.get("kakvo-mozhesh");
    if (menyu && !posledna(s) && eShum(zaProverka)) return otTema(menyu, s, k);

    const sKontakt = imaKontakt(zaProverka);
    const ryazan = napisano.slice(0, NAI_DALAG_VAPROS);
    // номерът и имейлът не участват в разпознаването
    const tekst = emodzhi(sKontakt ? bezKontakti(ryazan) : ryazan);
    const izpraven = izpravi(tekst);
    // темите четат въпроса в същия вид, в който го познаваме („dai primer“)
    const vapros = izpravi(ryazan);
    const { red, uveren } = preceni(podredi(klasirai(izpraven, podgotveni), izpraven, temaNa), izpraven);
    const parvi = red.length > 0 ? temaNa(red[0]) : null;
    const sigurno = red.length > 0 && red[0].tochki >= SIGURNO;

    if (sKontakt && !(sigurno && parvi?.tezhest === 3 && parvi.kluch !== KLUCH_ZAPISVANE)) {
      const otg = danniOtgovor(k);
      const vtori = red.filter((q) => q.tochki >= SIGURNO).map(temaNa).filter((x) => x.grupa !== null && x.kluch !== KLUCH_ZAPISVANE).slice(0, NAI_MNOGO_VTORI);
      return rezultat(KLUCH_DANNI, { blokove: otg.blokove, butoni: sVtori(otg.butoni, vtori) }, sledvashto(s, KLUCH_DANNI));
    }

    const saglasie = !!parvi?.saglasie && uveren;
    const otDopalnenie = (d: Dopalnenie): Rezultat => rezultat(KLUCH_DOPALNENIE, o(d.otgovor, [IVAILO]), sledvashto(s, KLUCH_DOPALNENIE), SIGURNO);
    // Точно този въпрос Ивайло вече е отговорил: неговият отговор е пред нашата тема.
    const tochno = saglasie ? null : tochnoDopalnenie(tekst, dop);
    if (tochno) return otDopalnenie(tochno);

    const v = razgovor(s, k, izpraven, red, uveren);
    const zaPari = v.grupa === "pari";
    if (!saglasie || parvi?.kluch === KLUCH_NE) {
      const poIme = () => klientPoIme(v.c, k, s, v.grupa === "klienti" || zaPari, poKluch.get(KLUCH_MOITE));
      const otKlient = (klient: Otgovor) => rezultat(KLUCH_MOITE, klient, sledvashto(s, KLUCH_MOITE, { temaPredi: KLUCH_MOITE }), SIGURNO);
      // в нишката за човек без фирма „Салон Пример“ е клиент на партньора, а не думата „салон“
      const predi = s.bezFirma ? poIme() : null;
      if (predi) return otKlient(predi);
      const h = izrichni(v);
      const poPravilo = h && poHod(h, s, k, vapros);
      if (poPravilo) return poPravilo;
      const klient = s.bezFirma ? null : poIme();
      if (klient) return otKlient(klient);
      const smetka = poKluch.get(KLUCH_SMETKA);
      const natatak = smetka && zaPari ? prodalzhiSmetka(v.c, s.smetka) : null;
      if (smetka && natatak) return otTema(smetka, s, k, natatak, SIGURNO);
    }

    if (izvan(izpraven, v.sigurna)) return otTema(poKluch.get("drugo")!, s, k, vapros, SIGURNO);

    if (parvi && uveren) {
      if (parvi.saglasie && parvi.kluch !== KLUCH_NE) {
        const sled = sledSaglasie(s, k);
        if (sled) return sled;
      }
      return otTema(parvi, s, k, vapros, red[0].tochki, red);
    }

    // „5000 лв“, „а от 3900“: само числа, значи сметка
    const smetka = poKluch.get(KLUCH_SMETKA);
    if (smetka && (eGolaSuma(tekst, zaPari) || (zaPari && osobenaSmetka(k, vapros)))) return otTema(smetka, s, k, vapros, SIGURNO);

    const h = kratki(v);
    const kratko = h && poHod(h, s, k, vapros);
    if (kratko) return kratko;

    // Отговорът на Ивайло на същия въпрос е пред нашето „за това ли питаш“.
    const d = nameriDopalnenie(tekst, dop);
    if (d) return otDopalnenie(d);

    if (!parvi) return nerazbran(s, k, tekst);
    if (red.every((q) => temaNa(q).grupa === null)) {
      // „здравй“: няма смисъл да питаме „за това ли питаш“ за любезност. Скрита тема с истински отговор иска сигурност.
      return parvi.tezhest === 0 ? otTema(parvi, s, k, vapros, red[0].tochki) : nerazbran(s, k, tekst);
    }
    return nesiguren(red, s, tekst);
  }

  const vsichkiTemi: { grupa: Grupa; ime: string; temi: Predlozhenie[] }[] = (Object.keys(GRUPI) as Grupa[])
    .map((grupa) => ({ grupa, ime: GRUPI[grupa], temi: chestiteParvi(temi.filter((x) => x.grupa === grupa)).map(predlozhenie) }))
    .filter((g) => g.temi.length > 0);

  return { otgovori, pozdrav, predlozhi, vsichkiTemi, temaPoKluch: (kluch: string): Tema | undefined => poKluch.get(kluch) };
}

export type Pomoshtnik = ReturnType<typeof napraviPomoshtnik>;
