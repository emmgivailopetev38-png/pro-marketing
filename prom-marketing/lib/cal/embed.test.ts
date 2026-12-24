import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const track = vi.hoisted(() => vi.fn());
vi.mock("@calcom/embed-react", () => ({ getCalApi: vi.fn() }));
vi.mock("@/lib/meta/pixel-client", () => ({ track, newEventId: () => "id" }));
vi.mock("@/lib/google/gtag-client", () => ({ ga4Event: vi.fn(), gadsConversion: vi.fn() }));

import { openBookingPopup, skokDoKalendara } from "./embed";

const assign = vi.fn();
const naAdres = (pathname: string) => vi.stubGlobal("location", { pathname, assign });

beforeEach(() => {
  track.mockClear();
  assign.mockClear();
  naAdres("/");
});
afterEach(() => {
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

describe("openBookingPopup", () => {
  it("носи бранша от демото и праща InitiateCheckout", async () => {
    await openBookingPopup("/booking?za=salon");
    expect(assign).toHaveBeenCalledWith("/booking?za=salon");
    expect(track).toHaveBeenCalledWith("InitiateCheckout", expect.anything());
  });

  it("чужд адрес отива на /booking", async () => {
    await openBookingPopup("https://primer.bg");
    expect(assign).toHaveBeenCalledWith("/booking");
  });
});

describe("skokDoKalendara", () => {
  it("извън /booking не прави нищо", () => {
    document.body.innerHTML = '<div id="kalendar"></div>';
    expect(skokDoKalendara()).toBe(false);
  });

  it("на /booking слиза до календара, без да презарежда", () => {
    naAdres("/booking");
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    document.body.innerHTML = '<div id="kalendar"></div>';
    const skok = vi.fn();
    document.getElementById("kalendar")!.scrollIntoView = skok;
    expect(skokDoKalendara()).toBe(true);
    expect(skok).toHaveBeenCalledOnce();
    expect(assign).not.toHaveBeenCalled();
    expect(track).not.toHaveBeenCalled();
  });
});
