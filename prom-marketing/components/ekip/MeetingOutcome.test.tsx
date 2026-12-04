import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MeetingOutcome } from "./MeetingOutcome";

// Сървърното действие е подменено — тук гледаме само полетата на формата.
vi.mock("@/app/ekip/sreshti-actions", () => ({
  meetingOutcomeAction: vi.fn(async () => null),
}));

const story = () => screen.getByRole("textbox", { name: /Какво се случи на срещата/ }) as HTMLTextAreaElement;

describe("MeetingOutcome · „📝 Какво се случи на срещата“ (Тео, 04.12.2026)", () => {
  it("при DQ има поле за описание и то е задължително", () => {
    render(<MeetingOutcome bookingId="b1" name="Marina Tsoncheva" when="чт 04.12 12:00" />);
    fireEvent.click(screen.getByRole("button", { name: /без оферта \(DQ\)/ }));
    expect(story().required).toBe(true);
    expect(story().name).toBe("note");
    expect(story().maxLength).toBe(-1); // без ограничение на знаците в браузъра
  });

  it("всеки от петте изхода има полето; само при DQ е задължително", () => {
    render(<MeetingOutcome bookingId="b1" name="Marina" when="чт 04.12 12:00" />);
    for (const [btn, req] of [
      [/Затворена · сделка/, false],
      [/оферта дадена/, false],
      [/Не се яви/, false],
      [/Отменена от мен/, false],
      [/без оферта \(DQ\)/, true],
    ] as const) {
      fireEvent.click(screen.getByRole("button", { name: btn }));
      expect(story().required).toBe(req);
    }
  });

  it("написаното остава при смяна на бутона", () => {
    render(<MeetingOutcome bookingId="b1" name="Marina" when="чт 04.12 12:00" />);
    fireEvent.click(screen.getByRole("button", { name: /Не се яви/ }));
    fireEvent.change(story(), { target: { value: "търси само безплатно, пратих го към уебинара" } });
    fireEvent.click(screen.getByRole("button", { name: /без оферта \(DQ\)/ }));
    expect(story().value).toBe("търси само безплатно, пратих го към уебинара");
  });
});
