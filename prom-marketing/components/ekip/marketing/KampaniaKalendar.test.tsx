import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { KampaniaData } from "@/lib/team/kampania";
import { kampaniaObshto, kampaniaPoEtiket } from "@/lib/team/kampania-rules";
import { KampaniaKalendar } from "./KampaniaKalendar";

afterEach(cleanup);

const SRESHTI: KampaniaData["sreshti"] = [
  { id: "b2", zapisanNa: "2027-01-03T09:10:00Z", sreshtaNa: "2027-01-05T12:00:00Z", ime: "Мария Иванова", biznes: "Салон", etiket: "vsl-1", podrobno: "source: facebook · клик от Facebook/Instagram", vodi: "Теодор Иванов", sastoyanie: "predstoi" },
  { id: "b1", zapisanNa: "2027-01-02T15:00:00Z", sreshtaNa: "2027-01-04T13:00:00Z", ime: "Петър Петров", biznes: null, etiket: "без етикет", podrobno: "", vodi: null, sastoyanie: "no_show" },
];
const DATA: KampaniaData = { link: "https://promarketing.pw/kampania", obshto: kampaniaObshto(SRESHTI), poEtiket: kampaniaPoEtiket(SRESHTI), sreshti: SRESHTI };

describe("„📅 Календарът на кампанията“ в „Маркетинг“", () => {
  it("линкът с примера за източник, бройките по източник и всеки записан с източника му", () => {
    render(<KampaniaKalendar data={DATA} imena />);
    expect(screen.getByText("https://promarketing.pw/kampania")).toBeInTheDocument();
    expect(screen.getByText("https://promarketing.pw/kampania?ot=vsl-1")).toBeInTheDocument();
    const poIztochnik = screen.getByRole("table", { name: "Записаните по източник" });
    expect(within(poIztochnik).getByRole("rowheader", { name: "vsl-1" })).toBeInTheDocument();
    expect(within(poIztochnik).getByRole("rowheader", { name: "без етикет" })).toBeInTheDocument();
    const vsichki = screen.getByRole("table", { name: "Всеки записан, най-новият най-горе" });
    expect(within(vsichki).getByRole("link", { name: "Мария Иванова" })).toHaveAttribute("href", "/ekip/liid/sreshta/b2");
    expect(within(vsichki).getByText("📅 Предстои")).toBeInTheDocument();
    expect(within(vsichki).getByText("🚫 No show")).toBeInTheDocument();
    expect(within(vsichki).getByText("Теодор Иванов")).toBeInTheDocument();
  });
  it("без достъп до хората зад числата: източникът и статусът се виждат, имената не", () => {
    render(<KampaniaKalendar data={DATA} imena={false} />);
    expect(screen.getAllByText("vsl-1").length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toMatch(/Мария|Петър|Салон/);
    expect(screen.queryByRole("link")).toBeNull();
  });
  it("никой още не се е записал: линкът стои, таблиците ги няма", () => {
    render(<KampaniaKalendar data={{ ...DATA, obshto: kampaniaObshto([]), poEtiket: [], sreshti: [] }} imena />);
    expect(screen.getByText("https://promarketing.pw/kampania")).toBeInTheDocument();
    expect(screen.getByText(/Още никой не се е записал/)).toBeInTheDocument();
    expect(screen.queryByRole("table")).toBeNull();
  });
  it("заявката не е минала: казва го, без да чупи страницата", () => {
    render(<KampaniaKalendar data={null} imena />);
    expect(screen.getByText(/не се зареди/)).toBeInTheDocument();
  });
});
