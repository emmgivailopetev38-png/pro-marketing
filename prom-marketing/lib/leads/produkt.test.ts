import { describe, expect, it } from "vitest";
import {
  PRODUKT_INFO,
  izvorEtiket,
  izvorOpisanie,
  isProdukt,
  produktLabel,
  produktOtIzvor,
  produktOtMeta,
  produktZaLiid,
  signaliOtAktivnosti,
  splitZaProdukt,
  type ProduktVhod,
} from "./produkt";
import { IVAILO_PAGE_ID, PRO_MARKETING_PAGE_ID } from "@/lib/meta/pages";

/** Двете кампании от 07.12.2026 — както ги връща Graph за лийда. */
const B2B = {
  page_id: PRO_MARKETING_PAGE_ID,
  form_id: "2089140528450682",
  form_name: "ProMarketing · B2B · AI одит 45 мин · звъни екипът · 07.12",
  campaign_name: "ProMarketing · B2B · AI автоматизация W1–W3 · звъни екипът (без Ели) · 17 €",
};
const PROGRAMA = {
  page_id: IVAILO_PAGE_ID,
  form_id: "3062054670810313",
  form_name: "Стратегически разговор · Допълнителен доход с AI · 12.2026 · v2",
  campaign_name: "Ивайло Петев AI · Стратегически разговор · 12.2026",
};

const za = (v: ProduktVhod) => produktZaLiid(v);

describe("продуктът на Meta заявката (уебхукът, при влизане)", () => {
  it("новите кампании: B2B → 🏢, „Стратегически разговор“ → 🎓", () => {
    expect(produktOtMeta(B2B)).toBe("ai_avtomatizacii");
    expect(produktOtMeta(PROGRAMA)).toBe("programa");
  });

  it("само страницата стига: Pro Marketing LTD → 🏢, Ивайло Петев AI → 🎓", () => {
    expect(produktOtMeta({ page_id: PRO_MARKETING_PAGE_ID })).toBe("ai_avtomatizacii");
    expect(produktOtMeta({ page_id: IVAILO_PAGE_ID })).toBe("programa");
    expect(produktOtMeta({ page_id: "999" })).toBeNull();
  });

  it("само формата стига (името ѝ не е дошло)", () => {
    expect(produktOtMeta({ form_id: "1170162689163584" })).toBe("programa");
    expect(produktOtMeta({ form_id: "3062054670810313" })).toBe("programa");
    expect(produktOtMeta({ form_id: "2162249194681625" })).toBe("programa");
    expect(produktOtMeta({ form_id: "2089140528450682" })).toBe("ai_avtomatizacii");
  });

  it("формата v3 с отсяващите въпроси (1170162689163584) е 🎓 Програма", () => {
    const v3 = {
      page_id: IVAILO_PAGE_ID,
      form_id: "1170162689163584",
      form_name: "Стратегически разговор · Допълнителен доход с AI · 12.2026 · v3 (отсяващи въпроси)",
      adset_name: "Въпросна форма v3 (отсяващи) · BG 25–65 широка · 9 €/ден · форма 1170162689163584",
    };
    expect(produktLabel(produktOtMeta(v3))).toBe("🎓 Програма");
    expect(produktOtMeta({ ...v3, form_name: null, page_id: null })).toBe("programa");
  });

  it("кампанията печели пред формата и страницата: „Пари с AI“ с формата БИЗНЕС на Pro Marketing LTD е програмата", () => {
    expect(
      produktOtMeta({
        page_id: PRO_MARKETING_PAGE_ID,
        form_id: "2053185948719591",
        form_name: "ProMarketing · БИЗНЕС · AI автоматизация + обучение · AI одит 45 мин · Ели звъни (пон–пет 08:30–17:00) · 10.11",
        campaign_name: "ProMarketing · ПАРИ С AI · менторска 4 мес (платена) · стабилни хора, втори доход · форма с филтър + Ели · 19 $ · 09.11",
      })
    ).toBe("programa");
  });

  it("явно „B2B“ печели и на страницата на Ивайло", () => {
    expect(produktOtMeta({ page_id: IVAILO_PAGE_ID, campaign_name: "Ивайло Петев AI · B2B · AI за собственици" })).toBe("ai_avtomatizacii");
  });

  it("записаният продукт е с предимство пред всичко", () => {
    expect(produktOtMeta({ ...B2B, produkt: "programa" })).toBe("programa");
    expect(produktOtMeta({ ...PROGRAMA, produkt: "нещо" })).toBe("programa");
  });

  it("трейдинг ботът — нито едното, нито другото", () => {
    expect(produktOtMeta({ campaign_name: "ProMarketing · Trading Bot + AI + Индикатори · LEADS · видео · $6" })).toBeNull();
    expect(produktOtMeta({ form_id: "1046695678065967" })).toBeNull();
  });

  it("старите кампании по име", () => {
    const programa = [
      "ProMarketing · ПОКРАЙ РАБОТАТА · AI доход за хора на заплата (аудиторията на Йончев) · безплатен разговор 20 мин · 10 € (11,7 $) · 08.11",
      "ProMarketing · Академия · Менторска програма · LEADS · 9 € · 01.10",
    ];
    for (const c of programa) expect(produktOtMeta({ campaign_name: c }), c).toBe("programa");
    const firmi = [
      "ProMarketing · БИЗНЕС победители W1–W3 · AI автоматизация + обучение · форма 3 въпроса + Ели · 34 € (38,34 $) · 13.11",
      "ProMarketing · НЕ ЧАКАЙ ЕВРОПРОЕКТ · AI автоматизация директно · форма 2053185948719591 + Ели · 8 € (9,40 $) · 13.11",
      "ProMarketing · ОБЩА · AI + автоматизации + камери + гласов агент · LEADS · €18 · 15.09",
      "ProMarketing · КОНФЕРЕНЦИЯ · MHC 2026 · 3 брутални видеа · AI одит 45 мин · 18 € (21 $) · 06.11",
      "ПМ · Безплатен курс · AI за собственика · 2026-10-07",
    ];
    for (const c of firmi) expect(produktOtMeta({ campaign_name: c }), c).toBe("ai_avtomatizacii");
  });

  it("без нищо — не личи", () => {
    expect(produktOtMeta(null)).toBeNull();
    expect(produktOtMeta({})).toBeNull();
  });

  // Всички кампании в meta_leads към 07.12.2026 (от живата база) — като Meta лийд на картон.
  it("всяка кампания в базата отива където трябва", () => {
    const programa = [
      "ProMarketing · ПОКРАЙ РАБОТАТА · EURO 3 · 10 EUR/ден · 16.11.2026",
      "ProMarketing · ПАРИ С AI · менторска 4 мес (платена) · стабилни хора, втори доход · форма с филтър + Ели · 19 $ · 09.11",
      "ProMarketing · ПОКРАЙ РАБОТАТА · AI доход за хора на заплата (аудиторията на Йончев) · безплатен разговор 20 мин · 10 € (11,7 $) · 08.11",
      "ProMarketing · Академия · Менторска програма · LEADS · 9 € · 01.10",
    ];
    const firmi = [
      "ProMarketing · B2B · AI автоматизация W1–W3 · звъни екипът (без Ели) · 17 € (19,21 $) · 07.12",
      "ProMarketing · БИЗНЕС победители W1–W3 · AI автоматизация + обучение · форма 3 въпроса + Ели · 34 € (38,34 $) · 13.11",
      "ProMarketing · НЕ ЧАКАЙ ЕВРОПРОЕКТ · AI автоматизация директно · форма 2053185948719591 + Ели · 8 € (9,40 $) · 13.11",
      "ProMarketing · АЗ ОБУЧЕНИЕ · държавата плаща 100 % AI обучението на екипа (Специфични умения, до 16.11) · форма + Ели · 8 € (9,4 $) · 08.11",
      "ProMarketing · ПЕСЕН v1 · Кукичка на плажа (AI работникът) · AI одит 45 мин · 10 € (11,6 $) · 05.11",
      "ProMarketing · РЕСТАРТ v4 · Команден център кратко + победители · AI одит 45 мин · 18 € (21 $) · 04.11",
      "ProMarketing · МЕГА · Команден център · AI одит 45 мин · 30 € (35 $) · 03.11",
      "ProMarketing · ИСТИНСКИ v3-Б · Ели звъни · ДОП. БЮДЖЕТ 8 € (9,30 $) · 01.11",
      "ProMarketing · ИСТИНСКИ v2 · 3 нови срещи + IS1 · AI одит · LEADS · 15 € · 20.10",
      "ProMarketing · ЕДНА · AI автоматизации + реклами + обучение · LEADS · 18 € · 14.10",
      "ProMarketing · ТЕСТ · Истински срещи (Fathom) · LEADS · 5 € · 15.10",
      "ProMarketing · ЛЕТЯЩИ КОЛИ · AI одит · LEADS · 10 € · 18.10",
      "ПМ · Лийд магнит · AI наръчник · 2026-10-07",
      "ПМ · Безплатен курс · AI за собственика · 2026-10-07",
      "ProMarketing · Маркетинг · Преглед на рекламата · LEADS · 7 € · 01.10",
      "ProMarketing · Серия 27.09 · ревю + AI сценарии + Glas · LEADS · $33 · 29.09",
      "ProMarketing · Инсталация за 1 ден · LEADS · 15.09 · €10",
      "ProMarketing · AI следи камерите и бизнеса · LEADS · 14.09 · €55",
      "ProMarketing · Услуги по мярка · LEADS · 10.09 · €20",
      "ProMarketing · Ремаркетинг · LEADS · 12.09 · €8",
      "ProMarketing AI - Video Test 18.08 - CBO $17",
      "ProMarketing AI Voice Ads Lead Form – 2026-06-15",
      "АЙ СРМ 24.05.2026",
      "АЙ банери Автоматизации на биснеси и маркетинг",
      "CRM AI 29.01",
      "сайт лийдове 12.05.26",
    ];
    for (const c of programa) expect(za({ source: "meta_lead", meta: { campaign_name: c } }), c).toBe("programa");
    for (const c of firmi) expect(za({ source: "meta_lead", meta: { campaign_name: c } }), c).toBe("ai_avtomatizacii");
    expect(za({ source: "meta_lead", meta: { campaign_name: "ProMarketing · Trading Bot + AI + Индикатори · LEADS · видео · $6" } })).toBeNull();
  });
});

describe("продуктът на лийда", () => {
  it("по Meta заявката", () => {
    expect(za({ source: "meta_lead", meta: B2B })).toBe("ai_avtomatizacii");
    expect(za({ source: "meta_lead", meta: PROGRAMA })).toBe("programa");
  });

  it("Meta заявка, по която не личи — фирма (всички стари са от Pro Marketing LTD)", () => {
    expect(za({ source: "meta_lead", meta: { form_id: "4166605913635626", meta_lead_id: "1" } })).toBe("ai_avtomatizacii");
    expect(za({ source: "meta_lead", meta: { campaign_name: "ProMarketing · ЕДНА · AI + реклами + обучение · 14.10" } })).toBe("ai_avtomatizacii");
    expect(za({ source: "meta_lead", meta: { campaign_name: "ProMarketing · АЗ ОБУЧЕНИЕ · държавата плаща 100 % AI обучението на екипа" } })).toBe(
      "ai_avtomatizacii"
    );
  });

  it("празна Meta заявка (ръчно вписан чужд лийд) не се брои", () => {
    expect(za({ source: "hermes", meta: {} })).toBeNull();
    expect(za({ source: "uebinar-x", meta: { produkt: null } })).toBe("programa");
  });

  it("трейдинг заявка — нищо, и фирмата не го прави „🏢“", () => {
    expect(za({ source: "meta_lead", meta: { form_id: "1046695678065967" }, company: "Х ЕООД" })).toBeNull();
  });

  it("печели последната заявка: B2B форма след уебинара → 🏢; уебинар след B2B формата → 🎓", () => {
    const meta = { ...B2B, at: "2026-12-07T12:00:00Z" };
    expect(za({ source: "uebinar-dopalnitelen-dohod-dekemvri", meta, programaAt: "2026-12-01T10:00:00Z" })).toBe("ai_avtomatizacii");
    expect(za({ source: "meta_lead", meta: { ...meta, at: "2026-10-12T10:00:00Z" }, programaAt: "2026-11-20T10:00:00Z" })).toBe("programa");
  });

  it("само записване за програмата → 🎓, каквото и да е източникът", () => {
    expect(za({ source: "website_form", programaAt: "2026-12-05T09:00:00Z" })).toBe("programa");
  });

  it("по източника, когато заявки няма", () => {
    for (const s of ["konsultacia", "programa", "razgovor", "akademia", "uebinar-pokazhi-ne-prodavai", "uebinar"]) {
      expect(za({ source: s }), s).toBe("programa");
    }
    for (const s of ["meta_lead", "website_form", "site_chatbot", "voice_web", "voice_phone", "sait-obuchenie-az", "kampania"]) {
      expect(za({ source: s }), s).toBe("ai_avtomatizacii");
    }
    expect(za({ source: "trading_funnel" })).toBeNull();
    expect(produktOtIzvor("konsultacia")).toBe("programa");
    expect(produktOtIzvor("trading_funnel")).toBeNull();
  });

  // Същите случаи, които правеха „🏢 Фирми“ (02.12.2026) — правилото остава едно.
  it("„🏢 Фирми“ от преди: източникът на програмата печели пред попълнената фирма", () => {
    expect(za({ source: "uebinar-pokazhi-ne-prodavai", company: "ЕТ Иван" })).toBe("programa");
    expect(za({ source: "akademia", company: "Фирма ООД" })).toBe("programa");
    expect(za({ source: "trading_funnel", company: "Фирма ООД" })).toBeNull();
    expect(za({ source: "meta_lead", meta: { campaign_name: "ProMarketing · ПАРИ С AI · менторска 4 мес (платена)" }, business: "счетоводител" })).toBe("programa");
    expect(za({ source: "meta_lead", meta: { campaign_name: "Реклама", form_name: "Академия · Менторска програма" } })).toBe("programa");
  });

  it("календарът и непознат източник — фирма само с попълнена фирма или дейност", () => {
    expect(za({ source: "cal_booking" })).toBeNull();
    expect(za({ source: "cal_booking", company: "Автосервиз" })).toBe("ai_avtomatizacii");
    expect(za({ source: "booking_site", business: "Салон" })).toBe("ai_avtomatizacii");
    expect(za({ source: null, business: "  " })).toBeNull();
  });

  it("личните контакти на Ивайло не са лийдове, дори с фирма", () => {
    expect(za({ source: "hermes", company: "Партньор ООД" })).toBeNull();
    expect(za({ source: "manual", business: "Строителство" })).toBeNull();
    // …но ако оставят заявка от рекламата — вече са
    expect(za({ source: "hermes", meta: PROGRAMA })).toBe("programa");
  });
});

describe("сигналите от активностите на картона", () => {
  it("последната Meta заявка и последното записване за програмата — в какъвто и да е ред", () => {
    const s = signaliOtAktivnosti([
      { activity_type: "meta_lead", occurred_at: "2026-10-10T10:00:00Z", metadata: { form_id: "4166605913635626", meta_lead_id: "1" } },
      { activity_type: "call", occurred_at: "2026-12-01T10:00:00Z", metadata: { outcome: "no_answer" } },
      { activity_type: "meta_lead", occurred_at: "2026-12-07T10:00:00Z", metadata: { ...PROGRAMA, produkt: "programa", meta_lead_id: "2" } },
      { activity_type: "uebinar_registration", occurred_at: "2026-11-20T10:00:00Z", metadata: { uebinar: "x" } },
      { activity_type: "website_form", occurred_at: "2026-11-25T10:00:00Z", metadata: { form_id: "sait-konsultacia" } },
      { activity_type: "website_form", occurred_at: "2026-12-06T10:00:00Z", metadata: { form_id: "obshta" } },
    ]);
    expect(s.meta?.meta_lead_id).toBe("2");
    expect(s.meta?.produkt).toBe("programa");
    expect(s.meta?.at).toBe("2026-12-07T10:00:00Z");
    expect(s.programaAt).toBe("2026-11-25T10:00:00Z");
  });

  it("чужди Meta записи без нищо (лийдовете на клиенти, вписани ръчно) се прескачат", () => {
    const s = signaliOtAktivnosti([{ activity_type: "meta_lead", occurred_at: "2026-10-29T08:55:00Z", metadata: {} }]);
    expect(s.meta).toBeNull();
    expect(produktZaLiid({ source: "hermes", ...s })).toBeNull();
  });

  it("от активностите до продукта: картон от уебинара, после B2B форма", () => {
    const rows = [
      { activity_type: "uebinar_registration", occurred_at: "2026-11-27T18:00:00Z", metadata: {} },
      { activity_type: "meta_lead", occurred_at: "2026-12-07T13:00:00Z", metadata: { ...B2B, produkt: "ai_avtomatizacii" } },
    ];
    expect(produktZaLiid({ source: "uebinar-dopalnitelen-dohod-dekemvri", ...signaliOtAktivnosti(rows) })).toBe("ai_avtomatizacii");
  });

  it("„➕ Нов лийд“ на ръка: изборът „За какво“ важи, докато не дойде по-нова заявка", () => {
    const ruchno = (produkt: string, at = "2026-12-11T10:00:00Z") => ({ activity_type: "ekip_ruchno", occurred_at: at, metadata: { produkt } });
    // сам — неговият избор, дори с попълнена фирма
    expect(produktZaLiid({ source: "ekip_ruchno", company: "Строй ООД", ...signaliOtAktivnosti([ruchno("programa")]) })).toBe("programa");
    expect(produktZaLiid({ source: "ekip_ruchno", ...signaliOtAktivnosti([ruchno("ai_avtomatizacii")]) })).toBe("ai_avtomatizacii");
    // по-стара Meta заявка не го бие; по-нова — бие
    const staraMeta = { activity_type: "meta_lead", occurred_at: "2026-12-01T10:00:00Z", metadata: { ...B2B, produkt: "ai_avtomatizacii" } };
    expect(produktZaLiid({ source: "ekip_ruchno", ...signaliOtAktivnosti([staraMeta, ruchno("programa")]) })).toBe("programa");
    const novaZapis = { activity_type: "uebinar_registration", occurred_at: "2026-12-12T10:00:00Z", metadata: {} };
    expect(produktZaLiid({ source: "ekip_ruchno", ...signaliOtAktivnosti([ruchno("ai_avtomatizacii"), novaZapis]) })).toBe("programa");
    // непознат продукт в metadata — няма сигнал; без друго не личи
    expect(signaliOtAktivnosti([ruchno("nesto")]).ruchno).toBeNull();
    expect(produktZaLiid({ source: "ekip_ruchno", ...signaliOtAktivnosti([ruchno("nesto")]) })).toBeNull();
  });
});

describe("етикетите", () => {
  it("чиповете", () => {
    expect(PRODUKT_INFO.ai_avtomatizacii.label).toBe("🏢 AI автоматизации");
    expect(PRODUKT_INFO.programa.label).toBe("🎓 Програма");
    expect(produktLabel("programa")).toBe("🎓 Програма");
    expect(produktLabel(null)).toBeNull();
    expect(isProdukt("ai_avtomatizacii")).toBe(true);
    expect(isProdukt("firmi")).toBe(false);
  });

  it("суровият източник става разбираем", () => {
    expect(izvorEtiket("konsultacia")).toBe("🎓 Програма · стратегически разговор от сайта (/konsultacia)");
    expect(izvorEtiket("programa")).toBe("🎓 Програма · кандидатура от сайта (/programa)");
    expect(izvorOpisanie("konsultacia")).toBe("Стратегически разговор от сайта (/konsultacia)");
    expect(izvorEtiket("meta_lead")).toBeNull();
    expect(izvorOpisanie(null)).toBeNull();
  });
});

describe("50/50 с Ивайло за нов Meta лийд (07.12.2026)", () => {
  it("програмата — без 50/50, при сетъра (като /konsultacia и /programa)", () => {
    expect(splitZaProdukt("programa")).toBe(false);
    // формите на „Ивайло Петев AI“ (A/B тестът с лендинга), вкл. v3 с отсяващите въпроси
    for (const form_id of ["1170162689163584", "3062054670810313", "2162249194681625"]) {
      expect(splitZaProdukt(produktOtMeta({ page_id: IVAILO_PAGE_ID, form_id })), form_id).toBe(false);
    }
    expect(
      splitZaProdukt(produktOtMeta({ page_id: IVAILO_PAGE_ID, form_id: "2162249194681625", form_name: "Консултация · Допълнителен доход с AI · 12.2026" }))
    ).toBe(false);
  });

  it("фирмите (Pro Marketing LTD) и неясните — с 50/50, както досега", () => {
    expect(splitZaProdukt("ai_avtomatizacii")).toBe(true);
    expect(splitZaProdukt(produktOtMeta(B2B))).toBe(true);
    expect(splitZaProdukt(null)).toBe(true);
    expect(splitZaProdukt(undefined)).toBe(true);
  });
});
