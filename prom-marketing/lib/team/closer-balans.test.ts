import { describe, expect, it } from "vitest";
import { chooseCloser, weekLoad, weekOf, type BalansMeeting } from "./closer-balans";

const G = "georgi";
const T = "teo";

function m(closerId: string, local: string, status = "accepted"): BalansMeeting {
  return { closerId, local, status };
}

describe("weekOf", () => {
  it("връща понеделника на седмицата", () => {
    expect(weekOf("2026-12-07T13:00")).toBe("2026-12-07"); // пон
    expect(weekOf("2026-12-10T10:00")).toBe("2026-12-07"); // чет
    expect(weekOf("2026-12-13T18:00")).toBe("2026-12-07"); // нед
    expect(weekOf("2026-12-05T12:00")).toBe("2026-11-30"); // съб
  });
});

describe("weekLoad", () => {
  it("брои само срещите в седмицата на часа, без отменените", () => {
    const load = weekLoad(
      [m(T, "2026-12-07T10:00"), m(T, "2026-12-08T13:00", "completed"), m(T, "2026-12-09T13:00", "cancelled"), m(G, "2026-12-04T16:00"), m(G, "2026-12-07T17:00")],
      "2026-12-09T15:00"
    );
    expect(load.get(T)).toBe(2);
    expect(load.get(G)).toBe(1);
  });
});

describe("chooseCloser", () => {
  const week = [m(T, "2026-12-07T10:00"), m(T, "2026-12-07T13:00"), m(G, "2026-12-07T17:00")];

  it("дава на този с по-малко срещи в седмицата, дори браузърът да е избрал другия", () => {
    expect(chooseCloser({ freeIds: [G, T], slot: "2026-12-08T14:00", meetings: week, requestedId: T })).toBe(G);
  });

  it("при равни решава изборът на браузъра (наслуки)", () => {
    const even = [m(T, "2026-12-07T13:00"), m(G, "2026-12-07T17:00")];
    expect(chooseCloser({ freeIds: [G, T], slot: "2026-12-08T14:00", meetings: even, requestedId: T })).toBe(T);
    expect(chooseCloser({ freeIds: [G, T], slot: "2026-12-08T14:00", meetings: even, requestedId: G })).toBe(G);
  });

  it("свободен само един → при него", () => {
    expect(chooseCloser({ freeIds: [T], slot: "2026-12-08T10:00", meetings: week, requestedId: T })).toBe(T);
  });

  it("човек, който вече е при свободен клоузър, остава при него", () => {
    expect(chooseCloser({ freeIds: [G, T], slot: "2026-12-08T14:00", meetings: week, ownerId: T })).toBe(T);
  });

  it("собственик, който не е свободен в този час → балансира между свободните", () => {
    expect(chooseCloser({ freeIds: [T], slot: "2026-12-10T10:00", meetings: week, ownerId: G })).toBe(T);
  });

  it("никой свободен → null", () => {
    expect(chooseCloser({ freeIds: [], slot: "2026-12-08T14:00", meetings: week })).toBeNull();
  });

  it("предната седмица не се брои", () => {
    const old = [m(T, "2026-12-01T13:00"), m(T, "2026-12-02T13:00"), m(G, "2026-12-08T12:00")];
    expect(chooseCloser({ freeIds: [G, T], slot: "2026-12-09T14:00", meetings: old, requestedId: G })).toBe(T);
  });
});
