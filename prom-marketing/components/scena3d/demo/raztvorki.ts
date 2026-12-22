/* Коя диорама стои на страниците, които делят един общ шаблон. */
import type { ImeTema } from "./spisak";

/** /demo/bni/<slug>: темата следва бранша от страницата. */
export const TEMA_BNI: Record<string, ImeTema> = {
  "remax-paunov": "obyavi",
  kreditland: "konsult",
  tirlin: "stroezh",
  europimel: "mesarnica",
  mebex: "mebeli",
  "led-market": "led",
  "design-side": "apartament",
  "winners-group": "zastrahovka",
  bulnorm: "medicina",
  "nrj-soft": "parking",
  "elektrohold-albena": "elektro",
  slot: "kompyutri",
  garita: "schetovodstvo",
  metamorfozi: "konsult",
  "advokat-aleksandrova": "advokat",
  "media-design": "tabeli",
  "right-pack": "pechat",
  oltrans: "dokumenti",
  "nag-97": "zastrahovka",
  "csc-nadzor": "stroezh",
  "navi-2011": "vik",
  poaranta: "studio",
  "krassi-beauty": "salon",
};

/** /demo/firma: темата следва избрания бранш. */
export const TEMA_FIRMA = { schetovodstvo: "schetovodstvo", magazin: "shop", advokat: "advokat" } as const satisfies Record<string, ImeTema>;

/** Браншовите демота с общ шаблон (app/demo/vertical-demo.tsx). */
export const TEMA_BRANSH = {
  b2b: "b2b", shop: "shop", influencer: "studio", hotel: "recepcia", proizvodstvo: "proizvodstvo",
  schetovodstvo: "schetovodstvo", reciklirane: "reciklirane", transport: "transport", dokumenti: "dokumenti", ohrana: "ohrana",
} as const satisfies Record<string, ImeTema>;
