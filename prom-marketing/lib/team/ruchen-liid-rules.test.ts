import { describe, expect, it } from "vitest";
import { RUCHEN_AKTIVNOST, RUCHEN_IZVOR, RUCHNI_OTKADE, eRuchenLiid, otkadeLabel, ruchenIzvorLabel } from "@/lib/leads/ruchen";
import { audienceFor } from "@/lib/email/nurture-rules";
import { SKIP_SOURCES } from "@/lib/voice/auto-call-rules";
import { proizhodOtIzvor } from "./dashboard-rules";
import { sourceLabel } from "./liidove-rules";
import { ASSIGN_TYPE, ESCALATED_TYPE } from "./queue-rules";
import {
  ROTACIA,
  aktivnostDobaven,
  belezhkaKamStar,
  belezhkaNaKartona,
  belezhkaZaStuden,
  chiyE,
  dublikatTekst,
  etapDumi,
  istinskiImeil,
  kandidatiZaLiid,
  mozheDaIzbira,
  nameriDublikat,
  poletaZaChovek,
  priKogo,
  uvedomiChoveka,
  validirai,
  type Kandidat,
  type NovLiidDanni,
} from "./ruchen-liid-rules";
import type { TeamRole } from "./types";

const DOBRO = { ime: "  Иван   Петров ", telefon: "0888 123 456", produkt: "ai_avtomatizacii", otkade: "preporaka" };

describe("формата", () => {
  it("минималното: име, телефон, за какво, откъде — чисти се и телефонът става +359", () => {
    const v = validirai(DOBRO);
    expect(v.ok).toBe(true);
    if (!v.ok) return;
    expect(v.danni).toEqual({
      ime: "Иван Петров",
      telefon: "+359888123456",
      imeil: null,
      firma: null,
      produkt: "ai_avtomatizacii",
      otkade: "preporaka",
      belezhka: null,
      chiy: "",
    });
  });

  it.each([
    ["0888 123 456", "+359888123456"],
    ["+359 88 812 3456", "+359888123456"],
    ["00359888123456", "+359888123456"],
    ["+359 0888 123 456", "+359888123456"],
    ["088-812-3456", "+359888123456"],
    ["+44 7700 900123", "+447700900123"],
  ])("телефонът %s → %s", (tel, want) => {
    const v = validirai({ ...DOBRO, telefon: tel });
    expect(v.ok && v.danni.telefon).toBe(want);
  });

  it("задължителните липсват — грешка на всяко поле, на български", () => {
    const v = validirai({});
    expect(v.ok).toBe(false);
    if (v.ok) return;
    expect(Object.keys(v.greshki).sort()).toEqual(["ime", "otkade", "produkt", "telefon"]);
    expect(v.greshki.telefon).toMatch(/задължителен/);
  });

  it("грешен телефон, грешен имейл, непознат продукт/откъде", () => {
    const v = validirai({ ...DOBRO, telefon: "абв 123", imeil: "ivan@", produkt: "nesto", otkade: "tiktok" });
    expect(v.ok).toBe(false);
    if (v.ok) return;
    expect(v.greshki.telefon).toMatch(/Не прилича на телефон/);
    expect(v.greshki.imeil).toBeTruthy();
    expect(v.greshki.produkt).toBeTruthy();
    expect(v.greshki.otkade).toBeTruthy();
    expect(validirai({ ...DOBRO, telefon: "12" }).ok).toBe(false);
  });

  it("незадължителните: имейлът с малки букви, фирмата и бележката се пазят, празното е null", () => {
    const v = validirai({ ...DOBRO, imeil: " Ivan@Firma.BG ", firma: " Строй  ООД ", belezhka: "  от Пешо\nзвънни следобед ", chiy: " rotacia " });
    expect(v.ok && v.danni).toMatchObject({ imeil: "ivan@firma.bg", firma: "Строй ООД", belezhka: "от Пешо\nзвънни следобед", chiy: "rotacia" });
    const p = validirai({ ...DOBRO, imeil: "  ", firma: "", belezhka: " " });
    expect(p.ok && p.danni).toMatchObject({ imeil: null, firma: null, belezhka: null });
  });

  it("твърде дълги полета", () => {
    const v = validirai({ ...DOBRO, ime: "И".repeat(121), belezhka: "x".repeat(2001), firma: "f".repeat(201) });
    expect(v.ok).toBe(false);
    if (v.ok) return;
    expect(Object.keys(v.greshki).sort()).toEqual(["belezhka", "firma", "ime"]);
  });

  it("всички „откъде“ минават и имат етикет", () => {
    for (const o of RUCHNI_OTKADE) {
      expect(validirai({ ...DOBRO, otkade: o.key }).ok).toBe(true);
      expect(otkadeLabel(o.key)).toBe(o.label);
    }
    expect(RUCHNI_OTKADE.map((o) => o.key)).toEqual(["preporaka", "lichna_mrezha", "sabitie", "vhodyashto", "viber_messenger", "instagram_tiktok", "drugo"]);
  });
});

describe("дубликатът", () => {
  const redove = [
    { id: "a", phone: "+359 888 123 456", email: "stari@abv.bg" },
    { id: "b", phone: "0899111222", email: null },
    { id: "c", phone: null, email: "Ivan@Firma.bg" },
    { id: "d", phone: "0888123456", email: null },
    { id: "e", phone: null, email: "bez-imeil@promarketing.pw" },
  ];

  it("по последните 9 цифри — в какъвто и да е запис; при няколко — първият (най-старият)", () => {
    expect(nameriDublikat(redove, { telefon: "+359888123456" })?.id).toBe("a");
    expect(nameriDublikat(redove, { telefon: "+359899111222" })?.id).toBe("b");
  });

  it("по имейла — без значение главни/малки; плейсхолдърът не е имейл", () => {
    expect(nameriDublikat(redove, { telefon: "+359877000000", imeil: "ivan@firma.bg" })?.id).toBe("c");
    expect(nameriDublikat(redove, { telefon: "+359877000000", imeil: "bez-imeil@promarketing.pw" })).toBeNull();
    expect(istinskiImeil(" X@Y.BG ")).toBe("x@y.bg");
    expect(istinskiImeil("unknown@unknown")).toBeNull();
  });

  it("телефонът бие имейла; нов човек — null", () => {
    expect(nameriDublikat(redove, { telefon: "0899 111 222", imeil: "ivan@firma.bg" })?.id).toBe("b");
    expect(nameriDublikat(redove, { telefon: "+359877000000", imeil: "nov@firma.bg" })).toBeNull();
    expect(nameriDublikat([], { telefon: "+359888123456" })).toBeNull();
  });

  it("текстът: при кого е и на какъв етап", () => {
    expect(dublikatTekst({ vid: "kontakt", ime: "Иван Петров", pri: priKogo("Джордж", "Сезер"), etap: etapDumi("discovery") })).toBe(
      "Вече е в CRM-а: Иван Петров · при Джордж · среща уговорена"
    );
    expect(dublikatTekst({ vid: "kontakt", ime: "Иван", pri: priKogo(null, "Сезер"), etap: etapDumi("lead") })).toBe("Вече е в CRM-а: Иван · при Сезер · нов лийд");
    expect(priKogo(null, null)).toMatch(/Ивайло/);
    expect(dublikatTekst({ vid: "studen", ime: "Строй ООД", pri: "никого (свободна)", etap: "за първо обаждане" })).toBe(
      "Вече е в студените обаждания: Строй ООД · при никого (свободна) · за първо обаждане"
    );
    expect(etapDumi("nepoznat")).toBe("nepoznat");
  });
});

// ── Чий е ────────────────────────────────────────────────────────────────────

type M = { id: string; full_name: string; role: TeamRole; active: boolean; created_at: string; org?: string | null; intake?: boolean | null; permissions?: { modules?: Record<string, boolean> } | null };
const m = (id: string, role: TeamRole, extra: Partial<M> = {}): M => ({ id, full_name: id.toUpperCase(), role, active: true, created_at: `2026-11-0${id.length}T00:00:00Z`, ...extra });

const EKIP: M[] = [
  m("sezer", "setter", { intake: true, created_at: "2026-11-20T00:00:00Z" }),
  // клоузърът със „Звънене“ (отметка, както в базата) — в кръга, макар без нови от рекламата
  m("georgi", "sales", { intake: false, created_at: "2026-10-23T00:00:00Z", permissions: { modules: { zvanene: true } } }),
  m("teo", "sales", { intake: false, created_at: "2026-11-24T00:00:00Z", permissions: { modules: { zvanene: false } } }),
  m("resan", "manager", { org: "revstream" }),
  m("stefan", "manager", { org: "konsultant" }),
  m("rosenka", "napomnyane"),
  m("ivan", "delivery"),
  m("dimitar", "setter", { active: false }),
];

describe("на кого може да се даде", () => {
  it("кръгът на ротацията (с опашка), после клоузърите без опашка; никога мениджър, консултант, напомняне, изпълнение, неактивен", () => {
    const k = kandidatiZaLiid(EKIP as never);
    expect(k.map((x) => [x.id, x.vOpashka])).toEqual([
      ["georgi", true],
      ["sezer", true],
      ["teo", false],
    ]);
  });

  it("избира само Ивайло и мениджърът (не консултантът)", () => {
    expect(mozheDaIzbira({ kind: "owner" })).toBe(true);
    expect(mozheDaIzbira({ kind: "member", member: { role: "manager", org: "revstream", permissions: null } })).toBe(true);
    expect(mozheDaIzbira({ kind: "member", member: { role: "manager", org: "konsultant", permissions: null } })).toBe(false);
    expect(mozheDaIzbira({ kind: "member", member: { role: "setter", org: null, permissions: null } })).toBe(false);
    expect(mozheDaIzbira({ kind: "member", member: { role: "sales", org: null, permissions: null } })).toBe(false);
  });
});

describe("кой става собственик", () => {
  const K: Kandidat[] = [
    { id: "georgi", ime: "Джордж", rolya: "sales", vOpashka: true },
    { id: "sezer", ime: "Сезер", rolya: "setter", vOpashka: true },
    { id: "teo", ime: "Теодор", rolya: "sales", vOpashka: false },
  ];
  const setter = { kind: "member" as const, member: { role: "setter" as const, org: null, permissions: null } };
  const closer = { kind: "member" as const, member: { role: "sales" as const, org: null, permissions: null } };
  const manager = { kind: "member" as const, member: { role: "manager" as const, org: "revstream", permissions: null } };

  it("сетърът и клоузърът — винаги те самите", () => {
    expect(chiyE({ kto: setter, aktyorId: "sezer", izbor: "", kandidati: K })).toEqual({ vid: "chovek", kandidat: K[1] });
    expect(chiyE({ kto: closer, aktyorId: "georgi", izbor: null, kandidati: K })).toEqual({ vid: "chovek", kandidat: K[0] });
    expect(chiyE({ kto: closer, aktyorId: "georgi", izbor: "georgi", kandidati: K })).toEqual({ vid: "chovek", kandidat: K[0] });
  });

  it("сетърът не може да го даде на друг — сървърът не вярва на формата", () => {
    const r = chiyE({ kto: setter, aktyorId: "sezer", izbor: "georgi", kandidati: K });
    expect(r.vid).toBe("greshka");
    expect(chiyE({ kto: setter, aktyorId: "sezer", izbor: ROTACIA, kandidati: K }).vid).toBe("greshka");
  });

  it("сетър извън кръга (без „Звънене“) — по ротацията, за да не изпадне", () => {
    expect(chiyE({ kto: setter, aktyorId: "nyakoi", izbor: "", kandidati: K })).toEqual({ vid: "rotacia" });
  });

  it("Ивайло и мениджърът: по подразбиране ротацията; избран човек — той; чужд id — грешка", () => {
    expect(chiyE({ kto: { kind: "owner" }, aktyorId: null, izbor: "", kandidati: K })).toEqual({ vid: "rotacia" });
    expect(chiyE({ kto: manager, aktyorId: "resan", izbor: ROTACIA, kandidati: K })).toEqual({ vid: "rotacia" });
    expect(chiyE({ kto: manager, aktyorId: "resan", izbor: "teo", kandidati: K })).toEqual({ vid: "chovek", kandidat: K[2] });
    expect(chiyE({ kto: { kind: "owner" }, aktyorId: null, izbor: "rosenka", kandidati: K }).vid).toBe("greshka");
  });

  it("полетата: сетър → routed_to; клоузър с опашка → routed_to + owner_id; клоузър без опашка → само owner_id", () => {
    expect(poletaZaChovek(K[1])).toEqual({ routed_to: "sezer", owner_id: null });
    expect(poletaZaChovek(K[0])).toEqual({ routed_to: "georgi", owner_id: "georgi" });
    expect(poletaZaChovek(K[2])).toEqual({ routed_to: null, owner_id: "teo" });
  });

  it("писмо „нов човек за звънене“ — само до друг човек с опашка", () => {
    expect(uvedomiChoveka(K[1], "sezer")).toBe(false);
    expect(uvedomiChoveka(K[1], "resan")).toBe(true);
    expect(uvedomiChoveka(K[1], null)).toBe(true);
    expect(uvedomiChoveka(K[2], null)).toBe(false);
    expect(uvedomiChoveka(null, null)).toBe(false);
  });
});

describe("какво пише в картона", () => {
  const danni: NovLiidDanni = {
    ime: "Иван Петров",
    telefon: "+359888123456",
    imeil: null,
    firma: "Строй ООД",
    produkt: "programa",
    otkade: "sabitie",
    belezhka: "Запознахме се на AI събитието в Пловдив",
    chiy: "",
  };

  it("активността „➕ Добавен на ръка от <име> · <откъде>“ — с продукта и кой го добави", () => {
    const a = aktivnostDobaven({ aktyor: "Сезер", aktyorId: "sezer", aktyorSlug: "sezer", danni, pri: "Сезер", priId: "sezer", poRotacia: false });
    expect(a.activity_type).toBe(RUCHEN_AKTIVNOST);
    expect(a.title).toBe("➕ Добавен на ръка от Сезер · 🎤 Събитие");
    expect(a.metadata).toMatchObject({ team: true, ruchno: true, produkt: "programa", otkade: "sabitie", team_member_id: "sezer", dobavi: "Сезер", to_member_id: "sezer", po_rotacia: false });
    expect(a.body).toContain("Фирма / бизнес: Строй ООД");
    expect(a.body).toContain("Бележка: Запознахме се");
  });

  it("активността не е „опит“ — лийдът остава в „🆕 Нови“ за първи разговор", () => {
    expect(["call", "meeting", "viber_sent", ASSIGN_TYPE, ESCALATED_TYPE]).not.toContain(RUCHEN_AKTIVNOST);
  });

  it("бележката на картона (вижда се на картата в опашката)", () => {
    expect(belezhkaNaKartona({ aktyor: "Сезер", danni })).toBe("➕ Добавен на ръка от Сезер · 🎤 Събитие\nЗапознахме се на AI събитието в Пловдив");
    expect(belezhkaNaKartona({ aktyor: "Ивайло", danni: { ...danni, belezhka: null } })).toBe("➕ Добавен на ръка от Ивайло · 🎤 Събитие");
  });

  it("„Добави бележката към него“ — същата бележка като „Само бележка“ от картата", () => {
    const b = belezhkaKamStar({ aktyor: "Джордж", aktyorId: "georgi", aktyorSlug: "georgi", otkade: "preporaka", belezhka: "пак пита за цена" });
    expect(b).toMatchObject({ activity_type: "note", title: "Бележка от Джордж", metadata: { team: true, outcome: "note", otkade: "preporaka" } });
    expect(b?.body).toBe("➕ Пак дойде при нас · 🤝 Препоръка\nпак пита за цена");
    expect(belezhkaKamStar({ aktyor: "Джордж", aktyorId: null, aktyorSlug: "x", otkade: null, belezhka: "  " })).toBeNull();
  });

  it("студената фирма — бележката най-отгоре, старото отдолу", () => {
    expect(belezhkaZaStuden({ staro: "стара бележка", aktyor: "Сезер", koga: "11.12 15:00", otkade: "vhodyashto", belezhka: "обади се сам" })).toBe(
      "📝 11.12 15:00 · Сезер · 📞 Входящо обаждане: обади се сам\nстара бележка"
    );
    expect(belezhkaZaStuden({ staro: null, aktyor: "Сезер", koga: "x", otkade: null, belezhka: null })).toBeNull();
  });
});

describe("кои автоматики го подминават", () => {
  it("източникът е един и се познава", () => {
    expect(RUCHEN_IZVOR).toBe("ekip_ruchno");
    expect(eRuchenLiid("ekip_ruchno")).toBe(true);
    expect(eRuchenLiid(" ekip_ruchno ")).toBe(true);
    expect(eRuchenLiid("meta_lead")).toBe(false);
    expect(eRuchenLiid(null)).toBe(false);
  });

  it("писмата: нито студената, нито топлата поредица (audienceFor → никой)", () => {
    expect(audienceFor("ai_avtomatizacii", RUCHEN_IZVOR)).toBeNull();
    expect(audienceFor("programa", RUCHEN_IZVOR)).toBeNull();
    // за сравнение — Meta лийдът си получава
    expect(audienceFor("ai_avtomatizacii", "meta_lead")).toBe("ai_avtomatizacii");
  });

  it("Ели не звъни", () => {
    expect(SKIP_SOURCES.has(RUCHEN_IZVOR)).toBe(true);
  });

  it("таблото и списъците го показват като ръчен", () => {
    expect(proizhodOtIzvor(RUCHEN_IZVOR)).toBe("ruchno");
    expect(sourceLabel(RUCHEN_IZVOR, null, "preporaka")).toBe("➕ На ръка · 🤝 Препоръка");
    expect(sourceLabel(RUCHEN_IZVOR, null, null)).toBe("➕ На ръка от екипа");
    expect(ruchenIzvorLabel("nesto")).toBe("➕ На ръка от екипа");
  });
});
