#!/usr/bin/env node
/* Прегледът на телефон и компютър с истински браузър (headless), при пуснат dev сървър:
   node scripts/demo-kit/pregled.mjs <url> [папка за снимки]
   Преливане, цели ≥ 44 px, уау-то пред очите след бутона в Началото, „Покажи края“, мъртви бутони, намалено движение, конзола. */
import { createRequire } from "node:module";
const { chromium } = createRequire(`${process.cwd()}/package.json`)("playwright");

const [url, snimki] = process.argv.slice(2);
if (!url) {
  console.error("❌ дай адреса на демото, напр. http://localhost:4100/demo/kit/primer");
  process.exit(2);
}
const br = await chromium.launch();
let zle = 0;
const red = (ok, t) => {
  if (!ok) zle++;
  console.log(`${ok ? "✅" : "❌"} ${t}`);
};

async function stranica(width, height, reducedMotion = "no-preference") {
  const ctx = await br.newContext({ viewport: { width, height }, reducedMotion, hasTouch: width < 700 });
  const p = await ctx.newPage();
  p.greshki = [];
  p.on("console", (m) => m.type() === "error" && p.greshki.push(m.text().slice(0, 200)));
  p.on("pageerror", (e) => p.greshki.push(String(e).slice(0, 200)));
  await p.goto(url, { waitUntil: "load", timeout: 120000 });
  await p.waitForSelector("[data-tema]");
  await p.waitForTimeout(1500);
  const bis = p.getByRole("button", { name: "Само необходимите" });
  if (await bis.count()) await bis.click().catch(() => {});
  return p;
}
const preliva = (p) => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
/* Само видимите бутони и линкове в демото, по-ниски или по-тесни от 44 px. */
const malki = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll("[data-tema] :is(button, a, summary, input)")]
      .map((e) => ({ r: e.getBoundingClientRect(), t: (e.getAttribute("aria-label") || e.textContent || e.id).trim().slice(0, 40) }))
      .filter(({ r }) => r.width > 0 && (r.height < 43.5 || r.width < 43.5))
      .map(({ r, t }) => `${t} ${Math.round(r.width)}×${Math.round(r.height)}`),
  );
/* Печатът в отворения екран (този в Началото не се брои). */
const gotovo = (p) => p.locator("[data-ekran]:not([hidden])").getByText(/✓$/).filter({ hasText: "Готово" }).count();
/* „Снимка“ на видимото състояние: текст, избрани, отметнати, стойности. */
const lice = (p) =>
  p.evaluate(() => {
    const k = document.querySelector("#kit-ekran").parentElement;
    return k.innerText + [...k.querySelectorAll("[aria-pressed],[aria-checked],[aria-current]")].map((e) => `${e.getAttribute("aria-pressed")}${e.getAttribute("aria-checked")}${e.getAttribute("aria-current")}`).join() + Math.round(window.scrollY / 40);
  });
const snimai = async (p, ime) => snimki && (await p.screenshot({ path: `${snimki}/${ime}.png` }));

for (const [w, h] of [[360, 740], [1280, 800]]) {
  const p = await stranica(w, h);
  const tel = w < 900;
  red((await preliva(p)) <= 0, `${w}: без хоризонтално преливане`);
  if (tel) await snimai(p, "kit-360-nachalo");
  await p.locator("[data-tema] header button").first().click();
  await p.waitForTimeout(3200);
  const v = await p.evaluate(() => {
    const lenta = document.querySelector("#kit-ekran").parentElement.firstElementChild.getBoundingClientRect();
    const vodach = document.querySelector("[aria-label='Водач']").getBoundingClientRect();
    const ekran = document.querySelector("[data-ekran]:not([hidden])").getBoundingClientRect();
    return { lenta: Math.round(lenta.top), vodach: Math.round(innerHeight - vodach.bottom), gore: Math.round(ekran.top), vidimo: Math.round(vodach.top - ekran.top), h: innerHeight };
  });
  red(v.gore >= 0 && v.vidimo > v.h * 0.45, `${w}: уау-то е пред очите без скрол (започва на ${v.gore} px, вижда се ${v.vidimo} px)`);
  if (tel) red(Math.abs(v.lenta) <= 1 && Math.abs(v.vodach) <= 1, `${w}: лентата горе и водачът долу са залепнали (${v.lenta}, ${v.vodach})`);
  await p.waitForTimeout(2600);
  await snimai(p, tel ? "kit-360-uau" : "kit-1280");
  const kraya = p.getByRole("button", { name: /^Покаж(и|ете) края$/ });
  if (await kraya.count()) {
    red((await gotovo(p)) === 0, `${w}: денят още върви, преди да се натисне „Покажи края“`);
    await kraya.first().click();
    await p.waitForTimeout(400);
    red((await gotovo(p)) > 0, `${w}: „Покажи края“ → „Готово за деня ✓“`);
  } else red((await gotovo(p)) > 0 || !(await p.locator("[data-ekran] [aria-label='Разговорът']").count()), `${w}: денят свърши сам за под 6 s, „Покажи края“ не е пробван`);

  /* Всеки екран: всеки бутон сменя нещо видимо. */
  const martvi = [];
  const mal = new Set();
  let natisnati = 0;
  const menu = p.locator("nav[aria-label='Екраните на системата'] button");
  for (let i = 0; i < (await menu.count()); i++) {
    await menu.nth(i).click();
    await p.waitForTimeout(700);
    (await malki(p)).forEach((x) => mal.add(x));
    if ((await preliva(p)) > 0) red(false, `${w}: екран ${i + 1} прелива`);
    const imena = await p.locator("[data-ekran]:not([hidden]) button").evaluateAll((b) => b.map((x) => x.textContent));
    for (let k = 0; k < imena.length; k++) {
      const b = p.locator("[data-ekran]:not([hidden]) button").nth(k);
      if (!(await b.count()) || !(await b.isVisible()) || (await b.isDisabled())) continue;
      if ((await b.getAttribute("aria-pressed")) === "true" && (await b.evaluate((x) => !!x.closest("[role=group]")))) continue;
      const predi = await lice(p);
      await b.click();
      await p.waitForTimeout(250);
      natisnati++;
      if ((await lice(p)) === predi) martvi.push(imena[k]);
    }
  }
  red(natisnati > 0 && !martvi.length, `${w}: ${natisnati} бутона в екраните, мъртви: ${martvi.join(" | ") || "няма"}`);
  for (let i = 0; i < 14; i++) {
    const b = p.locator("[aria-label='Водач'] button").last();
    const t = await b.innerText();
    await b.click();
    await p.waitForTimeout(350);
    if (/Накратко/.test(t)) break;
  }
  await p.waitForTimeout(900);
  red(await p.evaluate(() => Math.abs(document.querySelector("#nakratko-z").getBoundingClientRect().top) < innerHeight / 2), `${w}: последното „Напред“ води до „Накратко“`);
  (await malki(p)).forEach((x) => mal.add(x));
  red(!mal.size, `${w}: цели ≥ 44 px ${[...mal].join(" | ")}`);
  await p.locator("#krai-z").scrollIntoViewIfNeeded();
  await p.evaluate(() => document.querySelector("#krai-z").scrollIntoView({ block: "start" }));
  await p.waitForTimeout(1200);
  if (tel) await snimai(p, "kit-360-krai");
  await p.getByRole("button", { name: /Пусн(и|ете) отначало/ }).click();
  await p.waitForTimeout(1500);
  red(await p.evaluate(() => scrollY < 5), `${w}: „Пусни отначало“ връща в началото`);
  red(!p.greshki.length, `${w}: грешки в конзолата: ${p.greshki.length} ${p.greshki.slice(0, 3).join(" ; ")}`);
  await p.context().close();
}

const p = await stranica(360, 740, "reduce");
await p.locator("[data-tema] header button").first().click();
await p.waitForTimeout(200);
red((await gotovo(p)) > 0, "намалено движение: денят е готов без чакане");
red(await p.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length === 0), "намалено движение: нищо не се движи");
red(!p.greshki.length, `намалено движение: грешки ${p.greshki.length} ${p.greshki.slice(0, 2).join(" ; ")}`);
await br.close();
console.log(zle ? `ИТОГ: ❌ ${zle}` : "ИТОГ: ✅");
process.exit(zle ? 1 : 0);
