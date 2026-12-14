import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { KakMina, zapomniZvane } from "./KakMina";

const box = vi.hoisted(() => ({ sent: [] as FormData[] }));
vi.mock("@/app/ekip/actions", () => ({
  ekipAction: vi.fn(async (_prev: unknown, fd: FormData) => {
    box.sent.push(fd);
    return { ok: true, message: "Записано." };
  }),
}));
vi.mock("@/app/ekip/zapis-actions", () => ({
  zapochniZapisAction: vi.fn(),
  zavarshiZapisAction: vi.fn(),
  chuiZapisAction: vi.fn(),
}));

function vrashtane() {
  act(() => {
    window.dispatchEvent(new Event("focus"));
  });
}

describe("„Как мина?“ след обаждане", () => {
  beforeEach(() => {
    box.sent.length = 0;
    window.sessionStorage.clear();
    vi.useRealTimers();
  });

  const props = (onSaved = vi.fn()) => ({
    contactId: "c1",
    name: "Христо",
    note: "",
    onNote: vi.fn(),
    onAppend: vi.fn(),
    onSaved,
    onMeeting: vi.fn(),
  });

  it("без натиснат телефон листът не излиза", () => {
    render(<KakMina {...props()} />);
    vrashtane();
    expect(screen.queryByText("Как мина?")).not.toBeInTheDocument();
  });

  it("връщане след телефона → листът с едрите изходи; „Не вдигна“ е едно докосване по стълбата", async () => {
    const now = Date.now();
    const spy = vi.spyOn(Date, "now").mockReturnValue(now - 60_000);
    zapomniZvane("c1");
    spy.mockReturnValue(now);
    const onSaved = vi.fn();
    render(<KakMina {...props(onSaved)} />);
    vrashtane();
    expect(screen.getByText("Как мина?")).toBeInTheDocument();
    for (const b of [/Не вдигна/, /Говорихме/, /Записах среща/, /Да звънна пак/, /Не е за нас/, /Грешен номер/]) {
      expect(screen.getByRole("button", { name: b })).toBeInTheDocument();
    }
    fireEvent.click(screen.getByRole("button", { name: /Не вдигна/ }));
    await waitFor(() => expect(box.sent.length).toBe(1));
    const fd = box.sent[0];
    expect(fd.get("action")).toBe("no_answer");
    expect(fd.get("retry_preset")).toBe("auto");
    expect(fd.get("contact_id")).toBe("c1");
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    spy.mockRestore();
  });

  it("листът е само на картата, от която е звъняно", () => {
    const now = Date.now();
    const spy = vi.spyOn(Date, "now").mockReturnValue(now - 60_000);
    zapomniZvane("other");
    spy.mockReturnValue(now);
    render(<KakMina {...props()} />);
    vrashtane();
    expect(screen.queryByText("Как мина?")).not.toBeInTheDocument();
    spy.mockRestore();
  });

  it("„Говорихме“ отваря кратка бележка и избор кога пак", () => {
    const now = Date.now();
    const spy = vi.spyOn(Date, "now").mockReturnValue(now - 60_000);
    zapomniZvane("c1");
    spy.mockReturnValue(now);
    render(<KakMina {...props()} />);
    vrashtane();
    fireEvent.click(screen.getByRole("button", { name: /Говорихме/ }));
    expect(screen.getByLabelText("Бележка към разговора")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Кажи какво стана/ })).toBeInTheDocument();
    expect(screen.getByRole("combobox")).toHaveAttribute("name", "talked_after");
    spy.mockRestore();
  });
});
