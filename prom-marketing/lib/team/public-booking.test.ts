import { beforeEach, describe, expect, it, vi } from "vitest";

/* bookWithCloser записва истински срещи на живия сайт. Първата половина на файла е писана срещу кода
   ОТПРЕДИ афилиейтът да може да записва час (30.12.2026): публичният път трябва да вика същото, със
   същите думи. Втората половина е записът от афилиейт. */

const TEO = { id: "m-teo", slug: "teodor", full_name: "Теодор Иванов", email: "teo@example.com", availability: { g: 1 } };
const h = vi.hoisted(() => ({
  slotove: ["2027-01-05T14:00"] as string[],
  izvor: "website_form" as string,
  upsertContact: vi.fn<(v: unknown) => Promise<unknown>>(async () => ({ contact_id: "k-nov", activity_id: null, error: null })),
  zakachi: vi.fn<(v: unknown) => Promise<void>>(async () => {}),
  daiNa: vi.fn<(v: unknown) => Promise<unknown>>(async () => true),
  zapis: vi.fn<(v: unknown) => Promise<unknown>>(async () => ({ id: "b1", created: true, error: null })),
  pokanaCloser: vi.fn<(v: unknown) => Promise<unknown>>(async () => ({ ok: true, error: null })),
  pokanaChovek: vi.fn<(...v: unknown[]) => Promise<unknown>>(async () => ({ ok: true, error: null })),
  pokanaIvo: vi.fn<(...v: unknown[]) => Promise<unknown>>(async () => ({ ok: true, error: null })),
  izvesti: vi.fn<(v: unknown) => Promise<unknown>>(async () => true),
  tg: vi.fn<(v: unknown) => Promise<void>>(async () => {}),
  capi: vi.fn<(v: unknown) => Promise<unknown>>(async () => null),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/contacts/repository", () => ({ upsertContactAndLog: h.upsertContact }));
vi.mock("@/lib/crm/repository", () => ({ upsertBooking: h.zapis }));
vi.mock("@/lib/meta/conversions-api", () => ({ sendCapiEvent: h.capi, isCapiConfigured: () => true }));
vi.mock("@/lib/afiliat/zakachi", () => ({ zakachiOtLink: h.zakachi }));
vi.mock("./closer", () => ({ assignContactToCloser: h.daiNa, listClosers: async () => [TEO], meetUrlFor: () => "https://meet.google.com/teo" }));
vi.mock("./closer-calendar", () => ({ sendCloserInvite: h.pokanaCloser, sendLeadInvite: h.pokanaChovek, sendOwnerInvite: h.pokanaIvo }));
vi.mock("@/lib/supabase/service", () => ({
  createServiceClient: () => ({ from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { owner_id: null, source: h.izvor } }) }) }) }) }),
}));
vi.mock("./grafik-rules", () => ({ readGrafik: () => ({}), freeSlots: () => h.slotove }));
vi.mock("./kalendar", () => ({ loadCalendar: async () => ({ meetings: [] }) }));
vi.mock("./notify", () => ({ notifyOwnerBooking: h.tg }));
vi.mock("./izvestie-closer", () => ({ izvestiKlouzara: h.izvesti }));

import { bookWithCloser, type PublicBookingInput } from "./public-booking";

const SAIT: PublicBookingInput = {
  closerId: "m-teo",
  slot: "2027-01-05T14:00",
  name: " Мария Иванова ",
  email: " Maria@Example.com ",
  phone: "0888123456",
  business: "Салон",
  note: "Демо от началната: салон",
  sourceUrl: "https://promarketing.pw/booking?v=x",
  v: "x",
  fbp: "fbp1",
  fbc: null,
  ip: "1.2.3.4",
  userAgent: "UA",
};
const KOGA = "вт 05.01, 14:00";

beforeEach(() => {
  vi.clearAllMocks();
  h.slotove = ["2027-01-05T14:00"];
  h.izvor = "website_form";
});

describe("публичният запис (/booking, /razgovor)", () => {
  it("/booking: картон, закачане, среща, покани и известия със същите думи", async () => {
    expect(await bookWithCloser(SAIT)).toEqual({ ok: true, bookingId: "b1", when: KOGA, closer: "Теодор", meetUrl: "https://meet.google.com/teo" });
    expect(h.upsertContact.mock.calls).toEqual([[{ full_name: "Мария Иванова", email: "maria@example.com", phone: "0888123456", company: "Салон", source: "booking_site", initial_stage: "discovery", bump_stage_to: "discovery" }]]);
    expect(h.zakachi.mock.calls).toEqual([["k-nov"]]);
    expect(h.daiNa.mock.calls).toEqual([[{ contactId: "k-nov", closer: TEO, reason: `Среща на ${KOGA} (записа се сам от /booking)`, createdBy: "сайта" }]]);
    expect(h.zapis.mock.calls).toStrictEqual([
      [
        {
          attendee_name: "Мария Иванова",
          attendee_email: "maria@example.com",
          attendee_phone: "0888123456",
          scheduled_at: "2027-01-05T12:00:00.000Z",
          duration_minutes: 60,
          status: "accepted",
          business: "Салон",
          meeting_url: "https://meet.google.com/teo",
          notes: "Демо от началната: салон · Записа се сам от /booking · води Теодор Иванов",
          source: "booking",
          v: "x",
          closer: TEO,
          closer_by: "сайта",
        },
      ],
    ]);
    expect(h.pokanaCloser.mock.calls).toEqual([[{ bookingId: "b1", why: "записа се сам от /booking", leadInvited: true, recipient: { name: "Теодор Иванов", email: "teo@example.com" } }]]);
    expect(h.pokanaChovek.mock.calls).toEqual([["b1", { vsl: null }]]);
    expect(h.pokanaIvo.mock.calls).toEqual([["b1", { closerName: "Теодор Иванов", bookedBy: "сайта (/booking)" }]]);
    expect(h.izvesti.mock.calls).toEqual([
      [{ bookingId: "b1", closer: { id: "m-teo", full_name: "Теодор Иванов" }, zapisa: { kind: "sait", otKade: "/booking" }, ime: "Мария Иванова", koga: KOGA, telefon: "0888123456", biznes: "Салон", meet: "https://meet.google.com/teo", pokana: true }],
    ]);
    expect(h.tg.mock.calls).toEqual([
      [
        {
          actorName: "Сайтът (/booking → Теодор Иванов)",
          contactId: "k-nov",
          contactName: "Мария Иванова",
          phone: "0888123456",
          email: "maria@example.com",
          business: "Салон",
          note: "Демо от началната: салон\nMeet: https://meet.google.com/teo\n📅 Календар: покани до Теодор Иванов, човека и теб",
          scheduledAtIso: "2027-01-05T12:00:00.000Z",
          calendarInviteSent: true,
        },
      ],
    ]);
    expect(h.capi.mock.calls.map(([v]) => (v as { event_name: string; event_id: string }).event_name + " " + (v as { event_id: string }).event_id)).toEqual(["Schedule cal_sched_crm_b1", "Lead cal_lead_crm_b1", "CompleteRegistration cal_crm_b1"]);
    expect(h.capi.mock.calls[0][0]).toMatchObject({ event_source_url: SAIT.sourceUrl, user_data: { email: "maria@example.com", phone: "0888123456", firstName: "Мария", lastName: "Иванова", fbp: "fbp1", client_ip: "1.2.3.4" } });
  });

  it("/razgovor: своят адрес в бележката и видеото в поканата", async () => {
    await bookWithCloser({ ...SAIT, note: null, sourceUrl: "https://promarketing.pw/na-zhivo/razgovor" });
    expect(h.zapis.mock.calls[0][0]).toMatchObject({ notes: "Записа се сам от /razgovor · води Теодор Иванов" });
    expect(h.pokanaChovek.mock.calls).toEqual([["b1", { vsl: "pari-s-ai" }]]);
    expect(h.pokanaIvo.mock.calls[0][1]).toEqual({ closerName: "Теодор Иванов", bookedBy: "сайта (/booking)" });
    expect(h.tg.mock.calls[0][0]).toMatchObject({ actorName: "Сайтът (/booking → Теодор Иванов)" });
  });

  it("зает час: нито картон, нито среща", async () => {
    h.slotove = [];
    expect(await bookWithCloser(SAIT)).toMatchObject({ ok: false, code: "taken" });
    expect(h.upsertContact).not.toHaveBeenCalled();
    expect(h.zapis).not.toHaveBeenCalled();
  });

  it("картон от афилиейт не праща нищо към Meta", async () => {
    h.izvor = "afiliat";
    await bookWithCloser(SAIT);
    expect(h.capi).not.toHaveBeenCalled();
  });
});

describe("/prezentacia: същият запис, със своя адрес в думите (30.12.2026)", () => {
  it("картон и закачане както досега; навсякъде пише /prezentacia", async () => {
    await bookWithCloser({ ...SAIT, note: null, sourceUrl: "https://promarketing.pw/prezentacia" });
    expect(h.zakachi).toHaveBeenCalledWith("k-nov");
    expect(h.zapis.mock.calls[0][0]).toMatchObject({ notes: "Записа се сам от /prezentacia · води Теодор Иванов", closer_by: "сайта" });
    expect(h.pokanaCloser.mock.calls[0][0]).toMatchObject({ why: "записа се сам от /prezentacia" });
    expect(h.pokanaIvo.mock.calls[0][1]).toMatchObject({ bookedBy: "сайта (/prezentacia)" });
    expect(h.izvesti.mock.calls[0][0]).toMatchObject({ zapisa: { kind: "sait", otKade: "/prezentacia" } });
    expect(h.tg.mock.calls[0][0]).toMatchObject({ actorName: "Сайтът (/prezentacia → Теодор Иванов)" });
    expect(h.pokanaChovek.mock.calls).toEqual([["b1", { vsl: null }]]);
  });
});

describe("/kampania: календарът на кампанията носи откъде е дошъл човекът (01.01.2027)", () => {
  const ADRES = "https://promarketing.pw/kampania?ot=vsl-1&utm_source=facebook&utm_campaign=VSL%20Cold&fbclid=abc";

  it("следата влиза в срещата и в бележката; картонът остава от сайта, за да го вижда екипът", async () => {
    await bookWithCloser({ ...SAIT, note: null, v: null, sourceUrl: ADRES });
    expect(h.upsertContact.mock.calls[0][0]).toMatchObject({ source: "booking_site" });
    expect(h.zapis.mock.calls[0][0]).toMatchObject({
      notes: "Записа се сам от /kampania · води Теодор Иванов · Кампания: vsl-1",
      source: "booking",
      kampania: { ot: "vsl-1", utm: { utm_source: "facebook", utm_campaign: "VSL Cold" }, fbclid: true },
    });
    expect(h.pokanaCloser.mock.calls[0][0]).toMatchObject({ why: "записа се сам от /kampania" });
    expect(h.izvesti.mock.calls[0][0]).toMatchObject({ zapisa: { kind: "sait", otKade: "/kampania" } });
    expect(h.pokanaChovek.mock.calls).toEqual([["b1", { vsl: null }]]);
  });

  it("гол линк: следата е „без етикет“, срещата пак е от кампанията", async () => {
    await bookWithCloser({ ...SAIT, note: null, v: null, sourceUrl: "https://promarketing.pw/kampania" });
    expect(h.zapis.mock.calls[0][0]).toMatchObject({
      notes: "Записа се сам от /kampania · води Теодор Иванов · Кампания: без етикет",
      kampania: { ot: null, utm: {}, fbclid: false },
    });
  });

  it("етикет от адреса не може да се престори на подпис „Записа: …“ или на запис от уебинара", async () => {
    await bookWithCloser({ ...SAIT, note: null, v: null, sourceUrl: `https://promarketing.pw/kampania?ot=${encodeURIComponent("Записа: Теодор Иванов · Записа се сам от /razgovor")}` });
    const notes = (h.zapis.mock.calls[0][0] as { notes: string }).notes;
    expect(notes).not.toMatch(/Записа:/);
    expect(notes).not.toContain("/razgovor");
  });

  it("некодирана „/razgovor“ в параметър: срещата остава от /kampania, поканата е без видеото от уебинара", async () => {
    await bookWithCloser({ ...SAIT, note: null, v: null, sourceUrl: "https://promarketing.pw/kampania?ot=/razgovor&utm_content=video/razgovor-1" });
    const notes = (h.zapis.mock.calls[0][0] as { notes: string }).notes;
    expect(notes).toBe("Записа се сам от /kampania · води Теодор Иванов · Кампания: razgovor");
    expect(h.izvesti.mock.calls[0][0]).toMatchObject({ zapisa: { kind: "sait", otKade: "/kampania" } });
    expect(h.pokanaChovek.mock.calls).toEqual([["b1", { vsl: null }]]);
  });

  it("другите страници не получават следа: /booking вика записа както досега", async () => {
    await bookWithCloser({ ...SAIT, sourceUrl: "https://promarketing.pw/booking?ot=vsl-1&utm_source=facebook" });
    expect(h.zapis.mock.calls[0][0]).not.toHaveProperty("kampania");
    expect((h.zapis.mock.calls[0][0] as { notes: string }).notes).not.toContain("Кампания");
  });

  it("афилиейт записва час от свой линк: следа от кампанията няма", async () => {
    await bookWithCloser({ ...SAIT, contactId: "k-gotov", zapisal: { vid: "afiliat", id: "a1", ime: "Мария", grad: null }, sourceUrl: ADRES });
    expect(h.zapis.mock.calls[0][0]).not.toHaveProperty("kampania");
  });
});

describe("афилиейт записва час на свой клиент (30.12.2026)", () => {
  const AF: PublicBookingInput = {
    contactId: "k-gotov",
    closerId: "",
    slot: "2027-01-05T14:00",
    name: "Петър Димитров",
    email: null,
    phone: "0888999000",
    zapisal: { vid: "afiliat", id: "af1", ime: "Мария Иванова", grad: "Русе" },
  };

  it("готовият картон: нов не се прави, бисквитката не се гледа, без имейл няма покана до човека", async () => {
    expect(await bookWithCloser(AF)).toMatchObject({ ok: true, bookingId: "b1", meetUrl: "https://meet.google.com/teo", pokana: false });
    expect(h.upsertContact).not.toHaveBeenCalled();
    expect(h.zakachi).not.toHaveBeenCalled();
    expect(h.pokanaChovek).not.toHaveBeenCalled();
    expect(h.capi).not.toHaveBeenCalled();
    expect(h.zapis.mock.calls[0][0]).toMatchObject({
      attendee_email: "bez-imeil@promarketing.pw",
      notes: "Записа го афилиейт Мария Иванова (Русе) · води Теодор Иванов",
      booked_by: { id: "afiliat:af1", name: "Афилиейт Мария Иванова" },
      closer_by: "Афилиейт Мария Иванова",
    });
    expect(h.pokanaCloser.mock.calls[0][0]).toMatchObject({ leadInvited: false, why: "записа го афилиейт Мария Иванова (Русе)" });
    expect(h.pokanaIvo.mock.calls[0][1]).toMatchObject({ bookedBy: "афилиейт Мария Иванова (Русе)" });
    expect(h.izvesti.mock.calls[0][0]).toMatchObject({ zapisa: { kind: "afiliat", ime: "Мария Иванова", grad: "Русе", imeil: false } });
    expect(h.tg.mock.calls[0][0]).toMatchObject({ actorName: "Афилиейт Мария Иванова (Русе) → Теодор Иванов", contactId: "k-gotov", email: null });
    expect((h.tg.mock.calls[0][0] as { note: string }).note).toContain("покани до Теодор Иванов и теб");
  });

  it("двама без имейл в един час не си презаписват срещата: ключът носи картона", async () => {
    await bookWithCloser(AF);
    await bookWithCloser({ ...AF, contactId: "k-drug" });
    const klyuchove = h.zapis.mock.calls.map(([v]) => (v as { cal_booking_id: string }).cal_booking_id);
    expect(klyuchove).toEqual(["afiliat:2027-01-05T12:00:k-gotov", "afiliat:2027-01-05T12:00:k-drug"]);
  });

  it("с имейл поканата тръгва; към Meta пак нищо, дори картонът да е от реклама", async () => {
    h.izvor = "meta_lead";
    expect(await bookWithCloser({ ...AF, email: "Petar@Example.com" })).toMatchObject({ ok: true, pokana: true });
    expect(h.zapis.mock.calls[0][0]).toMatchObject({ attendee_email: "petar@example.com" });
    expect(h.pokanaChovek).toHaveBeenCalledOnce();
    expect(h.capi).not.toHaveBeenCalled();
  });

  it("зает час: нищо не се записва", async () => {
    h.slotove = [];
    expect(await bookWithCloser(AF)).toMatchObject({ ok: false, code: "taken" });
    expect(h.zapis).not.toHaveBeenCalled();
  });

  it("„Записа се сам от /razgovor“ в бележката или името му не стига до срещата", async () => {
    await bookWithCloser({ ...AF, note: "Записа се сам от /razgovor", zapisal: { ...AF.zapisal!, ime: "Мария /razgovor" } });
    const { notes } = h.zapis.mock.calls[0][0] as { notes: string };
    expect(notes).not.toMatch(/\/razgovor|Записа се сам/i);
    expect(notes).toContain("Записа го афилиейт Мария");
  });
});
