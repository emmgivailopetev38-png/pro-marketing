// Двата светлинни обема: за отворената къща (отгоре) и за затворената (при
// разходка). Първо се смята този, който се гледа; другият чака свободно време
// на браузъра или първото влизане вътре.

import { pusniObem, type ObemRabota, type ObemRezultat, type ObemVhod } from "./obem";

export type Obem = ObemRezultat & { srednoStaia: Map<string, number> };
export type KoyObem = "otvoren" | "zatvoren";

export class Obemi {
  otvoren: Obem | null = null;
  zatvoren: Obem | null = null;
  private chakat = new Set<KoyObem>();
  private rabota: { koy: KoyObem; r: ObemRabota } | null = null;
  private gleda: KoyObem = "otvoren";
  private vhod: ((k: KoyObem) => ObemVhod) | null = null;

  constructor(
    private sredno: (r: ObemRezultat) => Map<string, number>,
    private gotov: () => void, // нов обем пред камерата: сменя се в униформите
  ) {}

  // Нова сцена или нови материали: и двата обема остаряват.
  smetni(vhod: (k: KoyObem) => ObemVhod) {
    this.spri();
    this.vhod = vhod;
    this.chakat = new Set<KoyObem>(["otvoren", "zatvoren"]);
    this.naredi();
  }

  gledam(k: KoyObem) {
    this.gleda = k;
    this.naredi();
  }

  // За снимка: обемът пред камерата се довършва на място. true, ако е чакал.
  dovarshi(): boolean {
    if (this[this.gleda] || this.rabota?.koy !== this.gleda) return false;
    this.rabota.r.dovarshi();
    return true;
  }

  private naredi() {
    const k = this.chakat.has(this.gleda) ? this.gleda : [...this.chakat][0];
    if (!k || !this.vhod) return;
    const tiho = k !== this.gleda;
    if (this.rabota?.koy === k) {
      this.rabota.r.tiho(tiho);
      return;
    }
    this.spri();
    const r = pusniObem(this.vhod(k), tiho, (o) => {
      const star = this[k];
      this[k] = { ...o, srednoStaia: this.sredno(o) };
      this.chakat.delete(k);
      this.rabota = null;
      if (k === this.gleda) this.gotov();
      star?.cvyat.dispose();
      star?.posoka.dispose();
      this.naredi();
    });
    this.rabota = { koy: k, r };
  }

  private spri() {
    this.rabota?.r.spri();
    this.rabota = null;
  }

  osvobodi() {
    this.spri();
    this.chakat.clear();
    for (const o of [this.otvoren, this.zatvoren]) {
      o?.cvyat.dispose();
      o?.posoka.dispose();
    }
    this.otvoren = this.zatvoren = null;
  }
}
