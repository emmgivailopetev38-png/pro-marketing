/* =====================================================================
   Всички сцени по име. От 22.12.2026 са архитектурни макети (maket/).
   Предишните (sceni-a.tsx, sceni-b.tsx) вече не се показват.
   ===================================================================== */
import { chat, crm, glas, poshta, softuer } from "./maket/maketi-a";
import { filtar, integracii, marketing, sadarjanie, sait } from "./maket/maketi-b";
import { ekspert, niva, obratno, protses, vapros } from "./maket/maketi-v";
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
