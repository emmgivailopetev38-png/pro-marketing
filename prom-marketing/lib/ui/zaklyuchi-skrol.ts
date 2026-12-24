/* Заключване на скрола, докато е отворено меню или прозорец (24.12.2026, скорост).

   Досега app/v2/ritam.css гледаше html:has(body[style*="overflow: hidden"]) и браузърът
   преизчисляваше целия документ при всяка промяна на style където и да е (TBT на
   телефон 1139 → 487 ms без този ред). Сега CSS-ът гледа data-pm-zaklyucheno на <html>. */

const ATR = "data-pm-zaklyucheno";
let broi = 0;
let predi = "";

/* Атрибутът следва body, за да важи и за чуждите заключвания (прозорецът на Cal.com). */
function sverka() {
  document.documentElement.toggleAttribute(ATR, document.body.style.overflow === "hidden");
}

/** Заключва скрола. Връща функцията, която го отключва; при два отворени прозореца
 *  скролът тръгва чак след затварянето на последния. */
export function zaklyuchiSkrola(): () => void {
  if (broi === 0) predi = document.body.style.overflow;
  broi += 1;
  document.body.style.overflow = "hidden";
  sverka();

  let otklyucheno = false;
  return () => {
    if (otklyucheno) return;
    otklyucheno = true;
    broi -= 1;
    if (broi > 0) return;
    document.body.style.overflow = predi;
    sverka();
  };
}

/** Следи код, който пише body.style.overflow сам. Наблюдава само style на body,
 *  затова не струва нищо при останалите промени по страницата. */
export function sledZaklyuchvaniyata(): () => void {
  sverka();
  const nabl = new MutationObserver(sverka);
  nabl.observe(document.body, { attributes: true, attributeFilter: ["style"] });
  return () => nabl.disconnect();
}
