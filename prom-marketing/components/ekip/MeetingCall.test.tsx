import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MeetingCall } from "./MeetingCall";

// Сървърното действие е подменено — тук гледаме само какво праща формата.
vi.mock("@/app/ekip/sreshti-actions", () => ({
  meetingCallAction: vi.fn(async () => null),
}));

describe("MeetingCall · „📵 Не вдигна“ / „✅ Вдигна“ на срещата (Сезер, 09.12.2026)", () => {
  it("два бутона, всеки праща срещата и своя изход", () => {
    render(<MeetingCall bookingId="b1" neVdigna={false} />);
    const ne = screen.getByRole("button", { name: /Не вдигна/ }) as HTMLButtonElement;
    const da = screen.getByRole("button", { name: /Вдигна, потвърди/ });
    expect(ne.name).toBe("izhod");
    expect(ne.value).toBe("no_answer");
    expect(screen.getAllByRole("button").map((b) => (b as HTMLButtonElement).value)).toEqual(["no_answer", "talked"]);
    expect(da).toBeTruthy();
    const form = ne.closest("form")!;
    expect((form.querySelector('input[name="booking_id"]') as HTMLInputElement).value).toBe("b1");
  });

  it("когато вече не е вдигнал — „✅ Вдигна“ е отпред, „📵“ казва „пак не вдигна“", () => {
    render(<MeetingCall bookingId="b1" neVdigna />);
    const values = screen.getAllByRole("button").map((b) => (b as HTMLButtonElement).value);
    expect(values).toEqual(["talked", "no_answer"]);
    expect(screen.getByRole("button", { name: /Пак не вдигна/ })).toBeTruthy();
  });
});
