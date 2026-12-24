import { expect, it } from "vitest";
import { dataBg, denSofia, dniVklyuchitelno, eData, eRaboten, kamRaboten, krayNaSrok, plusMeseci, velikden } from "./dati-rules";

it("дати", () => {
  expect(eData("2026-02-29")).toBe(false);
  expect(eData("2028-02-29")).toBe(true);
  expect(dataBg("2026-12-24")).toBe("24.12.2026 г.");
  expect(plusMeseci("2027-01-31", 1)).toBe("2027-02-28");
  expect(plusMeseci("2026-11-15", 4)).toBe("2027-03-15");
  expect(krayNaSrok("2027-01-11", 4)).toBe("2027-05-10");
  expect(dniVklyuchitelno("2027-01-11", "2027-05-10")).toBe(120);
  expect(denSofia("2026-12-31T22:30:00Z")).toBe("2027-01-01");
});

it("почивните дни", () => {
  expect([velikden(2025), velikden(2026), velikden(2027), velikden(2028)]).toEqual(["2025-04-20", "2026-04-12", "2027-05-02", "2028-04-16"]);
  // 26.12.2026 е събота: празниците се прехвърлят в понеделник, 28-и
  expect(eRaboten("2026-12-28")).toBe(false);
  expect(kamRaboten("2026-12-24")).toBe("2026-12-29");
  expect(kamRaboten("2027-01-11")).toBe("2027-01-11");
});
