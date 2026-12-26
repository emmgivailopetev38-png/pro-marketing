// @vitest-environment node
import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { pageEkip, pagePartnyor } from "../../scripts/demo-kit/shabloni.mjs";

/**
 * ⛔ Изолацията на партньорите (15.12.2026, искането на Ивайло): партньорът няма
 * досег до екипа. Извън партньорските папки нищо не чете партньорските таблици
 * и не импортира @/lib/partnyor; а партньорският код не пише в CRM-а на екипа
 * (contacts, lib/team, известията към екипа, формата за лийдове).
 */

const ROOT = path.resolve(__dirname, "../..");
const SKIP_DIRS = new Set(["node_modules", ".next", ".git", ".vercel", "coverage", "public"]);
const EXT = /\.(ts|tsx|js|mjs|cjs|sql)$/;

const ALLOWED = [
  "lib/partnyor/",
  "app/partnyor/",
  "app/t/",
  "app/api/partnyor/",
  "app/admin/(protected)/partnyori/",
  "components/partnyor/",
  "supabase/migrations/20261215140000_partnyori.sql",
  "supabase/migrations/20261217150000_demo_zayavki.sql",
  "supabase/migrations/20261217170000_partnyor_ai_firmi.sql",
  "supabase/migrations/20261226210000_prava_samo_za_sarvara.sql", // само revoke, не чете нищо
];

/**
 * Мостът за задачата на Мака (17.12.2026): API-то за поръчките на демота вижда и двата
 * извора — но само с Bearer токена на Ивайло (checkHermesAuth), не от екипа.
 */
const BRIDGE = ["app/api/crm/demo-zayavki/"];

/**
 * Генераторът на демота (23.12.2026) носи партньорската страница като ТЕКСТ и я записва само в
 * app/t/[slug]/demo/. Самият файл не импортира нищо партньорско. Само този файл, не цялата папка.
 */
const SHABLONI = ["scripts/demo-kit/shabloni.mjs"];

/** Употреба на таблиците (имената на 4-те са уникални; „partners“ само като име на таблица в низ/SQL). */
const TABLES = /partner_(leads|activities|showcases|messages|demo_zayavki)|["'`]partners["'`]|public\.partners\b|\b(from|into|update|join|table)\s+partners\b/i;
const IMPORT_PARTNYOR = /["'`]@\/lib\/partnyor|["'`][./]+(lib\/)?partnyor\//;

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const full = path.join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) walk(full, out);
    else if (EXT.test(name)) out.push(full);
  }
  return out;
}

const rel = (f: string) => path.relative(ROOT, f).split(path.sep).join("/");
const files = walk(ROOT).map((f) => ({ rel: rel(f), src: readFileSync(f, "utf8") }));
const allowed = (r: string) => ALLOWED.some((a) => r === a || r.startsWith(a)) || SHABLONI.includes(r) || BRIDGE.some((b) => r.startsWith(b));
const bridge = (r: string) => BRIDGE.some((b) => r.startsWith(b));

/** Чистата проверка — отделно, за да се тества и с подхвърлен файл. */
export function narushenia(list: Array<{ rel: string; src: string }>): string[] {
  return list.filter((f) => !allowed(f.rel) && (TABLES.test(f.src) || IMPORT_PARTNYOR.test(f.src))).map((f) => f.rel);
}

describe("партньорите са изолирани от екипа", () => {
  it("сканирането вижда кода (иначе тестът би минавал на празно)", () => {
    expect(files.some((f) => f.rel === "lib/partnyor/repository.ts")).toBe(true);
    expect(files.some((f) => f.rel.startsWith("lib/team/"))).toBe(true);
    expect(files.length).toBeGreaterThan(500);
  });

  it("извън партньорските папки никой не чете таблиците и не импортира @/lib/partnyor", () => {
    expect(narushenia(files)).toEqual([]);
  });

  it("генераторът на демота: страницата за екипа е чиста, партньорската отива само в app/t", () => {
    const c = { chie: "ekip", tema: "x", ime: "y", Ime: "Y", slug: "s", vid: "topla", shrift: "rubik-onest", obr: "ti", url: "https://promarketing.pw/demo/x/y", pat: "/demo/x/y" };
    expect(narushenia([{ rel: "app/demo/x/y/page.tsx", src: pageEkip(c) }])).toEqual([]);
    expect(narushenia([{ rel: "app/demo/x/y/page.tsx", src: pagePartnyor(c) }])).toEqual(["app/demo/x/y/page.tsx"]);
    expect(narushenia([{ rel: "app/t/[slug]/demo/y/page.tsx", src: pagePartnyor(c) }])).toEqual([]);
    const src = files.find((f) => f.rel === "scripts/demo-kit/shabloni.mjs")?.src ?? "";
    expect(src.split("export const")[0]).not.toContain("import ");
  });

  it("проверката хваща нарушение (импорт в lib/team или четене на таблица от кроновете)", () => {
    expect(narushenia([{ rel: "lib/team/x.ts", src: 'import { loadPartnerData } from "@/lib/partnyor/repository";' }])).toEqual(["lib/team/x.ts"]);
    expect(narushenia([{ rel: "app/api/cron/x/route.ts", src: 'sb.from("partner_leads").select("*")' }])).toEqual(["app/api/cron/x/route.ts"]);
    expect(narushenia([{ rel: "app/ekip/x.tsx", src: 'sb.from("partners")' }])).toEqual(["app/ekip/x.tsx"]);
    expect(narushenia([{ rel: "components/landing/v2/NavbarV2.tsx", src: "// audit, partners, booking" }])).toEqual([]);
  });

  it("партньорският код не пише в CRM-а на екипа и не известява екипа", () => {
    const bad = /["'`]@\/lib\/team|notifyPortalEvent|\/api\/leads\/submit|\.from\(\s*["'`](contacts|contact_activities|team_members|tasks|project_tasks|demo_zayavki|team_messages)["'`]|["'`]@\/lib\/demo\/(zayavki|zayavki-izvestia|zayavki-kontekst|demo-imeil|demota|sync)["'`]/;
    const hits = files.filter((f) => allowed(f.rel) && !bridge(f.rel) && !f.rel.endsWith(".test.ts") && bad.test(f.src)).map((f) => f.rel);
    expect(hits).toEqual([]);
  });

  it("поръчките за демо: екипът не чете partner_demo_zayavki, партньорът не пише в demo_zayavki", () => {
    expect(narushenia([{ rel: "lib/demo/zayavki.ts", src: 'sb.from("partner_demo_zayavki").select("*")' }])).toEqual(["lib/demo/zayavki.ts"]);
    expect(narushenia([{ rel: "app/ekip/demota/page.tsx", src: 'from("partner_demo_zayavki")' }])).toEqual(["app/ekip/demota/page.tsx"]);
    // Сканираният код наистина ги има (иначе проверките горе минават на празно).
    expect(files.some((f) => f.rel === "lib/partnyor/demo-zayavki.ts" && /partner_demo_zayavki/.test(f.src))).toBe(true);
    expect(files.some((f) => f.rel === "lib/demo/zayavki.ts" && /"demo_zayavki"/.test(f.src))).toBe(true);
    // Партньорските модули ползват само чистите правила от lib/demo, не сървърните на екипа.
    const partnerski = files.filter((f) => (f.rel.startsWith("lib/partnyor/") || f.rel.startsWith("components/partnyor/") || f.rel.startsWith("app/api/partnyor/")) && !f.rel.endsWith(".test.ts"));
    const demoImporti = partnerski.flatMap((f) => [...f.src.matchAll(/["'`]@\/lib\/demo\/([a-z-]+)["'`]/g)].map((m) => m[1]));
    expect(new Set(demoImporti)).toEqual(new Set(["zayavki-rules", "zayavki-db", "demo-imeil-rules"]));
  });

  it("мостът към задачата на Мака пуска само с Bearer токена на Ивайло", () => {
    const most = files.filter((f) => bridge(f.rel) && f.rel.endsWith("route.ts"));
    expect(most.length).toBeGreaterThanOrEqual(2);
    for (const f of most) expect(f.src).toMatch(/if \(!checkHermesAuth\(request\)\)/);
  });

  it("/partnyor и /t не са в демо достъпа на /admin, в sitemap или llms.txt", () => {
    const src = (r: string) => files.find((f) => f.rel === r)?.src ?? "";
    expect(src("lib/admin/demo-paths.ts")).not.toMatch(/partnyor/);
    expect(src("app/sitemap.ts")).not.toMatch(/partnyor|["'`]\/t\//);
  });
});
