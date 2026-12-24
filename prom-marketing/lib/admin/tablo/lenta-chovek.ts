/** Реката на един човек от екипа в поле 600 × 44: шест равни места, дебелината е бройката в общ мащаб. */
const W = 600, H = 44, SREDA = H / 2;
const NAI_TANKO = 2.5;

const okr = (n: number) => Math.round(n * 10) / 10;

export function lentaNaChovek(stapki: readonly number[], naiMnogo: number): { patishta: string[]; suho: [number, number][] } {
  const n = stapki.length;
  const slot = W / Math.max(1, n);
  const max = Math.max(1, naiMnogo);
  const polu = (v: number) => (v > 0 ? Math.max(NAI_TANKO, (Math.min(v, max) / max) * H) / 2 : 0);
  const patishta: string[] = [];
  const suho: [number, number][] = [];
  // Поредните ненулеви стъпки са едно корито; всяка нула го прекъсва и остава пунктир.
  for (let i = 0; i < n; i++) {
    if (stapki[i] <= 0) {
      const posl = suho.at(-1);
      if (posl && posl[1] === okr(i * slot)) posl[1] = okr((i + 1) * slot);
      else suho.push([okr(i * slot), okr((i + 1) * slot)]);
      continue;
    }
    let j = i;
    while (j + 1 < n && stapki[j + 1] > 0) j++;
    let gore = `M${okr(i * slot)} ${okr(SREDA - polu(stapki[i]))}`;
    let dolu = "";
    for (let k = i; k <= j; k++) {
      const h = polu(stapki[k]), x1 = k * slot, ravno = x1 + slot * 0.45, kraj = x1 + slot;
      if (k === j) {
        gore += `H${okr(kraj)}V${okr(SREDA + h)}`;
        dolu = `H${okr(x1)}` + dolu;
      } else {
        const h2 = polu(stapki[k + 1]), m = (ravno + kraj) / 2;
        gore += `H${okr(ravno)}C${okr(m)} ${okr(SREDA - h)} ${okr(m)} ${okr(SREDA - h2)} ${okr(kraj)} ${okr(SREDA - h2)}`;
        dolu = `C${okr(m)} ${okr(SREDA + h2)} ${okr(m)} ${okr(SREDA + h)} ${okr(ravno)} ${okr(SREDA + h)}H${okr(x1)}` + dolu;
      }
    }
    patishta.push(`${gore}${dolu}Z`);
    i = j;
  }
  return { patishta, suho };
}
