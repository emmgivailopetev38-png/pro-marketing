/* =====================================================================
   Всички сцени по име. От 22.12.2026 са архитектурни макети (maket/).
   ===================================================================== */
import { chat, crm, glas, poshta, softuer } from "./maket/maketi-a";
import { filtar, integracii, marketing, sadarjanie, sait } from "./maket/maketi-b";
import { ekspert, niva, obratno, protses, vapros } from "./maket/maketi-v";
import { klienti, otziv, smetka, video } from "./maket/maketi-g";
import { mrezhi, obuchenie, partnyor, uspeh, vaucher } from "./maket/maketi-d";
import { kameri, lichnost, narachnik, sreshta } from "./maket/maketi-e";
import { borsa, podarak, spisak } from "./maket/maketi-j";
import { agent, recepcia, stapki, troika, vnedryavane } from "./maket/maketi-s";
import { poddrazhka, zashtita } from "./maket/maketi-z";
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
  | "niva"
  /* секциите и страниците (22.12.2026, втора част) */
  | "otziv"
  | "video"
  | "smetka"
  | "klienti"
  | "mrezhi"
  | "uspeh"
  | "obuchenie"
  | "vaucher"
  | "partnyor"
  | "sreshta"
  | "narachnik"
  | "kameri"
  | "lichnost"
  | "podarak"
  | "borsa"
  | "spisak"
  /* стълбовете (24.12.2026): макет, който показва текста до себе си */
  | "agent"
  | "recepcia"
  | "stapki"
  | "vnedryavane"
  | "troika"
  /* киберсигурността и поддръжката (26.12.2026) */
  | "zashtita"
  | "poddrazhka";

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
  otziv,
  video,
  smetka,
  klienti,
  mrezhi,
  uspeh,
  obuchenie,
  vaucher,
  partnyor,
  sreshta,
  narachnik,
  kameri,
  lichnost,
  podarak,
  borsa,
  spisak,
  agent,
  recepcia,
  stapki,
  vnedryavane,
  troika,
  zashtita,
  poddrazhka,
};
