import type { Buton, Predlozhenie } from "@/lib/afiliat/pomoshtnik/tipove";

/* Темите, които човек най-често търси на страницата, на която е. */

const TEMI_NA_STRANICA: Record<string, string[]> = {
  "/afiliat/zapishi": ["kakvo-vpisvam", "kogo-ne", "dublikat"],
  "/afiliat/klienti": ["statusi", "moite-klienti", "klient-otkaza"],
  "/afiliat/linkove": ["kak-raboti-linkat", "link-sreshta", "link-ne-raboti"],
  "/afiliat/materiali": ["saobshtenia", "postove", "videa-otzivi"],
  "/afiliat/ceni": ["smetachka", "kolko-poluchavam", "ceni"],
  "/afiliat/profil": ["smyana-danni", "vhod-parola"],
  "/afiliat/registracia": ["registracia", "vhod-parola", "taksi"],
  "/afiliat/vhod": ["registracia", "vhod-parola", "taksi"],
  "/afiliat/uslovia": ["kak-raboti", "koga-plashtate", "chiy-e-klientat"],
};

/** Бутоните на поздрава: главният, после темите за страницата, после останалите. Без повторения. */
export function sTemiZaStranicata(butoni: Buton[], pathname: string | null, tema: (kluch: string) => Predlozhenie | undefined): Buton[] {
  const novi = (TEMI_NA_STRANICA[pathname ?? ""] ?? [])
    .filter((kluch) => !butoni.some((b) => b.kam === kluch))
    .flatMap((kluch) => tema(kluch) ?? [])
    .map((t): Buton => ({ tekst: t.etiket, kam: t.kluch }));
  return [...butoni.filter((b) => b.glaven), ...novi, ...butoni.filter((b) => !b.glaven)];
}
