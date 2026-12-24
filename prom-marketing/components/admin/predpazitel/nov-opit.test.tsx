import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useNovOpit } from "./nov-opit";

let adres = "";
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(adres) }));

const mrezha = (ima: boolean) => Object.defineProperty(window.navigator, "onLine", { configurable: true, value: ima });

afterEach(() => {
  adres = "";
  mrezha(true);
});

describe("useNovOpit", () => {
  it("чисти грешката сама, когато се смени филтър или период в адреса, и само веднъж", () => {
    adres = "period=30";
    const reset = vi.fn();
    const { rerender } = renderHook(() => useNovOpit(vi.fn(), reset));
    expect(reset).not.toHaveBeenCalled();
    rerender();
    expect(reset).not.toHaveBeenCalled();

    adres = "period=90";
    rerender();
    expect(reset).toHaveBeenCalledTimes(1);
    rerender();
    expect(reset).toHaveBeenCalledTimes(1);
  });

  it("един опит опреснява веднъж и буди и останалите паднали части", () => {
    const retry = vi.fn();
    const [moe, drugo, treto] = [vi.fn(), vi.fn(), vi.fn()];
    const { result } = renderHook(() => useNovOpit(retry, moe));
    renderHook(() => useNovOpit(vi.fn(), drugo));
    const tretata = renderHook(() => useNovOpit(vi.fn(), treto));
    tretata.unmount();

    act(() => result.current.opitai());
    expect(retry).toHaveBeenCalledTimes(1);
    expect(moe).not.toHaveBeenCalled();
    expect(drugo).toHaveBeenCalledTimes(1);
    expect(treto).not.toHaveBeenCalled();
    expect(result.current.bezMrezha).toBe(false);
  });

  it("няколко клика наведнъж са един опит; след края му следващият клик пак опитва", () => {
    const retry = vi.fn();
    const { result } = renderHook(() => useNovOpit(retry, vi.fn()));
    act(() => {
      result.current.opitai();
      result.current.opitai();
      result.current.opitai();
    });
    expect(retry).toHaveBeenCalledTimes(1);
    act(() => result.current.opitai());
    expect(retry).toHaveBeenCalledTimes(2);
  });

  it("без интернет не опреснява, а го казва; върне ли се мрежата, опитва", () => {
    const retry = vi.fn();
    const { result } = renderHook(() => useNovOpit(retry, vi.fn()));
    mrezha(false);
    act(() => result.current.opitai());
    expect(retry).not.toHaveBeenCalled();
    expect(result.current.bezMrezha).toBe(true);

    mrezha(true);
    act(() => result.current.opitai());
    expect(retry).toHaveBeenCalledTimes(1);
    expect(result.current.bezMrezha).toBe(false);
  });
});
