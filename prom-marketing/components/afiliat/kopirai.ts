/** Копира текста; false, когато браузърът не дава. */
export async function kopiraiTekst(tekst: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(tekst);
    return true;
  } catch {
    const predi = document.activeElement;
    const t = document.createElement("textarea");
    t.value = tekst;
    t.style.position = "fixed";
    t.style.opacity = "0";
    document.body.appendChild(t);
    t.select();
    let stana = false;
    try {
      stana = document.execCommand("copy");
    } catch {
      // браузърът не дава: казваме го на бутона
    }
    t.remove();
    if (predi instanceof HTMLElement) predi.focus({ preventScroll: true });
    return stana;
  }
}
