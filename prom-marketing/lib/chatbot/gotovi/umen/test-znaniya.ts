/* Празните знания: само за тестове. С тях обвивката няма нито теми, нито клетки, нито водач. */

import type { Znaniya } from "./tipove";

export function prazniZnaniya(): Znaniya {
  const prazno = { usluga: "", mnogo: "", malko: "" };
  return {
    temi: {},
    aspektOt: {},
    aspekti: {},
    bolki: {},
    stranici: [],
    vodach: {
      v1: { tekst: "", butoni: [] },
      v2: { tekst: "", butoni: [] },
      v3: { tekst: "", butoni: [] },
      preporaka: { telefon: prazno, saobshteniya: prazno, oferti: prazno, reklama: prazno },
      zaBransh: {},
    },
    tekstove: {
      utochniNyakolko: "", povtor: "", popravka: "", drugo: { otgovor: "", butoni: [] }, drugoButon: "", tarsene: "", kamVaprosite: "", udobnoVreme: "", kanal: "",
      vodachButon: { tekst: "", kam: "koe-e-za-men" }, vodachVhod: { pozdrav: 0, nerazbran: 1 },
    },
    poChas: {},
    zakachki: [],
  };
}
