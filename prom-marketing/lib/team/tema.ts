/**
 * Изгледът на /ekip — чисто правило, без база и без React.
 *
 * „svetla“ = светлата тема по модела на GoHighLevel (app/ekip/ekip-ghl.css),
 * „tamna“ = старият тъмен изглед. Изборът на човека стои в бисквитката
 * `ekip_tema`; без бисквитка важи подразбирането `TEMA_PO_PODRAZBIRANE`.
 */
export type Tema = "svetla" | "tamna";

export const TEMA_COOKIE = "ekip_tema";

/** Какво вижда човек, който още не е избирал. */
export const TEMA_PO_PODRAZBIRANE: Tema = "svetla";

/** Стойността на бисквитката → изгледът. Всичко непознато пада на подразбирането. */
export function temaOt(cookie: string | null | undefined, poPodrazbirane: Tema = TEMA_PO_PODRAZBIRANE): Tema {
  if (cookie === "svetla" || cookie === "tamna") return cookie;
  return poPodrazbirane;
}

/** Другият изглед — за бутона „Изглед“. */
export function drugataTema(t: Tema): Tema {
  return t === "svetla" ? "tamna" : "svetla";
}
