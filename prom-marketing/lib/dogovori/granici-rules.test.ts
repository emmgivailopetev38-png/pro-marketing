import { describe, expect, it } from "vitest";
import { obeshtanieV, proveriGranici } from "./granici-rules";
import { OBRAZCI } from "./obrazci";
import { nachalniDanni } from "./podgotovka-rules";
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
    const m = (d: Danni) => proveriGranici("mesechni", { ...f, cena_vnedryavane: 2500, ...d }, false);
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
    const agent = { usluga_agent: true, cena_agent: 300, cena_vnedryavane: 2500 };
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

it("поддръжка, включена в цената, минава през Ивайло", () => {
  const d = { ...f, cena_neto: 2500, poddrazhka: true, cena_poddrazhka: "200" };
  expect(proveriGranici("sistema", { ...d, poddrazhka_vklyucheni: "0" }, false)).toBeNull();
  expect(proveriGranici("sistema", { ...d, poddrazhka_vklyucheni: "12" }, false)).toContain("включена в цената");
  expect(proveriGranici("sistema", { ...d, poddrazhka_vklyucheni: "12" }, true)).toBeNull();
});

it("гласов агент или маркетинг без внедряване минава през Ивайло, поддръжката не", () => {
  for (const d of [{ usluga_agent: true, cena_agent: 300 }, { usluga_marketing: true, cena_marketing: 1800 }] as Danni[]) {
    for (const cena_vnedryavane of [null, "", 0]) expect(proveriGranici("mesechni", { ...f, ...d, cena_vnedryavane }, false)).toContain("без еднократно внедряване");
    expect(proveriGranici("mesechni", { ...f, ...d }, true)).toBeNull();
    expect(proveriGranici("mesechni", { ...f, ...d, cena_vnedryavane: 2500 }, false)).toBeNull();
  }
  expect(proveriGranici("mesechni", { ...f, usluga_poddrazhka: true, cena_poddrazhka: "200" }, false)).toBeNull();
});

describe("обещание, вписано в обхвата", () => {
  const ok = { ...f, cena_neto: 2500 };
  it("спира търговеца, не и собственика", () => {
    for (const red of [{ kakvo: "Бонус: 12 месеца безплатна поддръжка", opisanie: "" }, { kakvo: "Агент", opisanie: "Гарантираме 50 нови клиента, иначе връщаме цялата цена. Отстъпка 1 000 € от първата вноска." }]) {
      expect(proveriGranici("ai_instalacia", ok, false, { obhvat: [red] })).toContain("само Ивайло");
      expect(proveriGranici("ai_instalacia", ok, true, { obhvat: [red] })).toBeNull();
    }
    const pole = OBRAZCI.obuchenie_firma.poleta.find((p) => p.grupa === "obhvat" && (p.tip === "tekst" || p.tip === "dalag_tekst"))!.klyuch;
    expect(proveriGranici("obuchenie_firma", { ...ok, [pole]: "Връщаме цялата цена, ако не сте доволни" }, false)).toContain("„Връщаме цялата цена“");
    // и извън обхвата: всяко свободно поле
    expect(proveriGranici("obuchenie_firma", { ...ok, klient_deinost: "Гарантираме резултат" }, false)).toContain("Обещанието");
    expect(proveriGranici("ai_instalacia", { ...ok, klient_ime: "„Гаранция за клиенти“ ЕООД" }, false) ?? "", "името").not.toContain("Обещанието");
  });
  it("функция на системата не е обещание", () => {
    for (const t of ["Гаранционна поддръжка 12 месеца", "Безплатната консултация вече е проведена", "Модул „Връщане на стоки и рекламации“", "Модул отстъпки и промоции", "Без гаранция за резултат", "Възстановяване на забравена парола", "Възстановяване от резервно копие", "Калкулатор за отстъпки по клиент", "Лоялна програма с бонус точки", "Безплатна доставка над 50 €", "Агентът не обещава отстъпки и безплатни услуги", "Връщане на обаждане при пропуснато повикване", "Не се гарантира брой запитвания", "Системата връща клиента към количката"]) {
      expect(obeshtanieV(t), t).toBeNull();
      expect(proveriGranici("ai_instalacia", ok, false, { obhvat: [{ kakvo: t, opisanie: "1 брой" }] }) ?? "", t).not.toContain("Обещанието");
    }
  });
  it("обещанието се хваща с каквито и думи да е", () => {
    for (const t of ["Гарантираме 50 нови клиента, иначе връщаме цялата цена", "Гаранция за 50 нови клиента", "Гаранция: 10 нови клиента на месец", "Гарантираме резултат", "Гарантиран резултат", "Парите обратно, ако не сте доволни", "Ако не хареса, ще върнем парите", "Ако не работи връщаме парите", "100 % възстановяване на сумата", "Ще върнем цялата сума", "Рефундиране при недоволство", "Обещаваме 30 клиента", "Подарък: 3 месеца поддръжка", "Подарък: логото", "Бонус: 12 месеца безплатна поддръжка", "Безплатна поддръжка", "гратис месец", "Поддръжка 12 месеца за наша сметка", "Без допълнително заплащане: още един модул", "Без заплащане: още един сайт", "Намаление 500 €", "Отстъпка 1 000 € от първата вноска"]) expect(obeshtanieV(t), t).not.toBeNull();
    expect(proveriGranici("ai_instalacia", ok, false, { obhvat: [{ kakvo: "Подарък", opisanie: "логото" }] })).toContain("Обещанието");
  });
  it("и когато „безплатен“, процентът или „гарантирам“ стоят на друго място", () => {
    for (const t of ["Първият месец е безплатен", "Първите два месеца са безплатни", "Първите 3 месеца безплатно", "Поддръжката е безплатна", "Поддръжка 3 месеца безплатно", "Първата година хостинг безплатно", "Втори месец гратис", "20% отстъпка", "500 евро отстъпка", "Обещавам 15 клиента", "Гарантирам първа позиция в Google", "Поддръжка: първите 3 месеца безплатно"]) {
      expect(obeshtanieV(t), t).not.toBeNull();
      for (const red of [{ kakvo: "Условия на офертата", opisanie: t }, { kakvo: "Условия", opisanie: t }]) expect(proveriGranici("sistema", { ...f, cena_neto: GRANICI.sistema.min }, false, { obhvat: [red] }), t).toContain("Обещанието");
    }
    expect(obeshtanieV("Модул поръчки\n20% отстъпка"), "на нов ред").not.toBeNull();
  });
  it("обикновеното описание със същите думи минава", () => {
    for (const t of ["Промо код за 10 % отстъпка при първа поръчка", "Абонаменти на клиентите с безплатен пробен период", "Безплатна доставка над 100 лв. като настройка на магазина", "Първият месец не е безплатен", "Поддръжката не е безплатна", "Не гарантирам брой клиенти", "Месечен отчет по имейл", "Обучение на 5 служители", "Поддръжка 3 месеца", "Хостинг при клиента", "Полета за процент отстъпка по клиент"]) expect(obeshtanieV(t), t).toBeNull();
  });
  it("готовите редове на образците минават", () => {
    for (const o of Object.values(OBRAZCI)) {
      const n = nachalniDanni(o);
      expect(proveriGranici(o.vid, n.poleta, false, n.spisaci) ?? "", o.vid).not.toContain("Обещание");
      expect(proveriGranici(o.vid, ok, false, { obhvat: [{ kakvo: "Връзка с CRM", opisanie: "Известие при нов клиент" }] }) ?? "").not.toContain("Обещание");
    }
  });
});
