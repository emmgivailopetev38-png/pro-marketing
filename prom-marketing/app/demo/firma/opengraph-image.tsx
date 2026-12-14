import { RAZMER, ogKartina } from "./ogKartina";

export const alt = "Сутринта на фирмата с AI: отчет в 8:00, примерни данни";
export const size = RAZMER;
export const contentType = "image/png";

export default async function Image() {
  return ogKartina(null);
}
