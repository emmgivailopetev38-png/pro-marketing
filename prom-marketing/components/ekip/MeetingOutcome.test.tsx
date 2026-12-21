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

  it("всеки от седемте изхода има полето; само при DQ е задължително", () => {
    render(<MeetingOutcome bookingId="b1" name="Marina" when="чт 04.12 12:00" />);
    for (const [btn, req] of [
      [/Затворена · сделка/, false],
      [/оферта дадена/, false],
      [/Проведена · в преговори/, false],
      [/Пропусната от нас/, false],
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

  it("🙋 „Пропусната от нас“ (15.12.2026): праща изхода missed_by_us, описанието не е задължително", () => {
    const { container } = render(<MeetingOutcome bookingId="b1" name="Петър Петров" when="чт 10.12 10:00" />);
    fireEvent.click(screen.getByRole("button", { name: /Пропусната от нас/ }));
    expect(story().required).toBe(false);
    expect((container.querySelector('input[name="outcome"]') as HTMLInputElement).value).toBe("missed_by_us");
    expect(screen.getByText(/Нищо не се праща на човека/)).toBeTruthy();
  });

  it("🤝 „В преговори“ (16.12.2026): задължителен втори разговор, описанието по желание, не е DQ", () => {
    const { container } = render(<MeetingOutcome bookingId="b1" name="Тихомир" when="ср 16.12 14:00" />);
    fireEvent.click(screen.getByRole("button", { name: /Проведена · в преговори/ }));
    expect((container.querySelector('input[name="outcome"]') as HTMLInputElement).value).toBe("negotiating");
    const second = container.querySelector('input[name="second_call_at"]') as HTMLInputElement;
    expect(second.type).toBe("datetime-local");
    expect(second.required).toBe(true);
    expect(story().required).toBe(false);
    expect(screen.getByText(/Тихомир е за нас/)).toBeTruthy();
    expect(screen.getByText(/Не влиза в DQ/)).toBeTruthy();
    expect(screen.getByRole("button", { name: /Запиши: в преговори/ })).toBeTruthy();
  });
});
