import { describe, expect, it } from "vitest";
import { proveriGranici } from "./granici-rules";
import { GRANICI, GRANICI_MESECHNO } from "./stoinosti";
import type { Danni } from "./tipove";

const f: Danni = { klient_vid: "targovec" };

describe("границите", () => {
  it.each(["ai_instalacia", "sistema", "obuchenie_firma"] as const)("%s: включително, а извън тях само собственикът", (vid) => {
    const { min, max } = GRANICI[vid];
    for (const x of [min, max]) expect(proveriGranici(vid, { ...f, cena_neto: x }, false)).toBeNull();
    for (const x of [min - 0.01, max + 0.01, -1, NaN, null, "abc"]) {
      expect(proveriGranici(vid, { ...f, cena_neto: x }, false)).toContain("само Ивайло");
      expect(proveriGranici(vid, { ...f, cena_neto: x }, true)).toBeNull();
    }
  });
  it("месечни: всяка услуга поотделно, скритата не се гледа", () => {
    const m = (d: Danni) => proveriGranici("mesechni", { ...f, ...d }, false);
    expect(m({})).toContain("поне една");
    expect(m({ usluga_agent: true, cena_agent: GRANICI_MESECHNO.agent.max })).toBeNull();
    expect(m({ usluga_agent: true, cena_agent: 199 })).toContain("Гласовият агент");
    expect(m({ usluga_agent: true, cena_agent: 300, usluga_marketing: true, cena_marketing: 2001 })).toContain("Маркетингът");
    expect(m({ usluga_agent: false, cena_agent: 1, usluga_poddrazhka: true, cena_poddrazhka: "300" })).toBeNull();
    expect(m({ usluga_poddrazhka: true, cena_poddrazhka: "250" })).toContain("200 или 300");
    expect(m({ usluga_marketing: true, cena_marketing: 1799 })).toContain("Маркетингът");
    expect(m({ usluga_marketing: true, cena_marketing: 1800, cena_vnedryavane: 2500 })).toBeNull();
    expect(m({ usluga_marketing: true, cena_marketing: 1800, cena_vnedryavane: 2499 })).toContain("внедряване");
  });
  it("месечни: нашият акаунт за агента и нашият хостинг минават през Ивайло", () => {
    const m = (d: Danni, sobstvenik = false) => proveriGranici("mesechni", { ...f, ...d }, sobstvenik);
    const agent = { usluga_agent: true, cena_agent: 300 };
    expect(m({ ...agent, agent_akaunt: "klient" })).toBeNull();
    expect(m({ ...agent, agent_akaunt: "nash" })).toContain("само Ивайло");
    expect(m({ ...agent, agent_akaunt: "nash" }, true)).toBeNull();
    expect(m({ usluga_poddrazhka: true, cena_poddrazhka: "200", nash_hosting: true })).toContain("хостинг");
  });
  it.each(["ai_instalacia", "sistema", "obuchenie_firma"] as const)("%s: сума, платена преди подписването, минава през Ивайло", (vid) => {
    const d = { ...f, cena_neto: 2500, plateno_predi: 200 };
    expect(proveriGranici(vid, d, false)).toContain("вече платена сума");
    expect(proveriGranici(vid, d, true)).toBeNull();
    expect(proveriGranici(vid, { ...d, plateno_predi: null }, false)).toBeNull();
  });
  it("Академия: само от каталога; уговорка и към потребител минава през Ивайло", () => {
    expect(proveriGranici("akademia_fl", { klient_vid: "fizichesko_lice", programa: "pari_s_ai" }, false)).toBeNull();
    expect(proveriGranici("akademia_fl", { klient_vid: "fizichesko_lice", programa: "pari_s_ai", dop_ugovorki: "x" }, false)).toContain("уговорки");
    expect(proveriGranici("akademia_fl", { klient_vid: "fizichesko_lice", programa: "druga" }, false)).toContain("каталога");
  });
});

it("особените клиенти минават през Ивайло при всяка цена", () => {
  const ok = { cena_neto: 2500 };
  for (const d of [{ klient_vid: "byudzhetna" }, { klient_vid: "firma_izvan_es" }, { ...f, evropeisko_finansirane: true }, { ...f, chuvstvitelni_danni: true }] as Danni[]) {
    expect(proveriGranici("sistema", { ...ok, ...d }, false)).toMatch(/^Този клиент минава през Ивайло/);
    expect(proveriGranici("sistema", { ...ok, ...d }, true)).toBeNull();
  }
  expect(proveriGranici("akademia_fl", { klient_vid: "fizichesko_lice", programa: "pari_s_ai", zhivee_v_chuzhbina: true }, false)).toContain("извън България");
  for (const [d, duma] of [[{ hosting: "nash" }, "хостинг"], [{ zapis: true }, "запис"], [{ zapis_dni: 31 }, "30 дни"], [{ transkript_dni: 91 }, "90 дни"]] as const)
    expect(proveriGranici("sistema", { ...f, ...ok, ...d }, false)).toContain(duma);
  expect(proveriGranici("sistema", { ...f, ...ok, dop_ugovorki: "гаранция" }, false)).toContain("уговорки");
});
