import { describe, expect, it } from "vitest";
import { BAZA } from "../baza";
import { napraviDvigatel } from "../dvigatel";
import { stariTablici } from "../stari-tablici";
import { blizki } from "./blizki";

const { podgotveni, poKluch, razbor } = napraviDvigatel(BAZA);

describe("blizki", () => {
  it.each([["цнеа", "ceni"], ["колко е цнеа", "ceni"], ["рклеми", "reklami"], ["мазагин", "magazin"], ["cnea", "ceni"]])("„%s“ е близо до %s, а ядрото не го познава", (tekst, kluch) => {
    expect(razbor({ tekst }).red).toEqual([]);
    const b = blizki(tekst, podgotveni);
    expect(b[0].kluch).toBe(kluch);
    expect(b[0].tochki).toBeGreaterThan(0);
    expect(b[0].tochki).toBeLessThan(0.7);
    expect(b[0].zabraneno).toBeUndefined();
  });

  it.each(["сперте", "изтрите ми", "sperte", "запшиете ме"])("„%s“: най-близкото е забранено и друго не се предлага", (tekst) => {
    const b = blizki(tekst, podgotveni);
    expect(b).toHaveLength(1);
    expect(b[0].zabraneno).toBe(true);
  });

  it("никога не предлага действие, отказ, любезност или обида", () => {
    const s = stariTablici();
    for (const [tekst] of [...s.ochakvano, ...s.neE, ...s.vsePak]) {
      for (const b of blizki(tekst, podgotveni)) {
        if (b.zabraneno) continue;
        const n = poKluch.get(b.kluch)!.n;
        expect([1, 2], `${tekst} → ${b.kluch}`).toContain(n.tezhest);
        expect(n.spri || n.bezForma || n.kluch === "obida" || n.kluch === "en", `${tekst} → ${b.kluch}`).toBeFalsy();
      }
    }
    // минава всички таблици: при натоварена машина не стига за 5 s
  }, 60_000);

  it("извън темата: до три попадения", () => {
    const hvanati = stariTablici().izvan.flatMap((t) => blizki(t, podgotveni).map((b) => `${t} → ${b.kluch}`));
    // Днес няма нито едно. Появи ли се, изброява се тук: най-много три.
    expect(hvanati).toEqual([]);
  });

  it("празно, дълго и отречено съобщение не се гадаят", () => {
    for (const t of ["", "???", "не ми трябват рклеми", "вчера ходих до морето и после видях една рклема на пътя"]) expect(blizki(t, podgotveni)).toEqual([]);
  });

  it("връща най-много колкото е поискано", () => {
    expect(blizki("цнеа рклеми", podgotveni)).toHaveLength(2);
    expect(blizki("цнеа рклеми", podgotveni, 1)).toHaveLength(1);
  });
});
