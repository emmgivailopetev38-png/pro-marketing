/* Описанието на светлината в залата и редицата, по която трептят пробите в покой. */

export interface Svetlina {
  /** силата на тавана върху пода */
  tavan: number;
  cvyat: string;
  /** отразеното нагоре към тавана */
  otdolu: string;
  /** дневната светлина: посока към източника, сила, цвят, дял от кадрите */
  den: { p: [number, number, number]; sila: number; cvyat: string; dyal: number };
  sreda: number;
  ekspozicia: number;
}

export const halton = (i: number, b: number) => {
  let f = 1;
  let r = 0;
  while (i > 0) {
    f /= b;
    r += f * (i % b);
    i = Math.floor(i / b);
  }
  return r;
};
