import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  MB,
  ZAPIS_MIMES,
  extForMime,
  glasovaSleda,
  izberiRecorderMime,
  lipsvaTablica,
  mozheDaChuva,
  normalizeMime,
  prepisEtiket,
  proveriZapis,
  sttKluch,
  sttTekst,
  vreme,
  zapisPat,
} from "./razgovor-zapis-rules";

const C = "2f1b6a3e-1111-4c2d-8e9f-0123456789ab";
const Z = "9a8b7c6d-2222-4e3f-a1b2-c3d4e5f6a7b8";

describe("типове и размери", () => {
  it("познава записите на телефоните и по разширение, когато типът липсва", () => {
    expect(normalizeMime("audio/x-m4a", "call.m4a")).toBe("audio/mp4");
    expect(normalizeMime("", "запис 15.12.amr")).toBe("audio/amr");
    expect(normalizeMime("application/octet-stream", "rec.3gp")).toBe("audio/3gpp");
    expect(normalizeMime("audio/webm;codecs=opus", null)).toBe("audio/webm");
    expect(normalizeMime("audio/mp4", null)).toBe("audio/mp4");
    expect(normalizeMime("image/png", "x.png")).toBeNull();
  });

  it("бъкетът в миграцията приема точно каноничните типове", () => {
    const sql = readFileSync("supabase/migrations/20261215120000_ekip_razgovor_zapisi.sql", "utf8");
    for (const m of ZAPIS_MIMES) expect(sql).toContain(`'${m}'`);
    expect(sql).toMatch(/create table if not exists/);
    expect(sql).toMatch(/on conflict \(id\) do nothing/);
  });

  it("гласова бележка: 3–180 s, до 15 MB; запис на разговор: до 50 MB", () => {
    expect(proveriZapis({ vid: "glasova", mime: "audio/mp4", size: 200_000, sekundi: 12 })).toBeNull();
    expect(proveriZapis({ vid: "glasova", mime: "audio/mp4", size: 20_000, sekundi: 2 })).toMatch(/под 3/);
    expect(proveriZapis({ vid: "glasova", mime: "audio/mp4", size: 16 * MB, sekundi: 60 })).toMatch(/15 MB/);
    expect(proveriZapis({ vid: "razgovor", mime: "", name: "a.m4a", size: 49 * MB })).toBeNull();
    expect(proveriZapis({ vid: "razgovor", mime: "", name: "a.m4a", size: 51 * MB })).toMatch(/50 MB/);
    expect(proveriZapis({ vid: "razgovor", mime: "video/x-msvideo", name: "a.avi", size: 100 })).toMatch(/звуков/);
    expect(proveriZapis({ vid: "drugo", mime: "audio/mp4", size: 100 })).toMatch(/вид/);
    expect(proveriZapis({ vid: "razgovor", mime: "audio/mp4", size: 0 })).toMatch(/празен/);
  });
});

describe("пътищата в бъкета", () => {
  it("само uuid-и и каноничното разширение", () => {
    expect(zapisPat(C, Z, "audio/mp4")).toBe(`${C}/${Z}.m4a`);
    expect(zapisPat(C, Z, "audio/mpeg")).toBe(`${C}/${Z}.mp3`);
    expect(zapisPat("../../etc", Z, "audio/mp4")).toBeNull();
    expect(extForMime("audio/3gpp")).toBe("3gp");
    expect(extForMime("audio/webm")).toBe("webm");
  });
});

describe("кой чува записа", () => {
  it("Ивайло, мениджърът и който го е качил; консултантът и чужд клоузър — не", () => {
    expect(mozheDaChuva({ kind: "owner" }, "m1")).toBe(true);
    expect(mozheDaChuva({ kind: "member", member: { id: "m9", role: "manager" } }, "m1")).toBe(true);
    expect(mozheDaChuva({ kind: "member", member: { id: "m1", role: "setter" } }, "m1")).toBe(true);
    expect(mozheDaChuva({ kind: "member", member: { id: "m2", role: "sales" } }, "m1")).toBe(false);
    expect(mozheDaChuva({ kind: "member", member: { id: "m9", role: "manager", org: "konsultant" } }, "m1")).toBe(false);
    expect(mozheDaChuva({ kind: "member", member: { id: "m1", role: "setter" } }, null)).toBe(false);
  });
});

describe("преписът", () => {
  it("състоянията с думи", () => {
    expect(prepisEtiket("gotov")).toBe("преписан");
    expect(prepisEtiket("chaka")).toMatch(/преписва/);
    expect(prepisEtiket("bez_kluch")).toMatch(/ключ/);
    expect(prepisEtiket("greshka")).toMatch(/не стана/);
    expect(prepisEtiket(null)).toBe("");
  });

  it("текстът от отговора на ElevenLabs", () => {
    expect(sttTekst({ language_code: "bul", text: " Здравейте, звъня ви от… ", words: [] })).toBe("Здравейте, звъня ви от…");
    expect(sttTekst({ transcripts: [{ text: "Аз" }, { text: "Той" }] })).toBe("Аз\nТой");
    expect(sttTekst({ text: "" })).toBeNull();
    expect(sttTekst(null)).toBeNull();
  });

  it("ключът: първо STT, после общият; без ключ — null", () => {
    expect(sttKluch({ ELEVENLABS_STT_KEY: "a", ELEVENLABS_API_KEY: "b" })).toBe("a");
    expect(sttKluch({ ELEVENLABS_API_KEY: "b" })).toBe("b");
    expect(sttKluch({})).toBeNull();
  });

  it("без препис остава следа в бележката", () => {
    expect(glasovaSleda(23)).toBe("🎙 гласова бележка 0:23");
    expect(vreme(125)).toBe("2:05");
  });
});

describe("записът от микрофона", () => {
  it("iOS Safari взима audio/mp4, Android Chrome — webm", () => {
    expect(izberiRecorderMime((t) => t === "audio/mp4")).toBe("audio/mp4");
    expect(izberiRecorderMime((t) => t.startsWith("audio/webm"))).toBe("audio/webm;codecs=opus");
    expect(izberiRecorderMime(() => false)).toBeNull();
    expect(
      izberiRecorderMime(() => {
        throw new Error("стар");
      })
    ).toBeNull();
  });

  it("липсващата таблица се познава, за да няма срив преди миграцията", () => {
    expect(lipsvaTablica({ code: "42P01", message: "relation does not exist" })).toBe(true);
    expect(lipsvaTablica({ code: "PGRST205", message: "Could not find the table" })).toBe(true);
    expect(lipsvaTablica({ code: "23505", message: "duplicate" })).toBe(false);
    expect(lipsvaTablica(null)).toBe(false);
  });
});
