import { describe, expect, it } from "vitest";
import { PAGE_SIZE, PARALLEL, allRows } from "./all-rows";

/** Като PostgREST: всяка заявка връща най-много PAGE_SIZE реда от диапазона. */
function table(n: number) {
  const calls: Array<[number, number]> = [];
  const page = (from: number, to: number) => {
    calls.push([from, to]);
    const data = Array.from({ length: Math.max(0, Math.min(n, to + 1) - from) }, (_, i) => from + i);
    return Promise.resolve({ data, error: null });
  };
  return { page, calls };
}

describe("allRows — покрай тавана от 1000 реда", () => {
  it("3 532 реда идват всичките, в реда си — първата страница сама, после 4 наведнъж", async () => {
    const t = table(3532);
    const { rows, error } = await allRows(t.page);
    expect(error).toBeNull();
    expect(rows).toEqual(Array.from({ length: 3532 }, (_, i) => i));
    expect(t.calls).toEqual([[0, 999], [1000, 1999], [2000, 2999], [3000, 3999], [4000, 4999]]);
  });

  it("под 1000 реда — една-единствена заявка", async () => {
    const t = table(412);
    expect((await allRows(t.page)).rows).toHaveLength(412);
    expect(t.calls).toHaveLength(1);
  });

  it("точно една пълна страница — пита още и спира на празната", async () => {
    const t = table(PAGE_SIZE);
    expect((await allRows(t.page)).rows).toHaveLength(PAGE_SIZE);
    expect(t.calls).toHaveLength(1 + PARALLEL);
  });

  it("много страници (9 500 реда) — всички, без дупки и повторения", async () => {
    const t = table(9500);
    expect((await allRows(t.page)).rows).toEqual(Array.from({ length: 9500 }, (_, i) => i));
  });

  it("таванът max се спазва", async () => {
    const t = table(50_000);
    const { rows } = await allRows(t.page, 3000);
    expect(rows).toHaveLength(3000);
    expect(t.calls.every(([from]) => from < 3000)).toBe(true);
  });

  it("грешка на по-късна страница — връща събраното дотам и казва защо", async () => {
    const page = (from: number, to: number) =>
      Promise.resolve(
        from >= 2000
          ? { data: null, error: { message: "таймаут" } }
          : { data: Array.from({ length: to - from + 1 }, (_, i) => from + i), error: null }
      );
    const r = await allRows(page);
    expect(r.error).toBe("таймаут");
    expect(r.rows).toHaveLength(2000);
  });

  it("грешка — връща каквото е събрало и казва защо", async () => {
    const r = await allRows(() => Promise.resolve({ data: null, error: { message: "няма таблица" } }));
    expect(r).toEqual({ rows: [], error: "няма таблица" });
  });

  it("eager: 2 — първите две страници в един ход, редовете същите", async () => {
    const t = table(1800);
    const { rows } = await allRows(t.page, 100_000, { eager: 2 });
    expect(rows).toEqual(Array.from({ length: 1800 }, (_, i) => i));
    expect(t.calls).toEqual([[0, 999], [1000, 1999]]);
  });

  it("eager: 2 при малко редове — втората страница е празна, резултатът е същият", async () => {
    const t = table(300);
    expect((await allRows(t.page, 100_000, { eager: 2 })).rows).toHaveLength(300);
    expect(t.calls).toHaveLength(2);
  });

  it("eager: 2 при 3 532 реда — продължава с останалите", async () => {
    const t = table(3532);
    expect((await allRows(t.page, 100_000, { eager: 2 })).rows).toEqual(Array.from({ length: 3532 }, (_, i) => i));
  });
});
