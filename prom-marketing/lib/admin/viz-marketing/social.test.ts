import { describe, expect, it } from "vitest";

import { kalendar, type NasrochenPost } from "./social";

const SEGA = new Date("2026-12-24T11:00:00Z");
const akaunti = [{ id: "fb", platform: "facebook" }, { id: "fb2", platform: "facebook" }, { id: "ig", platform: "instagram" }];
const post = (scheduled_at: string | null, ...social_accounts: string[]): NasrochenPost => ({ scheduled_at, social_accounts });
const bezNBSP = (v: string) => v.replace(/\u00a0/g, " ");

describe("kalendar", () => {
  it("брои пост веднъж на мрежа и смята деня по София", () => {
    const k = kalendar({ postove: [post("2026-12-24T22:30:00Z", "fb", "fb2", "ig"), post("2026-12-25T08:00:00Z", "непознат")], vsichki: true }, akaunti, SEGA);
    expect(k.redove).toEqual(["Facebook", "Instagram", "Друга"]);
    expect(k.stoinosti.map((r) => r[1])).toEqual([1, 1, 1]);
    expect(bezNBSP(k.zaglavie)).toBe("12 от следващите 14 дни са без насрочен пост");
    expect(k.kolony[0]).toBe("24");
  });

  it("минал час, извън прозореца и без час не влизат в клетките", () => {
    const k = kalendar({ postove: [post("2026-12-20T08:00:00Z", "fb"), post("2027-02-01T08:00:00Z", "fb"), post(null, "fb")], vsichki: true }, akaunti, SEGA);
    expect(k.stoinosti.flat().every((x) => x === 0)).toBe(true);
    expect(k.prazno).toBeTruthy();
    expect(k.zaglavie).toContain("Няма нито един");
    expect(k.pod).toContain("минал час");
  });

  it("всеки ден зает", () => {
    const postove = Array.from({ length: 14 }, (_, i) => post(new Date(Date.UTC(2026, 11, 24 + i, 15)).toISOString(), "fb"));
    expect(bezNBSP(kalendar({ postove, vsichki: true }, akaunti, SEGA).zaglavie)).toBe("14 насрочени поста и нито един празен ден до 6 яну");
  });

  it("непрочетено и частично прочетено не твърдят празни дни", () => {
    expect(kalendar(null, akaunti, SEGA).prazno).toContain("не отговори");
    const k = kalendar({ postove: [post("2026-12-25T08:00:00Z", "fb")], vsichki: false }, akaunti, SEGA);
    expect(k.zaglavie).toContain("само част");
    expect(k.pod).not.toContain("празен");
  });
});
