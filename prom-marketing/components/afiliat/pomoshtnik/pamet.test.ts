import { beforeEach, describe, expect, it } from "vitest";
import { izchistiChuzhd, procheti, zapazi, type Razgovor } from "./pamet";

const R: Razgovor = { saobshtenia: [{ id: 1, ot: "chovek", tekst: "Иван П. затвори ли се", pisan: true }], sastoyanie: { posledno: null, nerazbrani: 0, bransh: null } };

beforeEach(() => sessionStorage.clear());

describe("чий е запазеният разговор", () => {
  it("на профил А не се чете с профил Б, нито без вход", () => {
    zapazi(R, "a");
    expect(procheti("a")).toEqual(R);
    expect(procheti("b")).toBeNull();
    expect(procheti("gost")).toBeNull();
  });

  it("чуждият се трие, своят остава", () => {
    zapazi(R, "a");
    izchistiChuzhd("a");
    expect(sessionStorage).toHaveLength(1);
    izchistiChuzhd("b");
    expect(sessionStorage).toHaveLength(0);
  });
});
