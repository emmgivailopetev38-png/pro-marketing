// @vitest-environment node
/** Миграцията срещу кода: колони, функции с параметрите им, статуси и събития, прочетени от самите файлове. */
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SABITIE_ETIKET } from "@/components/ekip/dogovori/pravila-rules";
import { STATUS_ETIKET } from "./status-rules";
import { DOGOVOR_VIDOVE } from "./tipove";

const cheti = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const sql = cheti("../../supabase/migrations/20261224180000_dogovori.sql");
const tablica = (ime: string) => sql.match(new RegExp(`create table if not exists public\\.${ime} \\(([\\s\\S]*?)\\n\\);`))![1];
const koloni = (ime: string) => [...tablica(ime).matchAll(/^ {2}([a-z_0-9]+) (?!dogovori_)/gm)].map((m) => m[1]).filter((k) => k !== "constraint" && k !== "check");
const spisak = (vTekst: string, kolona: string) => [...vTekst.match(new RegExp(`\\(${kolona} in \\(([^)]*)\\)`))![1].matchAll(/'([a-z_]+)'/g)].map((m) => m[1]).sort();
const kod = readdirSync(new URL(".", import.meta.url)).filter((f) => f.endsWith(".ts") && !f.includes(".test.") && f !== "falshiva-baza.ts").map((f) => cheti(`./${f}`)).join("\n");

describe("миграцията и кодът", () => {
  it("DogovorRed е точно таблицата dogovori", () => {
    const tip = cheti("./tipove.ts").match(/export interface DogovorRed \{([\s\S]*?)\n\}/)![1];
    expect([...tip.matchAll(/^ {2}([a-z_0-9]+)\??:/gm)].map((m) => m[1]).sort()).toEqual(koloni("dogovori").sort());
  });
  it("видовете, статусите и събитията са едни и същи", () => {
    expect(spisak(tablica("dogovori"), "obrazec_vid")).toEqual([...DOGOVOR_VIDOVE].sort());
    expect([...spisak(tablica("dogovori"), "status"), "iztekal"].sort()).toEqual(Object.keys(STATUS_ETIKET).sort());
    const sabitia = spisak(tablica("dogovor_sabitia"), "vid");
    expect(sabitia).toEqual(Object.keys(SABITIE_ETIKET).sort());
    for (const [, v] of kod.matchAll(/sabitie\(\{[^}]*?vid: "([a-z_]+)"/g)) expect(sabitia).toContain(v);
  });
  it("всяка извикана функция я има със същите параметри и е само за сървъра", () => {
    const vikani = [...kod.matchAll(/\.rpc\("([a-z_]+)", \{((?: [^\n]*?|[\s\S]*?\n *))\}\);/g)];
    expect(vikani).toHaveLength(6);
    for (const [, ime, tyalo] of vikani) {
      const def = sql.match(new RegExp(`function public\\.${ime}\\(([\\s\\S]*?)\\) returns`))![1];
      const vSql = [...def.matchAll(/(p_[a-z_0-9]+) ([a-z]+)/g)];
      expect([...new Set([...tyalo.matchAll(/(p_[a-z_0-9]+):/g)].map((m) => m[1]))].sort(), ime).toEqual(vSql.map((m) => m[1]).sort());
      const podpis = vSql.map((m) => m[2]).join(", ");
      expect(sql).toContain(`revoke all on function public.${ime}(${podpis}) from public, anon, authenticated;`);
      expect(sql).toContain(`grant execute on function public.${ime}(${podpis}) to service_role;`);
    }
  });
  it("всеки отговор на функциите има текст за клиента", () => {
    const otg = (ime: string) => [...sql.match(new RegExp(`function public\\.${ime}\\([\\s\\S]*?\\n\\$\\$;`))![0].matchAll(/(?:return|then|else) '([a-z_]+)'/g)].map((m) => m[1]);
    for (const v of new Set([...otg("dogovor_nov_kod"), ...otg("dogovor_podpishi")])) if (v !== "ok") expect(kod, v).toMatch(new RegExp(`\\b${v}\\b`));
  });
});
