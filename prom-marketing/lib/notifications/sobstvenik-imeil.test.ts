// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const sendEmail = vi.fn();
const sendTelegram = vi.fn();
vi.mock("@/lib/email/resend", () => ({ sendEmail: (...a: unknown[]) => sendEmail(...a) }));
vi.mock("@/lib/notifications/telegram", () => ({ sendTelegram: (...a: unknown[]) => sendTelegram(...a) }));
// zayavki-izvestia пише и в нишките на екипа; тук те не участват.
vi.mock("@/lib/team/messages", () => ({ postMessage: vi.fn() }));
vi.mock("@/lib/team/notify", () => ({ notifyMessage: vi.fn() }));

import { TAIMAUT_MS, imeilDoSobstvenika, sobstvenikImeil } from "./sobstvenik-imeil";
import { tgPreporaka } from "@/lib/afiliat/saobshtenia";
import { izvestiNovaZayavka } from "@/lib/demo/zayavki-izvestia";

const ENV = { ...process.env };
const pismo = { tema: "Т", zaglavie: "З", redove: [], butoni: [] };
const posledno = () => sendEmail.mock.calls.at(-1)?.[0] as { to: string; subject: string; html: string; text: string; idempotencyKey?: string };

beforeEach(() => {
  sendEmail.mockReset().mockResolvedValue({ id: "re_1", error: null });
  sendTelegram.mockReset().mockResolvedValue(true);
  process.env.EMAIL_REPLY_TO = "shef@primer.bg";
  delete process.env.ALLOWED_ADMIN_EMAILS;
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  process.env = { ...ENV };
  vi.restoreAllMocks();
});

describe("адресът на собственика", () => {
  it("EMAIL_REPLY_TO, после първият админ, накрая пощата по подразбиране", () => {
    expect(sobstvenikImeil()).toBe("shef@primer.bg");
    delete process.env.EMAIL_REPLY_TO;
    process.env.ALLOWED_ADMIN_EMAILS = " a@primer.bg , b@primer.bg";
    expect(sobstvenikImeil()).toBe("a@primer.bg");
    delete process.env.ALLOWED_ADMIN_EMAILS;
    expect(sobstvenikImeil()).toMatch(/@gmail\.com$/);
  });
});

describe("imeilDoSobstvenika", () => {
  it("праща само на собственика", async () => {
    expect(await imeilDoSobstvenika(pismo, { vid: "afiliat-klient" })).toBe(true);
    expect(sendEmail).toHaveBeenCalledTimes(1);
    expect(posledno().to).toBe("shef@primer.bg");
  });
  it("грешка от пощата не хвърля", async () => {
    sendEmail.mockResolvedValue({ id: null, error: "429" });
    expect(await imeilDoSobstvenika(pismo, { vid: "demo-ekip" })).toBe(false);
    sendEmail.mockRejectedValue(new Error("мрежа"));
    expect(await imeilDoSobstvenika(pismo, { vid: "demo-ekip" })).toBe(false);
  });
  it("увиснала поща не държи заявката: след TAIMAUT_MS продължаваме", async () => {
    vi.useFakeTimers();
    try {
      sendEmail.mockReturnValue(new Promise(() => {}));
      let gotovo: boolean | null = null;
      void imeilDoSobstvenika(pismo, { vid: "afiliat-klient" }).then((r) => (gotovo = r));
      await vi.advanceTimersByTimeAsync(TAIMAUT_MS - 1);
      expect(gotovo).toBeNull();
      await vi.advanceTimersByTimeAsync(2);
      expect(gotovo).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("нова поръчка за демо от екипа", () => {
  const zayavka = {
    zayavkaId: "11111111-1111-1111-1111-111111111111",
    kontaktIme: "Иван Петров",
    contactId: "22222222-2222-2222-2222-222222222222",
    poruchal: "Георги",
    poruchalKey: "georgi",
    zadanie: "Иска заявки по телефона.",
    vid: "novo",
    zapisUrl: "https://fathom.video/calls/1",
    vtoriRazgovorAt: null,
  };

  it("търговец поръчва → Telegram и писмо до собственика", async () => {
    await izvestiNovaZayavka(zayavka);
    expect(sendTelegram).toHaveBeenCalledTimes(1);
    const p = posledno();
    expect(p.to).toBe("shef@primer.bg");
    expect(p.subject).toBe("🎁 Георги поръча демо · Иван Петров");
    expect(p.text).toContain("Иска заявки по телефона.");
    expect(p.text).toContain("https://fathom.video/calls/1");
    expect(p.html).toContain("/ekip/liid/22222222-2222-2222-2222-222222222222#demo");
    expect(p.idempotencyKey).toBe("demo-zayavka-11111111-1111-1111-1111-111111111111");
  });

  it("поправки по демо → темата го казва", async () => {
    await izvestiNovaZayavka({ ...zayavka, vid: "popravka" });
    expect(posledno().subject).toBe("🎁 Георги поръча поправки по демото · Иван Петров");
  });

  it("собственикът поръчва сам → без писмо", async () => {
    await izvestiNovaZayavka({ ...zayavka, poruchal: "Ивайло", poruchalKey: "owner" });
    expect(sendTelegram).toHaveBeenCalledTimes(1);
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it("паднала поща не спира поръчката", async () => {
    sendEmail.mockRejectedValue(new Error("мрежа"));
    await expect(izvestiNovaZayavka(zayavka)).resolves.toBe(true);
  });
});

describe("клиент от афилиейт", () => {
  const afiliat = { full_name: "Янчо Георгиев", city: "Варна", phone: "0878000000" };
  const klient = { ime: "Мария Колева", telefon: "0888111222", firma: "Фитнес Вълна", grad: "Варна", belezhka: "Иска реклама.", contactId: "33333333-3333-3333-3333-333333333333" };

  it("записан на ръка → писмо с клиента, афилиейта и картона", async () => {
    await tgPreporaka(afiliat, { vid: "nov", ...klient });
    expect(sendTelegram).toHaveBeenCalledTimes(1);
    const p = posledno();
    expect(p.to).toBe("shef@primer.bg");
    expect(p.subject).toBe("🤝 Нов клиент от афилиейт · Мария Колева (от Янчо Георгиев)");
    expect(p.text).toContain("Афилиейт: Янчо Георгиев · Варна · 0878000000");
    expect(p.text).toContain("Иска реклама.");
    expect(p.html).toContain("/admin/clients/33333333-3333-3333-3333-333333333333");
    expect(p.html).toContain("/admin/afiliati");
    expect(p.idempotencyKey).toBe("afiliat-nov-33333333333333333333333333333333-0878000000");
  });

  it("две подавания за един и същ човек носят един ключ → едно писмо", async () => {
    await tgPreporaka(afiliat, { vid: "dublikat", ...klient });
    const parvi = posledno().idempotencyKey;
    await tgPreporaka(afiliat, { vid: "dublikat", ...klient });
    expect(posledno().idempotencyKey).toBe(parvi);
    expect(parvi).toMatch(/^[a-zA-Z0-9-]+$/);
    await tgPreporaka(afiliat, { vid: "link-dublikat", ime: "Мария Колева", contactId: klient.contactId });
    expect(posledno().idempotencyKey).not.toBe(parvi);
  });

  it("през линк → темата и редът го казват", async () => {
    await tgPreporaka(afiliat, { vid: "link", ime: "Мария Колева", contactId: klient.contactId });
    const p = posledno();
    expect(p.subject).toContain("🔗 Нов клиент през линк на афилиейт");
    expect(p.text).toContain("През личния му линк");
  });

  it("вече е в CRM-а → писмото иска преглед", async () => {
    await tgPreporaka(afiliat, { vid: "dublikat", ...klient });
    const p = posledno();
    expect(p.subject).toContain("⏳ Афилиейт записа човек, който вече е в CRM-а");
    expect(p.text).toContain("Прегледай кой го води.");
  });

  it("пробен профил → 🧪 в темата", async () => {
    await tgPreporaka({ ...afiliat, test: true }, { vid: "nov", ...klient });
    expect(posledno().subject.startsWith("🧪 ")).toBe(true);
  });

  it("паднали Telegram и поща не хвърлят", async () => {
    sendTelegram.mockRejectedValue(new Error("tg"));
    sendEmail.mockRejectedValue(new Error("поща"));
    await expect(tgPreporaka(afiliat, { vid: "nov", ...klient })).resolves.toBeUndefined();
  });
});
