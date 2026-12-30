import { expect, it } from "vitest";
import { proveriAdres } from "@/lib/chatbot/gotovi/umen/zakoni";
import { isPrivatePath } from "./site";

it.each(["/chas", "/prezentacia"])("%s (личните линкове на партньорите) не влиза в индекса и чатът на сайта не води към нея", (put) => {
  expect(isPrivatePath(put)).toBe(true);
  expect(proveriAdres(put).join()).toContain("е забранен");
});
