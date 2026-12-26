import { describe, expect, it } from "vitest";
import { eNashAgent } from "./nashi-agenti";

describe("наш ли е гласовият агент", () => {
  it("без списък всички минават, както преди", () => {
    expect(eNashAgent("agent_x", undefined)).toBe(true);
    expect(eNashAgent("agent_x", "")).toBe(true);
    expect(eNashAgent("agent_x", " , ")).toBe(true);
  });
  it("със списък минават само изброените, входящият и разговор без agent_id", () => {
    const spisak = "agent_a, agent_b";
    expect(eNashAgent("agent_a", spisak, "agent_vh")).toBe(true);
    expect(eNashAgent("agent_b", spisak, "agent_vh")).toBe(true);
    expect(eNashAgent("agent_vh", spisak, "agent_vh")).toBe(true);
    expect(eNashAgent(null, spisak, "agent_vh")).toBe(true);
    expect(eNashAgent("agent_x", spisak, "agent_vh")).toBe(false);
  });
});
