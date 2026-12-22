import { createHmac } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { otpisvaneLink, proveriOtpisvane } from "@/lib/uebinar/otpisvane";
import { consentToken, unsubscribeToken, verifyConsentToken, verifyUnsubscribeToken } from "./unsubscribe-token";

const ID = "11111111-2222-3333-4444-555555555555";
const IZTEKAL = "stariya-iztekal-klyuch";
/** Подписът точно както го правеше старият код — пази вече пратените писма. */
const star = (key: string, text: string) => createHmac("sha256", key).update(text).digest("base64url").slice(0, 22);
const starUebinar = (key: string) => createHmac("sha256", key).update(`uebinar-otpisvane:${ID}`).digest("hex").slice(0, 24);

beforeEach(() => {
  for (const k of ["EMAIL_LINK_SECRET", "EMAIL_LINK_SECRET_OLD", "INTERNAL_SEND_TOKEN", "CRON_SECRET"]) vi.stubEnv(k, "");
});
afterEach(() => vi.unstubAllEnvs());

describe("преди новите променливи", () => {
  it("подписва и приема със старата верига", () => {
    vi.stubEnv("INTERNAL_SEND_TOKEN", IZTEKAL);
    vi.stubEnv("CRON_SECRET", "cron");
    expect(unsubscribeToken(ID)).toBe(star(IZTEKAL, ID));
    expect(verifyUnsubscribeToken(ID, star(IZTEKAL, ID))).toBe(true);
    expect(verifyConsentToken(ID, star(IZTEKAL, `saglasie:${ID}`))).toBe(true);
    expect(otpisvaneLink(ID)).toContain(`k=${ID}.${starUebinar("cron")}`);
  });

  it("без никакъв ключ няма линк и нищо не минава", () => {
    expect(unsubscribeToken(ID)).toBeNull();
    expect(consentToken(ID)).toBeNull();
    expect(verifyUnsubscribeToken(ID, star("x", ID))).toBe(false);
    expect(proveriOtpisvane(`${ID}.${starUebinar("x")}`)).toBeNull();
  });
});

describe("след смяната на токена", () => {
  beforeEach(() => {
    vi.stubEnv("EMAIL_LINK_SECRET", "nov-klyuch");
    vi.stubEnv("EMAIL_LINK_SECRET_OLD", IZTEKAL);
    vi.stubEnv("INTERNAL_SEND_TOKEN", "nov-api-token");
  });

  it("новите линкове са с EMAIL_LINK_SECRET, не с API токена", () => {
    expect(unsubscribeToken(ID)).toBe(star("nov-klyuch", ID));
    expect(verifyUnsubscribeToken(ID, unsubscribeToken(ID)!)).toBe(true);
    expect(verifyConsentToken(ID, consentToken(ID)!)).toBe(true);
  });

  it("отписването от вече пратено писмо още работи; старата верига също", () => {
    expect(verifyUnsubscribeToken(ID, star(IZTEKAL, ID))).toBe(true);
    expect(verifyUnsubscribeToken(ID, star("nov-api-token", ID))).toBe(true);
    expect(proveriOtpisvane(`${ID}.${starUebinar(IZTEKAL)}`)).toBe(ID);
    vi.stubEnv("CRON_SECRET", "cron");
    expect(proveriOtpisvane(`${ID}.${starUebinar("cron")}`)).toBe(ID);
  });

  it("съгласие с изтеклия ключ или с API токена не минава", () => {
    expect(verifyConsentToken(ID, star(IZTEKAL, `saglasie:${ID}`))).toBe(false);
    expect(verifyConsentToken(ID, star("nov-api-token", `saglasie:${ID}`))).toBe(false);
  });

  it("чужд ключ, чужд картон, другата цел и боклук не минават", () => {
    expect(verifyUnsubscribeToken(ID, star("drug", ID))).toBe(false);
    expect(verifyUnsubscribeToken("друг", star(IZTEKAL, ID))).toBe(false);
    expect(verifyUnsubscribeToken(ID, consentToken(ID)!)).toBe(false);
    expect(verifyConsentToken(ID, unsubscribeToken(ID)!)).toBe(false);
    expect(verifyUnsubscribeToken(ID, "")).toBe(false);
    // 22 знака, но повече байтове: не бива да хвърля
    expect(verifyUnsubscribeToken(ID, "я".repeat(22))).toBe(false);
    expect(proveriOtpisvane(`${ID}.${"я".repeat(24)}`)).toBeNull();
  });
});
