"use client";

import { useCallback, useState } from "react";
import { OTKAZ, type ChipId, type DenId, type EkranId, type SalonId } from "./danni";
import { klientTekst } from "./chat";
import {
  klyuch, nachalenGrafik, otKlyuch, planirai, salonNaMajstor, usluga4,
  type Grafik, type Plan, type Ton,
} from "./sastoyanie";

export type Sveti =
  | { tip: "chas"; key: string; kak: "nov" | "svoboden" }
  | { tip: "salon"; id: SalonId }
  | { tip: "predadeno" }
  | null;

/* Цялото състояние на демото на едно място. Екраните го четат оттук,
   затова нов час в рецепциониста се вижда в графика, листа и отчета. */
export function useGrit() {
  const [ekran, setEkran] = useState<EkranId>("nachalo");
  const [vidyani, setVidyani] = useState<EkranId[]>(["nachalo"]);
  const [grafik, setGrafik] = useState<Grafik>(nachalenGrafik);
  const [sveti, setSveti] = useState<Sveti>(null);
  const [pogled, setPogled] = useState<{ salon: SalonId; den: DenId }>({ salon: "dunav", den: "sry" });
  const [ton, setTon] = useState<Ton>("ti");
  const [chat, setChat] = useState<Plan | null>(null);
  const [plans, setPlans] = useState<Partial<Record<ChipId, Plan>>>({});
  const [predadeni, setPredadeni] = useState<string[]>([]);
  const [izchakvane, setIzchakvane] = useState<0 | 1 | 2>(0);
  const [izprateni, setIzprateni] = useState<string[]>([]);
  const [otzivi, setOtzivi] = useState<Record<string, 0 | 1 | 2>>({});

  const otvori = useCallback((e: EkranId) => {
    setEkran(e);
    setVidyani((v) => (v.includes(e) ? v : [...v, e]));
  }, []);

  const natisni = (chip: ChipId): Plan => {
    const plan = plans[chip] ?? planirai(chip, grafik);
    setPlans((p) => ({ ...p, [chip]: plan }));
    setChat(plan);
    setSveti(null);
    if (chip === "nasko") setPogled({ salon: "dunav", den: "sry" });
    if (chip === "kombo" || chip === "citypark") setPogled({ salon: "citypark", den: "sry" });
    return plan;
  };

  /* Вика се, когато отговорът е изписан (или „Покажи края“). Не записва два пъти. */
  const zavarshi = (plan: Plan) => {
    if ((plan.chip === "nasko" || plan.chip === "kombo") && plan.slot) {
      const s = plan.slot;
      const key = klyuch(s.den, s.majstor, s.chas);
      setGrafik((g) =>
        g[key] ? g : { ...g, [key]: { klient: "Клиент от Instagram", usluga: usluga4(plan.chip), kak: "ai" } },
      );
      setPogled({ salon: salonNaMajstor(s.majstor).id, den: s.den });
      setSveti({ tip: "chas", key, kak: "nov" });
    } else if (plan.chip === "citypark") {
      setPogled({ salon: "citypark", den: "sry" });
      setSveti({ tip: "salon", id: "citypark" });
    } else if (plan.chip === "dete") {
      const t = klientTekst(plan);
      setPredadeni((p) => (p.includes(t) ? p : [...p, t]));
      setSveti({ tip: "predadeno" });
    }
  };

  const keyOtkaz = klyuch(OTKAZ.den, OTKAZ.majstor, OTKAZ.chas);
  const otkaz = () => {
    setGrafik((g) => {
      const n = { ...g };
      delete n[keyOtkaz];
      return n;
    });
    setIzchakvane(1);
    setPogled({ salon: "citypark", den: OTKAZ.den });
    setSveti({ tip: "chas", key: keyOtkaz, kak: "svoboden" });
  };
  const otgovoriMartin = () => {
    setGrafik((g) => ({ ...g, [keyOtkaz]: { klient: OTKAZ.klient, usluga: "mazhko", kak: "izchakvane" } }));
    setIzchakvane(2);
    setSveti({ tip: "chas", key: keyOtkaz, kak: "nov" });
  };
  const osvobodi = (key: string) => {
    setGrafik((g) => {
      const n = { ...g };
      delete n[key];
      return n;
    });
    const s = otKlyuch(key);
    setPogled({ salon: salonNaMajstor(s.majstor).id, den: s.den });
    setSveti({ tip: "chas", key, kak: "svoboden" });
  };
  const izprati = (id: string) => setIzprateni((l) => (l.includes(id) ? l : [...l, id]));
  const stanaOtziv = (id: string, st: 0 | 1 | 2) => setOtzivi((o) => ({ ...o, [id]: st }));

  const aiChasove = Object.values(grafik).filter((z) => z.kak === "ai" || z.kak === "izchakvane").length;

  return {
    ekran, vidyani, otvori, grafik, sveti, pogled, setPogled, ton, setTon, chat, natisni, zavarshi,
    predadeni, izchakvane, otkaz, otgovoriMartin, osvobodi, izprateni, izprati, otzivi, stanaOtziv,
    aiChasove, keyOtkaz,
  };
}
export type Grit = ReturnType<typeof useGrit>;
