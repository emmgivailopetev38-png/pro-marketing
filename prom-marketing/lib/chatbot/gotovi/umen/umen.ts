/* ---------------------------------------------------------------------------
   Обвивката около двигателя: същият вход, но с памет за темата и с повече пътища,
   преди да каже „не разбрах“. Чиста функция: без мрежа, без часовник, без случайност.

   Редът на стъпките е законът: тихо → бутон → отказ и контакт → действие → слоевете.
   Слоевете (стъпки 5–11) са в sloeve.ts: до тях се стига само когато законът мълчи.
--------------------------------------------------------------------------- */

import type { Dvigatel, Razbor } from "../dvigatel";
import { SIGURNO } from "../razpoznai";
import { NACHALO, type Buton, type Rezultat, type Sastoyanie, type Vhod, type ZaFormata } from "../tipove";
import { blizki } from "./blizki";
import { BEZ_IZBORA, otSloenKluch, pametSledButon } from "./buton";
import { chistiZnaniya } from "./chisti";
import { vRabotnoVreme } from "./chas";
import { chasti } from "./dve";
import { butoniNaDve } from "./dve-otgovor";
import { izvadiIme, izvadiKanal, izvadiKoga, kogaTekst } from "./ime-koga";
import { K_KOE_E_ZA_MEN } from "./kluchove";
import { nameriNaucheno } from "./naucheno";
import { bezSloeve, sledvashto, zaYadroto } from "./sastoyanie";
import { napraviSloeve, sVodach } from "./sloeve";
import { napraviTarsachka } from "./tarsene";
import type { Obyasnenie, Otgovor2, Sreda, Umen, Znaniya } from "./tipove";
import { eOtkazvasht, otkazDoKontakta, sOstataka, yadroZa, zakonZa } from "./zakon";

/** Толкова кандидати влизат в дневника. */
const NAI_KAND = 3;

/** За дневника: първите в класирането. */
function kandidatite({ red }: Razbor): Pick<Rezultat, "kand"> {
  const kand = red.slice(0, NAI_KAND).map((k) => ({ kluch: k.p.n.kluch, tochki: k.tochki }));
  return kand.length > 0 ? { kand } : {};
}

/** Името, удобното време и каналът от текста без номерата. Празно, ако няма нищо. */
function zaFormata({ tekst }: Razbor): Pick<Rezultat, "zaFormata"> {
  const ime = izvadiIme(tekst);
  const koga = izvadiKoga(tekst);
  const kanal = izvadiKanal(tekst);
  const f: ZaFormata = { ...(ime ? { ime } : {}), ...(koga ? { koga: kogaTekst(koga) } : {}), ...(kanal ? { kanal } : {}) };
  return Object.keys(f).length > 0 ? { zaFormata: f } : {};
}

export function napraviUmen(yadro: Dvigatel, znaniya: Znaniya): Umen {
  const z = chistiZnaniya(yadro, znaniya);
  const tarsi = napraviTarsachka(z.stranici);
  const butoniNa = (kluch: string, s: Sastoyanie): Buton[] =>
    (yadro.poKluch.get(kluch)?.n.butoni ?? otSloenKluch(kluch, s, yadro, z)?.butoni ?? butoniNaDve(kluch, yadro, z)) ?? [];
  const sloeve = napraviSloeve(yadro, z, { tarsi, butoniNa });

  /** Стъпка 1. Натиснатото е ясно: нито законът за текста, нито повторът се гледат. */
  function otButon(kam: string, s: Sastoyanie, y: Rezultat): Rezultat {
    if (y.spri || y.bezForma) return { ...y, sastoyanie: bezSloeve(y.sastoyanie), pat: "buton" };
    if (!yadro.poKluch.has(kam) || kam === K_KOE_E_ZA_MEN) {
      const sloen = otSloenKluch(kam, s, yadro, z);
      if (sloen) return { ...sloen, pat: kam === K_KOE_E_ZA_MEN ? "vodach" : "buton" };
    }
    return { ...y, sastoyanie: pametSledButon(kam, y, s, z), pat: "buton" };
  }

  /** Телефонът и часовете според това кога е сега. Само текстът, и то на обикновения отговор. */
  function poChas(o: Rezultat, { sega }: Sreda): Rezultat {
    const v = sega && Object.prototype.hasOwnProperty.call(z.poChas, o.namerenie) ? z.poChas[o.namerenie] : undefined;
    if (!sega || !v || o.pat === "tiho" || o.pat === "zakon" || o.tekst !== yadro.poKluch.get(o.namerenie)?.n.otgovor) return o;
    return { ...o, tekst: vRabotnoVreme(sega) ? v.v : v.izvan };
  }

  function reshi(vhod: Vhod, s: Sastoyanie = NACHALO, sreda: Sreda = {}): Otgovor2 {
    const o = poStapki(vhod, s, sreda);
    return { yadro: o.yadro, pokazano: poChas(o.pokazano, sreda) };
  }

  function poStapki(vhod: Vhod, s: Sastoyanie, sreda: Sreda): Otgovor2 {
    // 2. Разборът на ядрото; оттам е и `yadroZa`, за да не се класира два пъти
    const r = yadro.razbor(vhod, zaYadroto(s));
    const y = sOstataka(yadro, vhod, s, r.rezultat);
    // 0. Вече е отказал: ядрото, и за бутон
    if (sreda.tiho) return { yadro: y, pokazano: { ...y, pat: "tiho" } };
    // 1. Бутон
    if ("kam" in vhod) return { yadro: y, pokazano: otButon(vhod.kam, s, y) };

    const zak = zakonZa(y, r, { surov: vhod.tekst, podgotveni: yadro.podgotveni });

    // 3. и 3б. Законът
    if (eOtkazvasht(zak) || (zak === "kontakt" && otkazDoKontakta(r, vhod.tekst))) {
      return { yadro: y, pokazano: { ...y, sastoyanie: bezSloeve(y.sastoyanie), pat: "zakon" } };
    }
    const osnova: Sastoyanie = { ...s, ...zaYadroto(y.sastoyanie) };
    if (zak === "kontakt") {
      // темата остава, колкото е била стара: номерът не е смяна на темата
      const sastoyanie = sledvashto(osnova, { ...BEZ_IZBORA, temaNa: s.temaNa });
      return { yadro: y, pokazano: { ...y, sastoyanie, pat: "zakon", ...kandidatite(r), ...zaFormata(r) } };
    }

    // 4. Действие (тежест 3, и плахо) или сигурен отказ на друго място в класирането
    if (zak !== null) {
      return { yadro: y, pokazano: { ...y, sastoyanie: sledvashto(osnova, BEZ_IZBORA), pat: "yadro", ...kandidatite(r), ...zaFormata(r) } };
    }

    // 5–11. Слоевете
    return { yadro: y, pokazano: { ...sloeve({ surov: vhod.tekst, r, y, s }), ...kandidatite(r), ...zaFormata(r) } };
  }

  function otgovori(vhod: Vhod, s?: Sastoyanie, sreda?: Sreda): Rezultat {
    return reshi(vhod, s, sreda).pokazano;
  }

  function obyasni(vhod: Vhod, s: Sastoyanie = NACHALO, sreda: Sreda = {}): Obyasnenie {
    const o = reshi(vhod, s, sreda);
    const r = yadro.razbor(vhod, zaYadroto(s));
    const naucheno = r.tekst ? nameriNaucheno(r.tekst, sreda.naucheni ?? []) : null;
    return {
      rezultat: o.pokazano,
      yadro: o.yadro,
      zakon: sreda.tiho ? "tiho" : zakonZa(o.yadro, r, { surov: "tekst" in vhod ? vhod.tekst : "", podgotveni: yadro.podgotveni }),
      tekst: r.tekst,
      kandidati: r.red.map(({ p, tochki }) => ({ kluch: p.n.kluch, etiket: p.n.etiket, tezhest: p.n.tezhest, tochki, siguren: tochki >= SIGURNO })),
      blizki: r.tekst ? blizki(r.tekst, yadro.podgotveni).map((b) => ({ kluch: b.kluch, tochki: b.tochki })) : [],
      stranici: r.tekst ? tarsi(r.tekst) : [],
      naucheno: naucheno ? { id: naucheno.n.id, pravilo: naucheno.pravilo } : null,
      chasti: r.tekst ? chasti(r.tekst) : [],
    };
  }

  return {
    yadroZa: (vhod, s = NACHALO) => yadroZa(yadro, vhod, s),
    reshi,
    otgovori,
    obyasni,
    pozdravZa: () => ({ ...yadro.pozdrav, butoni: sVodach(yadro.pozdrav.butoni, "pozdrav", yadro, z), sastoyanie: { ...NACHALO } }),
    butoniNa,
    kluchove: yadro.kluchove,
  };
}
