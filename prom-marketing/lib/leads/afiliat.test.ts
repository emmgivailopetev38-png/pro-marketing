import { describe, expect, it } from "vitest";
import { audienceFor } from "@/lib/email/nurture-rules";
import { iztochnikZaEkipa } from "@/lib/team/karton-rules";
import { sourceLabel } from "@/lib/team/liidove-rules";
import { SKIP_SOURCES } from "@/lib/voice/auto-call-rules";
import { afiliatIzvorLabel, bezAvtomatiki, eAfiliatLiid } from "./afiliat";
import { neSeZvaniZaProdazhba } from "./bezplatno";

describe("лийдът от афилиейт", () => {
  it("автоматиките го подминават като ръчния", () => {
    for (const s of ["afiliat", "afiliat_test", "ekip_ruchno"]) {
      expect(bezAvtomatiki(s)).toBe(true);
      expect(SKIP_SOURCES.has(s)).toBe(true);
      expect(audienceFor("ai_avtomatizacii", s)).toBeNull();
      expect(neSeZvaniZaProdazhba({ bezplatno: true, stage: "lead", source: s })).toBe(false);
    }
    expect(bezAvtomatiki("meta_lead")).toBe(false);
    expect(eAfiliatLiid("ekip_ruchno")).toBe(false);
  });
  it("екипът вижда истинския, а пробният остава скрит", () => {
    expect(iztochnikZaEkipa("afiliat")).toBe(true);
    expect(iztochnikZaEkipa("afiliat_test")).toBe(false);
  });
  it("етикетът казва кой и от кой град", () => {
    const e = afiliatIzvorLabel({ ime: "Иван Петров", grad: "Русе" });
    expect(e).toBe("🤝 Афилиейт · Иван Петров, Русе");
    expect(sourceLabel("afiliat", null, "id", e)).toBe(e);
    expect(sourceLabel("afiliat", null, "id")).toBe("🤝 Афилиейт");
  });
});
