import { describe, expect, it } from "vitest";
import { CHAT_NA_ADRES, chatSpryan } from "./limit";

describe("лимит на чата", () => {
  it("пуска нормален разговор и спира потопа, без да пречи на друг адрес", () => {
    for (let i = 0; i < CHAT_NA_ADRES; i++) expect(chatSpryan("1.2.3.4")).toBe(false);
    expect(chatSpryan("1.2.3.4")).toBe(true);
    expect(chatSpryan("5.6.7.8")).toBe(false);
  });
});
