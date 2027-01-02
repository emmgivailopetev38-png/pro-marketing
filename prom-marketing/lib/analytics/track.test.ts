import { afterEach, describe, expect, it, vi } from "vitest";
import { track } from "./track";

afterEach(() => {
  delete window.posthog;
});

describe("track: обвивката около PostHog", () => {
  it("пуснат PostHog получава събитието", () => {
    const capture = vi.fn();
    window.posthog = { capture, __loaded: true } as unknown as typeof window.posthog;
    track("booking_chas_izbran", { den: "2027-01-05" });
    expect(capture).toHaveBeenCalledWith("booking_chas_izbran", { den: "2027-01-05" });
  });
  it("нетръгнал PostHog (частна страница, вграденият календар) не се вика: иначе пише грешка в конзолата", () => {
    const capture = vi.fn();
    window.posthog = { capture, __loaded: false } as unknown as typeof window.posthog;
    track("booking_chas_izbran");
    expect(capture).not.toHaveBeenCalled();
  });
  it("грешка в PostHog не стига до страницата", () => {
    window.posthog = {
      capture: () => {
        throw new Error("паднал");
      },
    } as unknown as typeof window.posthog;
    expect(() => track("x")).not.toThrow();
  });
});
