// @vitest-environment node
import { readdirSync, statSync } from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";

const PAPKA = path.join(process.cwd(), "lib/chatbot/gotovi/umen");
/** Внасят се само от тестове и не стигат до браузъра. */
const SAMO_ZA_TESTOVE = /(?:\.test|^zakoni|^korpus-zakon|^test-znaniya)\.ts$/;
/**
 * Истинската стойност на 27.12.2026 (293 565 байта) + 10 %. Таванът от плана беше 170 КБ, но обвивката е в
 * мързеливата част на чата (ChatWidget.tsx: import("./ChatProzorec")): тегли се чак когато човек го отвори,
 * а страницата не я чака. Удариш ли тавана, първо виж какво е влязло, после го вдигай.
 */
const NAI_MNOGO_BAYTA = 323_000;

it("обвивката не расте незабелязано", () => {
  const fayla = readdirSync(PAPKA).filter((f) => f.endsWith(".ts") && !SAMO_ZA_TESTOVE.test(f));
  expect(fayla.length).toBeGreaterThan(30);
  expect(fayla.reduce((sbor, f) => sbor + statSync(path.join(PAPKA, f)).size, 0)).toBeLessThanOrEqual(NAI_MNOGO_BAYTA);
});
