import { describe, expect, it } from "vitest";
import {
  PAZENI_KLYUCHOVE,
  closerNaSreshta,
  meetSmenen,
  pazenMeetLink,
  readZamrazenCloser,
  slejRawPayload,
  sreshtataENa,
  zamraziCloser,
  zapisaOt,
  type CloserChlen,
} from "./sreshta-closer-rules";

const DZHORDZH: CloserChlen = { id: "fe84af72-1344-4331-9730-445fc096b87c", full_name: "Джордж Мандаджиев", role: "sales" };
const TEO: CloserChlen = { id: "434b6246-aec8-4c5b-9ac1-68d7b839fbfe", full_name: "Теодор", role: "sales" };
const SEZER: CloserChlen = { id: "afaa6e3d-00e6-46c0-9a9f-4e2b9dab63c5", full_name: "Сезер Дурмуш", role: "setter" };
const ELENA: CloserChlen = { id: "90e6217b-d622-4313-b068-8d8823195e41", full_name: "Елена", role: "setter" };
const MEMBERS = new Map([DZHORDZH, TEO, SEZER, ELENA].map((m) => [m.id, m]));

const zamrazen = (c: CloserChlen | null) => ({ closer: { id: c?.id ?? null, name: c?.full_name ?? null, at: "2026-12-11T10:00:00.000Z", by: "Сезер Дурмуш" } });

describe("readZamrazenCloser — клоузърът, замразен в срещата", () => {
  it("няма ключ → undefined (старите срещи вървят по картона)", () => {
    expect(readZamrazenCloser({ source: "ekip" })).toBeUndefined();
    expect(readZamrazenCloser(null)).toBeUndefined();
    expect(readZamrazenCloser("нещо")).toBeUndefined();
  });

  it("чете id, име, кога и от кого", () => {
    expect(readZamrazenCloser(zamrazen(TEO))).toEqual({ id: TEO.id, name: "Теодор", at: "2026-12-11T10:00:00.000Z", by: "Сезер Дурмуш" });
  });

  it("id null и JSON null значат „без клоузър“ (замразено), не „не знам“", () => {
    expect(readZamrazenCloser(zamrazen(null))).toMatchObject({ id: null, name: null });
    expect(readZamrazenCloser({ closer: null })).toMatchObject({ id: null });
  });

  it("счупена стойност (не обект) се пренебрегва — както няма ключ", () => {
    expect(readZamrazenCloser({ closer: "Теодор" })).toBeUndefined();
  });
});

describe("zamraziCloser — стойността при записа", () => {
  it("клоузърът с името и кой го замразява", () => {
    const now = new Date("2026-12-11T15:00:00.000Z");
    expect(zamraziCloser(TEO, "сайта", now)).toEqual({ id: TEO.id, name: "Теодор", at: "2026-12-11T15:00:00.000Z", by: "сайта" });
  });

  it("null = води Ивайло; празното „кой“ става „система“", () => {
    expect(zamraziCloser(null, " ")).toMatchObject({ id: null, name: null, by: "система" });
  });
});

describe("closerNaSreshta — кой води срещата", () => {
  it("замразеният клоузър печели срещу сегашния собственик на картона", () => {
    expect(closerNaSreshta(zamrazen(TEO), DZHORDZH, MEMBERS)).toEqual({ closerId: TEO.id, closer: "Теодор" });
  });

  it("картонът е освободен (без собственик) — клоузърът на срещата остава", () => {
    expect(closerNaSreshta(zamrazen(DZHORDZH), null, MEMBERS)).toEqual({ closerId: DZHORDZH.id, closer: "Джордж Мандаджиев" });
  });

  it("картонът е даден на сетър — клоузърът на срещата остава", () => {
    expect(closerNaSreshta(zamrazen(TEO), SEZER, MEMBERS)).toEqual({ closerId: TEO.id, closer: "Теодор" });
  });

  it("замразеният вече не е клоузър (друга роля, неактивен) — пак се показва, историята не се губи", () => {
    expect(closerNaSreshta(zamrazen({ ...ELENA, role: "sales" }), null, MEMBERS)).toEqual({ closerId: ELENA.id, closer: "Елена" });
  });

  it("преименуван член → сегашното име; изтрит → името от срещата", () => {
    const renamed = new Map([[TEO.id, { full_name: "Теодор Стоев" }]]);
    expect(closerNaSreshta(zamrazen(TEO), null, renamed)).toEqual({ closerId: TEO.id, closer: "Теодор Стоев" });
    expect(closerNaSreshta(zamrazen(TEO), null, new Map())).toEqual({ closerId: TEO.id, closer: "Теодор" });
  });

  it("id null = без клоузър, дори картонът да е на клоузър", () => {
    expect(closerNaSreshta(zamrazen(null), DZHORDZH, MEMBERS)).toEqual({ closerId: null, closer: null });
    expect(closerNaSreshta({ closer: null }, DZHORDZH, MEMBERS)).toEqual({ closerId: null, closer: null });
  });

  it("без ключ → по собственика на картона, само ако е клоузър (както досега)", () => {
    expect(closerNaSreshta({ source: "booking" }, DZHORDZH, MEMBERS)).toEqual({ closerId: DZHORDZH.id, closer: "Джордж Мандаджиев" });
    expect(closerNaSreshta({ source: "ekip" }, SEZER, MEMBERS)).toEqual({ closerId: null, closer: null });
    expect(closerNaSreshta(null, null, MEMBERS)).toEqual({ closerId: null, closer: null });
  });
});

describe("zapisaOt — кой записа срещата", () => {
  it("raw_payload.booked_by печели пред подписа", () => {
    expect(zapisaOt({ booked_by: { id: SEZER.id, name: "Сезер Дурмуш" }, notes: "Записа: Теодор" })).toBe("Сезер Дурмуш");
  });

  it("без booked_by — подписът „Записа: …“, спира на · и на скоба", () => {
    expect(zapisaOt({ notes: "🌙 Късен час · Записа: Сезер Дурмуш" })).toBe("Сезер Дурмуш");
    expect(zapisaOt({ notes: "Записа: Димитър (върна обаждане) · друго" })).toBe("Димитър");
    expect(zapisaOt({ booked_by: { id: "owner", name: " " }, notes: "Записа: Теодор" })).toBe("Теодор");
  });

  it("„Записа се сам“ не е подпис; няма нищо → null", () => {
    expect(zapisaOt({ notes: "Записа се сам от /booking · води Теодор" })).toBeNull();
    expect(zapisaOt({ source: "hermes" })).toBeNull();
    expect(zapisaOt(null)).toBeNull();
  });
});

describe("slejRawPayload — повторен запис на същата среща", () => {
  const STAR = {
    source: "ekip",
    notes: "Иска CRM · Записа: Сезер Дурмуш",
    cal_uid: "abc",
    closer: zamrazen(TEO).closer,
    booked_by: { id: SEZER.id, name: "Сезер Дурмуш" },
    owner_invite: { uid: "ekip-1", closer: "Теодор", booked_by: "Сезер Дурмуш" },
    lead_invite: { uid: "lead-1" },
    closer_invite: { uid: "sreshta-1", to: "teodor@example.com" },
    gcal_event_id: "g1",
    gcal_added_at: "2026-12-10T10:00:00.000Z",
    v: "pismo-3",
    team_notes: [{ at: "2026-12-10T11:00:00.000Z", by: "Сезер Дурмуш", text: "звъни след 17" }],
    msgs: { den_predi: { at: "2026-12-10T08:00:00.000Z", by: "Сезер Дурмуш", for: "2026-12-11T10:00:00.000Z" } },
    outcome: { kind: "offered" },
    za_ekipa: true,
    meet_smenen: { url: "https://meet.google.com/vjg-knvv-oeq", closer_id: TEO.id, at: "2026-12-31T10:00:00.000Z", by: "Ивайло" },
    kampania: { ot: "vsl-1", utm: { utm_source: "facebook" }, fbclid: true },
    moved_to: { booking_id: "x" },
  };

  it("пази всичко важно, което новият запис не носи (синхронът на календара)", () => {
    const nov = slejRawPayload(STAR, { source: "hermes", notes: "Cal.com среща", cal_uid: null });
    for (const k of PAZENI_KLYUCHOVE) expect(nov[k]).toEqual(STAR[k]);
    expect(nov.source).toBe("hermes");
    expect(nov.cal_uid).toBeNull();
    // Подписът се прехвърля в края на новата бележка.
    expect(nov.notes).toBe("Cal.com среща · Записа: Сезер Дурмуш");
    // Не-пазените ключове на стария запис не се връщат (новият описва срещата наново).
    expect(nov.moved_to).toBeUndefined();
  });

  it("изрично подадената нова стойност печели (и closer: null = води Ивайло)", () => {
    const novClouzer = zamraziCloser(DZHORDZH, "Теодор", new Date("2026-12-11T16:00:00.000Z"));
    const a = slejRawPayload(STAR, { source: "ekip", notes: "Записа: Теодор", closer: novClouzer, booked_by: { id: TEO.id, name: "Теодор" } });
    expect(a.closer).toEqual(novClouzer);
    expect(a.booked_by).toEqual({ id: TEO.id, name: "Теодор" });
    expect(a.notes).toBe("Записа: Теодор");
    const b = slejRawPayload(STAR, { source: "ekip", closer: null });
    expect(b.closer).toBeNull();
  });

  it("замразеното „без клоузър“ (null) също се пази; празни стари ключове не се копират", () => {
    const nov = slejRawPayload({ closer: null, gcal_event_id: null, notes: null }, { source: "hermes", notes: null });
    expect("closer" in nov).toBe(true);
    expect(nov.closer).toBeNull();
    expect("gcal_event_id" in nov).toBe(false);
    expect(nov.notes).toBeNull();
  });

  it("новата бележка празна → остава само подписът; подписана вече → не се дублира", () => {
    expect(slejRawPayload({ notes: "Записа: Теодор" }, { notes: null }).notes).toBe("Записа: Теодор");
    expect(slejRawPayload({ notes: "Записа: Теодор" }, { notes: "x · Записа: Сезер Дурмуш" }).notes).toBe("x · Записа: Сезер Дурмуш");
  });

  it("без стар запис (нова среща) — новият както е", () => {
    expect(slejRawPayload(null, { source: "booking", notes: "Записа се сам от /booking · води Теодор" })).toEqual({
      source: "booking",
      notes: "Записа се сам от /booking · води Теодор",
    });
  });
});

describe("„моите срещи“ в Продажби следват водещия срещата (15.12.2026)", () => {
  const z = (id: string | null) => ({ closer: id ? { id, name: "x", at: "", by: "сайта" } : null });
  it("замразен при мен → моя, и картонът да е при сетъра", () => {
    expect(sreshtataENa(z("m-teo"), "m-teo", false)).toBe(true);
  });
  it("замразен при друг или при Ивайло → не е моя, и картонът да е мой", () => {
    expect(sreshtataENa(z("m-g"), "m-teo", true)).toBe(false);
    expect(sreshtataENa(z(null), "m-teo", true)).toBe(false);
  });
  it("без замразен (стара среща) → по картона", () => {
    expect(sreshtataENa({ notes: "x" }, "m-teo", true)).toBe(true);
    expect(sreshtataENa({ notes: "x" }, "m-teo", false)).toBe(false);
  });
});

describe("pazenMeetLink — сменен Meet линк не се връща при повторен запис", () => {
  const TEO_LINK = "https://meet.google.com/vjg-knvv-oeq";
  const sled = meetSmenen(TEO_LINK, TEO.id, "Ивайло", new Date("2026-12-31T10:00:00Z"));
  it("следата носи линка, клоузъра, кога и кой", () => {
    expect(sled).toEqual({ url: TEO_LINK, closer_id: TEO.id, at: "2026-12-31T10:00:00.000Z", by: "Ивайло" });
  });
  it("срещата още е при клоузъра, за когото е сменен линкът → линкът се пази", () => {
    expect(pazenMeetLink({ ...zamrazen(TEO), meet_smenen: sled })).toBe(TEO_LINK);
  });
  it("повторен запис без клоузър: слетият raw_payload пази и клоузъра, и следата", () => {
    const slyat = slejRawPayload({ ...zamrazen(TEO), meet_smenen: sled }, { source: "hermes", notes: null });
    expect(pazenMeetLink(slyat)).toBe(TEO_LINK);
  });
  it("срещата вече е при друг (или при Ивайло) → старият сменен линк не важи", () => {
    expect(pazenMeetLink({ ...zamrazen(DZHORDZH), meet_smenen: sled })).toBeNull();
    expect(pazenMeetLink({ ...zamrazen(null), meet_smenen: sled })).toBeNull();
    expect(pazenMeetLink({ meet_smenen: sled })).toBeNull();
  });
  it("без следа или със счупена следа → нищо", () => {
    expect(pazenMeetLink(zamrazen(TEO))).toBeNull();
    expect(pazenMeetLink({ ...zamrazen(TEO), meet_smenen: { url: "meet.google.com/x", closer_id: TEO.id } })).toBeNull();
    expect(pazenMeetLink({ ...zamrazen(TEO), meet_smenen: "да" })).toBeNull();
    expect(pazenMeetLink(null)).toBeNull();
  });
});
