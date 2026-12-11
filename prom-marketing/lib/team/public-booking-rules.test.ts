import { describe, it, expect } from "vitest";
import { vOtZapisa } from "./public-booking-rules";

describe("vOtZapisa — ключът на писмото за записа (?v=)", () => {
  it("полето печели; без него — от адреса на страницата", () => {
    expect(vOtZapisa("f2_firmi", "https://promarketing.pw/booking?v=drugo")).toBe("f2_firmi");
    expect(vOtZapisa(null, "https://promarketing.pw/booking?v=f3-video&utm_source=x")).toBe("f3-video");
    expect(vOtZapisa("", "https://promarketing.pw/booking?v=otzivi")).toBe("otzivi");
  });

  it("няма v, счупен адрес или опасни знаци → null", () => {
    expect(vOtZapisa(null, "https://promarketing.pw/booking")).toBeNull();
    expect(vOtZapisa(undefined, "не е адрес")).toBeNull();
    expect(vOtZapisa("<script>", null)).toBeNull();
    expect(vOtZapisa("x".repeat(65), null)).toBeNull();
  });
});
