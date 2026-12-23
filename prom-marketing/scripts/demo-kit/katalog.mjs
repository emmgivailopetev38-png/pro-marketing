#!/usr/bin/env node
/* Пише components/demo-kit/KATALOG.md: всички лични демота с файловете им и първия ред от коментара на всеки файл.
   Пуска се без аргументи от prom-marketing/. Само чете демотата. */
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const RAZSH = /\.(tsx?|css)$/;
const redove = (s) => s.trimEnd().split("\n").length;
const papki = (d) => (existsSync(d) ? readdirSync(d).filter((f) => statSync(join(d, f)).isDirectory()) : []);
const vsichki = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? vsichki(join(d, f)).map((x) => `${f}/${x}`) : [f])).filter((f) => RAZSH.test(f) && !/\.test\./.test(f));

/** Първият ред на първия коментар-блок; служебните редове се прескачат. */
export function koment(s) {
  const m = s.replace(/\/\* eslint-[\s\S]*?\*\//g, "").match(/\/\*+([\s\S]*?)\*\//);
  const r = m?.[1].split("\n").map((x) => x.replace(/^\s*\*?\s*/, "").trim()).find(Boolean) ?? "";
  return skasi(r.replace(/ [\u2013\u2014] /g, ": "));
}
function skasi(r) {
  return r.length > 80 ? `${r.slice(0, 79)}…` : r;
}

export function registar(koren) {
  const s = readFileSync(join(koren, "lib/demo/registar.ts"), "utf8");
  const spisak = s.slice(s.indexOf("DEMO_REGISTAR"));
  const vzemi = (b, k) => b.match(new RegExp(`${k}: "([^"]*)"`))?.[1] ?? "";
  return [...spisak.matchAll(/\{\s*path:[\s\S]*?\n {2}\}/g)].map(([b]) => ({ path: vzemi(b, "path"), ime: vzemi(b, "ime"), tema: vzemi(b, "tema"), data: vzemi(b, "data") }));
}

function dataOtGit(koren, papka) {
  try {
    return execFileSync("git", ["log", "--diff-filter=A", "--format=%cs", "--", papka], { cwd: koren, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim().split("\n").pop() ?? "";
  } catch {
    return "";
  }
}

export function katalog(koren) {
  const reg = registar(koren);
  const nameri = new Map();
  const dobavi = (papka, path) => {
    if (existsSync(join(koren, papka)) && !nameri.has(papka)) nameri.set(papka, path);
  };
  for (const z of reg) {
    /* Адрес с динамична папка (/demo/protokol/[firma]) се брои към папката на темата. */
    const tema = `app${z.path.slice(0, z.path.lastIndexOf("/"))}`;
    if (!z.path.startsWith("/demo/bni/") && !existsSync(join(koren, `app${z.path}`)) && papki(join(koren, tema)).some((d) => d.startsWith("["))) dobavi(tema, z.path);
  }
  for (const z of reg) dobavi(z.path.startsWith("/demo/bni/") ? "app/demo/bni" : `app${z.path}`, z.path.startsWith("/demo/bni/") ? "/demo/bni/<име>" : z.path);
  for (const d of papki(join(koren, "app/t/[slug]/demo"))) if (!d.startsWith("[")) dobavi(`app/t/[slug]/demo/${d}`, `/t/<партньор>/demo/${d}`);
  /* Останалите папки app/demo/<тема>/<име> със своя страница, без вътрешните на вече намерено демо. */
  for (const t of papki(join(koren, "app/demo")))
    for (const i of papki(join(koren, "app/demo", t))) {
      const p = `app/demo/${t}/${i}`;
      if (!/^[[_]/.test(i) && existsSync(join(koren, p, "page.tsx")) && ![...nameri.keys()].some((x) => p.startsWith(`${x}/`))) dobavi(p, `/demo/${t}/${i}`);
    }

  return [...nameri].map(([papka, path]) => {
    const z = reg.find((x) => x.path === path);
    const failove = vsichki(join(koren, papka)).map((f) => {
      const s = readFileSync(join(koren, papka, f), "utf8");
      return { f, n: redove(s), k: f.endsWith(".css") ? "" : koment(s), kit: s.includes("@/components/demo-kit"), s };
    });
    const page = failove.find((x) => x.f === "page.tsx");
    const zaglavie = page?.s.match(/(?:title|TITLE)\w*\s*[:=]\s*(?:\{\s*absolute:\s*)?"([^"]+)"/)?.[1] ?? page?.k ?? "";
    return {
      path,
      papka,
      ime: papka === "app/demo/bni" ? "BNI Растеж (една страница, много хора)" : (z?.ime ?? ""),
      tema: papka === "app/demo/bni" ? "Идеи за AI след коледната среща, по бранш" : z?.tema || zaglavie,
      data: z?.data || dataOtGit(koren, papka) || "няма",
      redove: failove.reduce((a, x) => a + x.n, 0),
      kit: failove.some((x) => x.kit),
      failove: failove.map(({ f, n, k }) => ({ f, n, k })).sort((a, b) => b.n - a.n),
    };
  }).sort((a, b) => b.data.localeCompare(a.data) || a.path.localeCompare(b.path));
}

export function kamMd(d) {
  const glava = `# Каталог на личните демота

Пише се сам: \`node scripts/demo-kit/katalog.mjs\` от \`prom-marketing/\`. На ръка не се пипа. Най-силните парчета за копиране са в \`UAU.md\`.
Чети само таблицата (\`head -40\`), после едно демо: \`grep -A 14 '^## /demo/patronazh/milen' components/demo-kit/KATALOG.md\`.
${d.length} демота, ${d.reduce((a, x) => a + x.redove, 0)} собствени реда, върху комплекта: ${d.filter((x) => x.kit).length}.

| Път | За кого | Тема | Дата | Редове | Комплект |
|---|---|---|---|---|---|
${d.map((x) => `| ${x.path} | ${x.ime || "-"} | ${x.tema.replace(/\|/g, "/")} | ${x.data} | ${x.redove} | ${x.kit ? "да" : "не"} |`).join("\n")}
`;
  const tela = d.map((x) => `\n## ${x.path}\n\`${x.papka}\`\n${x.failove.filter((f) => f.n >= 80 && !/^(page|opengraph-image)\.tsx$/.test(f.f)).map((f) => `- ${f.f} ${f.n}${f.k ? `: ${f.k}` : ""}`).join("\n")}\n`);
  return glava + tela.join("");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const d = katalog(process.cwd());
  writeFileSync(join(process.cwd(), "components/demo-kit/KATALOG.md"), kamMd(d));
  console.log(`✅ components/demo-kit/KATALOG.md: ${d.length} демота, ${d.reduce((a, x) => a + x.redove, 0)} реда, върху комплекта ${d.filter((x) => x.kit).length}`);
}
