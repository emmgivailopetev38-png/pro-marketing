/* Събира данните на обвивката от отделните файлове. Самите текстове са там. */

import { ASPEKTI_BRANSHOVE } from "./aspekti-branshove";
import { ASPEKTI_STAPKI } from "./aspekti-stapki";
import { ASPEKTI_USLUGI } from "./aspekti-uslugi";
import { BOLKI } from "./bolki";
import { STRANICI } from "./stranici";
import { PO_CHAS, TEKSTOVE } from "./tekstove";
import { ASPEKT_OT, TEMI } from "./temi";
import type { Znaniya } from "./tipove";
import { VODACH_DANNI } from "./vodach-danni";
import { ZAKACHKI } from "./zakachki";

export const ZNANIYA: Znaniya = {
  temi: TEMI,
  aspektOt: ASPEKT_OT,
  // темите в трите файла не се застъпват
  aspekti: { ...ASPEKTI_USLUGI, ...ASPEKTI_STAPKI, ...ASPEKTI_BRANSHOVE },
  bolki: BOLKI,
  stranici: STRANICI,
  vodach: VODACH_DANNI,
  tekstove: TEKSTOVE,
  poChas: PO_CHAS,
  zakachki: ZAKACHKI,
};
