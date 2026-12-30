/* Кратките продължения, които сами не значат нищо: „а после“, „кога“, „на части ли“, „защо 12“.
   Думата се чете според последната тема. Няма ли ред тук, помощникът пита „още за … ли питаш“. */

import { evro, KOMISIONA, KOMISIONA_POVISHENA, komisiona, MIN_CENA, PODDRAZHKA_MESECHNO, PRAG_POVISHENA } from "@/lib/site/targovci";
import { IVAILO, kam, o } from "./blokove";
import { eBransh, ePost, eProdukt, eSaob, eVazrazhenie, kamove, vKavichki, type Hod, type Pravilo, type Razgovor } from "./prodalzhenie-obshto";

const pr = (x: number): string => `${Math.round(x * 100)} %`;
const PO_KLIENT = ["klient-pita-cena", "koi-paket", "paket-start", "paket-marketing"];
const SLED_ZAPIS = ["zapishi-klient", "kakvo-vpisvam", "klient-kaza-da", "moyat-link", "link-sreshta", "link-za-chas", "zapishi-sreshta", "chiy-e-klientat", "link-ne-raboti", "drugo-ustroistvo", "kak-raboti", "zapisal-si-chas", "klikove"];
const PREDI_ZAPIS = ["kade-tarsya", "kanali", "podhodyashti-firmi", "kak-zapochvam", "vapros-ili-link", "samo-pisane", "parvi-stapki", "videa-otzivi", "demota"];

/** „А после“: следващата стъпка от мястото, на което сме. */
function sledva({ L, k, grupa }: Razgovor): string | null {
  if (!L) return null;
  if (L === "registracia") return "parvi-stapki";
  if (L === "devetdeset-dni") return "devetdeset-dni";
  if (L === "sled-zapisa") return "kakvo-sled-sdelkata";
  if (L === "kakvo-sled-sdelkata") return "koga-plashtate";
  if (SLED_ZAPIS.includes(L) || eSaob(L) || L === "imeil") return "sled-zapisa";
  if (PREDI_ZAPIS.includes(L)) return k.vlyazal ? "zapishi-klient" : "sled-zapisa";
  if (ePost(L) || eBransh(L) || eVazrazhenie(L)) return "zapishi-klient";
  return grupa === "klienti" ? "sled-zapisa" : null;
}

const ZAPIS = ["zapishi-klient", "kakvo-vpisvam", "klient-kaza-da", "moite-klienti", "statusi", "sled-zapisa", "klient-ne-vdiga"];

type Red = [RegExp, (v: Razgovor) => string | null];
const KARTA: Red[] = [
  [/^(?:(?:i )?(?:posle|sled tova|sled nego|natatak)(?: kakvo(?: stava| sledva)?)?|kakvo (?:sledva|sled tova|posle|natatak)|sega kakvo|kakvo sega)$/, sledva],
  [/^koga(?: tochno| to4no| li)?$/, ({ L, grupa }) => (grupa === "pari" || L === "kakvo-sled-sdelkata" ? "koga-plashtate" : L && ZAPIS.includes(L) ? "koga-zvanite" : eSaob(L) || L === "imeil" ? "koga-da-pisha" : grupa === "klienti" ? "koga-zvanite" : null)],
  [/^koga (?:6te )?(?:(?:mu|i|go|ya) )*(?:6te )?(?:zvann?\w*|obad\w*)$/, ({ grupa }) => (grupa === "klienti" ? "koga-zvanite" : null)],
  [/^(?:moje li |moga li )?(?:da )?(?:go )?(?:smenya|promenya|redaktiram|popravya)(?: li)?(?: moje li)?$/, ({ L }) => (eSaob(L) || ePost(L) || L === "imeil" ? "promyana-tekst" : null)],
  [/^kak(?: to4no| stava(?: tova)?)?$/, ({ L, grupa }) => (grupa === "pari" ? "kak-plashtate" : L === "moyat-link" || L === "link-sreshta" || L === "link-za-chas" ? "kak-raboti-linkat" : eProdukt(L) ? "pr-kak-raboti" : null)],
  [/^(?:s )?faktura(?: li)?(?: ima li| trabva li| tryabva li| davate li)?$/, ({ L, grupa }) => (grupa === "pari" || L === "dogovor-partnyor" ? "kak-plashtate" : grupa === "razgovor" || grupa === "uslugi" ? "kp-dogovor-faktura" : null)],
  [/^(?:na (?:4asti|vnoski|2 4asti|dve 4asti)|razsro4eno)(?: li| moje li| stava li)?$/, ({ grupa }) => (grupa === "pari" ? "na-chasti-vrashtane" : grupa === "razgovor" || grupa === "uslugi" ? "plashtane-klient" : null)],
  [/^(?:tova )?(?:za )?(?:na mesec|mese4no(?:to)?|vseki mesec)(?: li(?: e)?)?$/, ({ L, grupa }) => (grupa === "pari" ? "mesechno" : (L && PO_KLIENT.includes(L)) || eVazrazhenie(L) || eProdukt(L) || eBransh(L) ? "kp-ednokratno" : null)],
  [/^realno(?: kolko)?$/, ({ L }) => (L === "kolko-moga" || L === "kolko-poluchavam" || L === "smetachka" ? "kolko-stavat-klienti" : null)],
  [/^ako kaje da$/, () => "klient-kaza-da"],
  [/^(?:v|vav|za) (?:facebook|feysbuk|fejsbuk|instagram|tiktok|linkedin)$/, ({ L }) => (ePost(L) || L === "kade-tarsya" || L === "kanali" || eSaob(L) ? "postove" : null)],
  [/^(?:nyakakva )?(?:koya ne znam )?(?:nyakakva )?(?:skladova|s4etovodna|nyakakva)(?: programa)?$/, ({ L }) => (L === "kp-ima-programa" ? "kp-vrazka-s-programa" : null)],
];

const ZA_12 = (): Hod => ({
  otg: o(
    [
      `От ${PRAG_POVISHENA}-ата ти затворена сделка нататък взимаш ${pr(KOMISIONA_POVISHENA)}. Първите ${PRAG_POVISHENA - 1} остават на ${pr(KOMISIONA)}.`,
      `Пример със сделка за ${evro(MIN_CENA)}: ${evro(komisiona(MIN_CENA))} и после ${evro(komisiona(MIN_CENA, KOMISIONA_POVISHENA))}.`,
    ],
    [kam("Сметни ми комисионната", "smetachka"), kam("Кога получавам парите", "koga-plashtate")],
  ),
  tema: "kolko-poluchavam",
});

const ZA_GODINA = (): Hod => ({
  otg: o(
    [
      "Зависи колко сделки се затворят, затова число за година не ти казвам. Ето как се смята:",
      `От всяка сделка взимаш ${pr(KOMISIONA)} веднъж. При поддръжка ${evro(PODDRAZHKA_MESECHNO)} на месец твоите са ${evro(komisiona(PODDRAZHKA_MESECHNO))} месечно от клиент, тоест ${evro(komisiona(PODDRAZHKA_MESECHNO) * 12)}, ако плаща 12 месеца.`,
    ],
    [kam("Сметни ми комисионната", "smetachka"), kam("Месечната комисионна", "mesechno"), kam("Колко стават клиенти", "kolko-stavat-klienti")],
  ),
  tema: "mesechno",
});

/** Само когато въпросът сам по себе си не е ясен. */
export const kratki: Pravilo = (v) => {
  const { c, L, grupa, imaTema } = v;
  if (/^za6to (?:12|dvanayset)\b/.test(c)) return ZA_12();
  if (grupa === "pari" && /(?:^| )(?:za|na) (?:edna )?godina(?: |$)|godi6no/.test(c)) return ZA_GODINA();
  if ((L === "kp-ima-programa" || L === "kp-vrazka-s-programa") && /(?:^| )(?:mahn?a|smenya|sprya|zarej\w*)(?: |$)/.test(c) && imaTema("ima-sistema")) return { kam: "ima-sistema" };
  for (const [re, kade] of KARTA) {
    if (!re.test(c)) continue;
    const kluch = kade(v);
    return kluch && imaTema(kluch) ? { kam: kluch } : null;
  }
  if (/^za6to(?: taka| tolkova| tova| li)?$/.test(c) && L) {
    const butoni = kamove(v.otg(L));
    if (butoni.length > 0) return { otg: o(`Кое от ${vKavichki(v.etiket(L))} да ти обясня?`, [...butoni, IVAILO]), tema: L };
  }
  return null;
};
