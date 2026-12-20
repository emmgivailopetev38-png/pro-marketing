/* =====================================================================
   Всички сцени по име. Част А (услугите) и Б (процеси и страници).
   ===================================================================== */
import { chat, crm, filtar, glas, integracii, poshta, softuer } from "./sceni-a";
import { ekspert, marketing, niva, obratno, protses, sadarjanie, sait, vapros } from "./sceni-b";
import type { Scena } from "./sceni-tip";

export type Vid3D =
  | "chat"
  | "glas"
  | "crm"
  | "softuer"
  | "poshta"
  | "integracii"
  | "filtar"
  | "sadarjanie"
  | "marketing"
  | "sait"
  | "protses"
  | "ekspert"
  | "vapros"
  | "obratno"
  | "niva";

export const SCENI: Record<Vid3D, Scena> = {
  chat,
  glas,
  crm,
  softuer,
  poshta,
  integracii,
  filtar,
  sadarjanie,
  marketing,
  sait,
  protses,
  ekspert,
  vapros,
  obratno,
  niva,
};
