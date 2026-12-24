/** Кои редки действия има договорът (24.12.2026). Отделно от Deistvia.tsx: викат ги и сървърните страници. */
import { type EfektivenStatus, mozheDa } from "@/lib/dogovori/status-rules";

/** Заменя се и върнат, и анулиран договор: данните се пренасят в нова чернова. Същото правило е в zameni(). */
export const mozheZamyana = (s: EfektivenStatus) => ["izpraten", "otvoren", "iztekal", "otkazan", "anuliran"].includes(s);
/** `zamenen`: вече има нов на негово място. */
export const imaDeistvia = (s: EfektivenStatus, zamenen: boolean) => (mozheZamyana(s) && !zamenen) || mozheDa(s, "anulirai");
