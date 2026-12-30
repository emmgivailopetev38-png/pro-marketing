import { describe, expect, it } from "vitest";
import { izvestieZaNovaSreshta, type NovaSreshtaZaCloser } from "./izvestie-closer-rules";
import { recipientsOf, unreadCount } from "./messages-rules";

const TEO = { id: "m-teo", full_name: "Теодор Иванов" };
const base: NovaSreshtaZaCloser = {
  bookingId: "b1",
  closer: TEO,
  zapisa: { kind: "sait", otKade: "/razgovor" },
  ime: "Петър Петров",
  koga: "чт 10.12 10:00",
  telefon: "+359888000111",
  pokana: true,
  site: "https://promarketing.pw/",
};

describe("известието до клоузъра за нова среща (15.12.2026)", () => {
  it("от сайта: в личната нишка Ивайло · клоузър, клоузърът я вижда като непрочетена", () => {
    const m = izvestieZaNovaSreshta(base)!;
    expect(m.key).toBe("direct:m-teo|owner");
    expect(m.authorKey).toBe("site:booking");
    expect(m.body).toContain("Петър Петров · чт 10.12 10:00");
    expect(m.body).toContain("Записа се сам от /razgovor. Водиш я ти.");
    expect(m.body).toContain("https://promarketing.pw/ekip/liid/sreshta/b1");
    expect(recipientsOf({ thread_key: m.key, author_key: m.authorKey, mentions: [] }, ["owner", "m-teo", "m-sezer"])).toContain("m-teo");
    expect(unreadCount([{ thread_key: m.key, author_key: m.authorKey, created_at: "2026-12-05T09:25:00Z" }], "m-teo", new Map())).toBe(1);
  });

  it("от сетъра: в нишката сетър · клоузър, от негово име", () => {
    const m = izvestieZaNovaSreshta({ ...base, zapisa: { kind: "chovek", id: "m-sezer", name: "Сезер Дурмуш" } })!;
    expect(m.key).toBe("direct:m-sezer|m-teo");
    expect(m.authorKey).toBe("m-sezer");
    expect(m.body).toContain("Записа я Сезер Дурмуш.");
  });

  it("от Ивайло: в нишката Ивайло · клоузър", () => {
    const m = izvestieZaNovaSreshta({ ...base, zapisa: { kind: "chovek", id: null, name: "Ивайло" } })!;
    expect(m.key).toBe("direct:m-teo|owner");
    expect(m.authorKey).toBe("owner");
  });

  it("от Ели: отделен подател, не Ивайло", () => {
    const m = izvestieZaNovaSreshta({ ...base, zapisa: { kind: "eli" } })!;
    expect(m.authorKey).toBe("site:eli");
    expect(m.body).toContain("Записа я Ели");
  });

  it("прехвърлена от Ивайло: новият клоузър научава при кого е била", () => {
    const m = izvestieZaNovaSreshta({ ...base, zapisa: { kind: "predadena", by: "Ивайло", ot: "Джордж Мандаджиев" } })!;
    expect(m.key).toBe("direct:m-teo|owner");
    expect(m.body).toContain("Ивайло ти прехвърли срещата (беше при Джордж Мандаджиев). Водиш я ти.");
  });

  it("от афилиейт: казва кой го е записал, в същата нишка", () => {
    const m = izvestieZaNovaSreshta({ ...base, zapisa: { kind: "afiliat", ime: "Мария Иванова", grad: "Русе", imeil: true } })!;
    expect(m.key).toBe("direct:m-teo|owner");
    expect(m.authorName).toBe("🤝 Афилиейт Мария Иванова");
    expect(m.body).toContain("Записа го афилиейт Мария Иванова (Русе). Водиш я ти.");
    expect(m.body).not.toContain("няма имейл на клиента");
    const bez = izvestieZaNovaSreshta({ ...base, zapisa: { kind: "afiliat", ime: "Мария Иванова", grad: null, imeil: false } })!;
    expect(bez.body).toContain("Към срещата няма имейл на клиента и поканата до него не е пратена. Часът му е казан от партньора. Прати му линка за срещата по телефона или във Viber.");
  });

  it("клоузърът сам си я записа → нищо", () => {
    expect(izvestieZaNovaSreshta({ ...base, zapisa: { kind: "chovek", id: "m-teo", name: "Теодор Иванов" } })).toBeNull();
  });

  it("„поканата е на имейла ти“ — само ако поканата наистина е тръгнала", () => {
    expect(izvestieZaNovaSreshta(base)!.body).toContain("Поканата за Google Календар е на имейла ти.");
    const m = izvestieZaNovaSreshta({ ...base, pokana: false })!;
    expect(m.body).not.toContain("е на имейла ти");
    expect(m.body).toContain("Поканата за Google Календар не тръгна");
  });

  it("сетърът записа същия час за същия човек втори път (не е нов ред) → без второ „имаш нова среща“", () => {
    const z = { ...base, zapisa: { kind: "chovek" as const, id: "m-sezer", name: "Сезер Дурмуш" } };
    expect(izvestieZaNovaSreshta({ ...z, nova: true })).not.toBeNull();
    expect(izvestieZaNovaSreshta({ ...z, nova: false })).toBeNull();
  });
});
