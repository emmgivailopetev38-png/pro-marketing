/* ---------------------------------------------------------------------------
   Обвивката около двигателя: същият вход, но с памет за темата и с повече пътища,
   преди да каже „не разбрах“. Чиста функция: без мрежа, без часовник, без случайност.

   Заготовка: `pokazano` е ядрото. П15а пише стъпки 0–4 (закона), П15б пише 5–11 (слоевете).
--------------------------------------------------------------------------- */

import type { Dvigatel } from "../dvigatel";
import { SIGURNO } from "../razpoznai";
import { NACHALO, type Buton, type Rezultat, type Sastoyanie, type Vhod } from "../tipove";
import { blizki } from "./blizki";
import { chasti } from "./dve";
import { nameriNaucheno } from "./naucheno";
import { zaYadroto } from "./sastoyanie";
import { napraviTarsachka } from "./tarsene";
import type { Obyasnenie, Otgovor2, Sreda, Umen, Znaniya } from "./tipove";
import { yadroZa, zakon } from "./zakon";

/** Толкова кандидати влизат в дневника. */
const NAI_KAND = 3;

export function napraviUmen(yadro: Dvigatel, z: Znaniya): Umen {
  const tarsi = napraviTarsachka(z.stranici);

  function reshi(vhod: Vhod, s: Sastoyanie = NACHALO, sreda: Sreda = {}): Otgovor2 {
    const y = yadroZa(yadro, vhod, s);
    if (sreda.tiho) return { yadro: y, pokazano: { ...y, pat: "tiho" } };
    const { red } = yadro.razbor(vhod, zaYadroto(s));
    const kand = red.slice(0, NAI_KAND).map((k) => ({ kluch: k.p.n.kluch, tochki: k.tochki }));
    return { yadro: y, pokazano: { ...y, pat: "yadro", ...(kand.length > 0 ? { kand } : {}) } };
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
      zakon: sreda.tiho ? "tiho" : zakon(r),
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
    pozdravZa: () => ({ ...yadro.pozdrav, sastoyanie: { ...NACHALO } }),
    butoniNa: (kluch): Buton[] => yadro.poKluch.get(kluch)?.n.butoni ?? [],
    kluchove: yadro.kluchove,
  };
}
