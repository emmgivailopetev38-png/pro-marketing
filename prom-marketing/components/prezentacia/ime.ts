/** Първото име на партньора за реда най-горе. Профилът е попълнен от човека: показва се само
 *  нещо, което прилича на име, никога телефон, адрес или реклама. */
export function parvoIme(cyaloIme: string | null | undefined): string | null {
  const ime = (cyaloIme ?? "").trim().split(/\s+/)[0];
  return /^\p{L}[\p{L}-]{1,19}$/u.test(ime) ? ime : null;
}
