/** Малките графики на GPS, Комисионни и Афилиейти: по една лента на клиент или човек. */
import type { Lenta } from "@/components/admin/viz/Lenti";
import type { VizTablica } from "@/components/admin/viz/VizRamka";
import type { GpsDeviceRow } from "@/lib/crm/types";
import { broi, evro } from "@/lib/viz/format";
import { r2, sbor, suma } from "./obshto";

export type LentiViz = { zaglavie: string; pod: string; lenti: Lenta[]; tablica: VizTablica };

/* ---------- GPS: активните устройства по клиент ---------- */
type Ustroystvo = Pick<GpsDeviceRow, "contact_id" | "status" | "monthly_fee"> & { contact_name?: string | null };

export function gpsPark(devices: readonly Ustroystvo[], abonamenti: number): LentiViz & { taksa: number; aktivni: number } {
  const aktivni = devices.filter((d) => d.status === "active");
  const po = new Map<string, Ustroystvo[]>();
  for (const d of aktivni) po.set(d.contact_id ?? "", [...(po.get(d.contact_id ?? "") ?? []), d]);
  const klienti = [...po.entries()]
    .map(([id, v]) => ({ id, ime: id ? (v[0].contact_name ?? "клиент") : "без клиент", n: v.length, taksa: sbor(v, (d) => suma(d.monthly_fee)), bez: v.filter((d) => suma(d.monthly_fee) <= 0).length }))
    .sort((a, b) => b.n - a.n || b.taksa - a.taksa);
  const taksa = sbor(aktivni, (d) => suma(d.monthly_fee));
  const bez = klienti.reduce((a, k) => a + k.bez, 0);
  const sKlient = klienti.filter((k) => k.id).length;
  return {
    taksa,
    aktivni: aktivni.length,
    zaglavie: aktivni.length ? `${broi(aktivni.length, "активно устройство", "активни устройства")} при ${broi(sKlient, "клиент", "клиента")}, ${evro(taksa)} на месец` : "Няма активни устройства",
    pod: [
      "Лентата е броят устройства, вдясно е месечната им такса.",
      abonamenti > 0 ? `GPS абонаментите за ${evro(abonamenti)} са отделно.` : "",
      bez ? `${broi(bez, "активно устройство е", "активни устройства са")} без записана такса.` : "",
    ].filter(Boolean).join(" "),
    lenti: klienti.slice(0, 40).map((k) => ({ ime: k.ime, stoinost: k.n, vtora: evro(k.taksa), href: k.id ? `/admin/clients/${k.id}` : undefined })),
    tablica: { kolony: ["Клиент", "Устройства", "Такса на месец"], redove: [...klienti.map((k) => [k.ime, k.n, evro(k.taksa, 2)]), ["Общо", aktivni.length, evro(taksa, 2)]] },
  };
}

/* ---------- Комисионни: кой чака пари ---------- */
type Chovek = { id: string; name: string; totals: { due: number; approved: number; paid: number } };

export function komisionniPoHora(aktivni: readonly Chovek[], vsichko: Chovek["totals"]): LentiViz & { chaka: number } {
  /* Начисленото на хора, които вече не са в активния екип, също е дълг. */
  const ostanalo = (k: keyof Chovek["totals"]) => r2(suma(vsichko[k]) - sbor(aktivni, (h) => h.totals[k]));
  const izvan: Chovek = { id: "", name: "Извън активния екип", totals: { due: ostanalo("due"), approved: ostanalo("approved"), paid: ostanalo("paid") } };
  const hora = [...aktivni, ...(izvan.totals.due || izvan.totals.approved || izvan.totals.paid ? [izvan] : [])]
    .map((h) => ({ ...h, chaka: r2(suma(h.totals.due) + suma(h.totals.approved)) }))
    .filter((h) => h.chaka !== 0 || h.totals.paid !== 0)
    .sort((a, b) => b.chaka - a.chaka || b.totals.paid - a.totals.paid);
  const chaka = sbor(hora, (h) => h.chaka);
  const nChaka = hora.filter((h) => h.chaka > 0).length;
  return {
    chaka,
    zaglavie: chaka > 0 ? `${evro(chaka)} комисионни чакат плащане на ${broi(nChaka, "човек", "души")}` : hora.length ? "Всички комисионни са платени" : "Още няма начислени комисионни",
    pod: `Лентата е дължимо и одобрено заедно. Вече платени: ${evro(suma(vsichko.paid))}.`,
    lenti: hora.map((h) => ({ ime: h.name, pod: h.totals.approved ? `одобрени ${evro(h.totals.approved)}` : undefined, stoinost: h.chaka, vtora: `платени ${evro(h.totals.paid)}`, href: "#nachisleniya" })),
    tablica: { kolony: ["Човек", "Дължими", "Одобрени", "Платени"], redove: hora.map((h) => [h.name, evro(h.totals.due, 2), evro(h.totals.approved, 2), evro(h.totals.paid, 2)]) },
  };
}

/* ---------- Афилиейти: кой води хора ---------- */
type Afiliat = { id: string; ime: string; zapisani: number; zatvoreni: number; zaIzplashtane: number };

export function afiliatiKlasaciya(redove: readonly Afiliat[]): LentiViz {
  const vs = [...redove].sort((a, b) => b.zapisani - a.zapisani || b.zatvoreni - a.zatvoreni || a.ime.localeCompare(b.ime, "bg"));
  const zapisani = vs.reduce((a, r) => a + r.zapisani, 0);
  const zatvoreni = vs.reduce((a, r) => a + r.zatvoreni, 0);
  const vodyat = vs.filter((r) => r.zapisani > 0).length;
  const dalzhim = sbor(vs, (r) => r.zaIzplashtane);
  return {
    zaglavie: zapisani ? `${broi(zapisani, "препоръчан клиент", "препоръчани клиента")} от ${broi(vodyat, "афилиейт", "афилиейта")}, ${broi(zatvoreni, "затворен", "затворени")}` : vs.length ? `${broi(vs.length, "афилиейт", "афилиейта")}, още без препоръчан клиент` : "Още няма афилиейти",
    pod: `Лентата е броят препоръчани. За изплащане общо: ${evro(dalzhim)}. Пробните профили не се броят.`,
    lenti: vs.slice(0, 40).map((r) => ({ ime: r.ime, pod: broi(r.zatvoreni, "затворен", "затворени"), stoinost: r.zapisani, vtora: r.zaIzplashtane ? `дължим ${evro(r.zaIzplashtane)}` : "", href: `#afiliat-${r.id}` })),
    tablica: { kolony: ["Афилиейт", "Препоръчани", "Затворени", "За изплащане"], redove: vs.map((r) => [r.ime, r.zapisani, r.zatvoreni, evro(r.zaIzplashtane, 2)]) },
  };
}
