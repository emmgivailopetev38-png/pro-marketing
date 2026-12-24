import { describe, expect, it } from "vitest";
import { BOOKING_SEO } from "@/components/booking/booking-seo";
import { otsechki } from "./liniya";

describe("/booking — линийката на часа", () => {
  it("четирите части на разговора са 10, 30, 10 и 10 минути, общо 60", () => {
    const o = otsechki(BOOKING_SEO.steps);
    expect(o.map((x) => x.minuti)).toEqual([10, 30, 10, 10]);
    expect(o.at(-1)?.do).toBe(60);
    expect(o[0].ime).toBe("Какво прави фирмата");
  });

  it("стъпките без минути са „след разговора“", () => {
    expect(otsechki([{ name: "Накрая: тестовият период", text: "" }])).toEqual([]);
  });
});
