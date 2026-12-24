/** Тайният линк на договора /dogovor/<token> (24.12.2026). Само на сървъра. */
import { newToken } from "@/lib/oferti/token";

export { eDogovorToken } from "./status-rules";

/** 28 знака, около 138 бита. */
export const novDogovorToken = () => newToken(28);
