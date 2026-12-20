// Числата по български: десетична запетая, интервал за хилядите.

const SPACE = " "; // неразделим интервал

export function chislo(n: number, znaci = 2): string {
  const fixed = Math.abs(n).toFixed(znaci);
  const [cyalo, drob] = fixed.split(".");
  const s = cyalo.replace(/\B(?=(\d{3})+(?!\d))/g, SPACE);
  return (n < 0 ? "−" : "") + (drob ? `${s},${drob}` : s);
}

// 3,00 м · 18,40 € · 24 680 €
export function metri(n: number): string {
  return `${chislo(n, 2)}${SPACE}м`;
}

export function sm(n: number): string {
  return `${chislo(Math.round(n * 100), 0)}${SPACE}см`;
}

export function kvm(n: number, znaci = 2): string {
  return `${chislo(n, znaci)}${SPACE}кв.${SPACE}м`;
}

export function evro(n: number, znaci = 0): string {
  return `${chislo(n, znaci)}${SPACE}€`;
}

export function otDo(ot: number, do_: number): string {
  return `${chislo(ot, 0)}–${chislo(do_, 0)}${SPACE}€`;
}
