/* Чатът на сайта с обвивката: един за браузъра, сървъра и админа. */
import { chat } from "../index";
import { napraviUmen } from "./umen";
import { ZNANIYA } from "./znaniya";

export const umen = napraviUmen(chat, ZNANIYA);

export { napraviUmen } from "./umen";
export type { Obyasnenie, Otgovor2, Sega, Sreda, Umen, Znaniya } from "./tipove";
