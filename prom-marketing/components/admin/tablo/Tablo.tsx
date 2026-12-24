import "./tablo.css";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";

import { Pazi } from "@/components/admin/predpazitel/Pazi";
import type { TabloModel } from "@/lib/admin/tablo/model";
import { pazen } from "@/lib/admin/tablo/obshto";

import { BarzoKam } from "./BarzoKam";
import { Dostavka, izvodProekti } from "./Dostavka";
import { Ekip, izvodEkip } from "./Ekip";
import { Geroy } from "./Geroy";
import { Sekcia } from "./Obshti";
import { Parite } from "./Parite";
import { Prodazhbi } from "./Prodazhbi";
import { Pult } from "./Pult";

/**
 * Таблото на /admin: реката, пултът за деня, парите, продажбите, екипът, доставката.
 * Само показва готовия модел (lib/admin/tablo/model.ts). Партньорите и афилиейтите имат
 * свои заявки и идват отвън като готови секции: чакат в свой Suspense, за да не бавят таблото.
 *
 * Всяка част е в свой предпазител (Pazi): счупи ли се една, останалите и „Бързо към“ се виждат.
 * Реката и частите на „Продажбите“ са обвити вътре в своите файлове, за да останат заглавията им.
 */
export function Tablo({ m, partnyori, afiliati }: { m: TabloModel; partnyori?: ReactNode; afiliati?: ReactNode }) {
  // Редът на телефона е извън предпазителите на двата панела, затова се смята в свой.
  const red = (chast: string, f: () => string | null, bez: string) => pazen(chast, [], [], f) ?? bez;
  return (
    <div className="tbl">
      <Geroy m={m} />
      <Pazi chast="Пултът за днес">{() => <Pult m={m} />}</Pazi>
      <Pazi chast="Парите">{() => <Parite m={m} />}</Pazi>
      <Prodazhbi m={m} />
      <Sekcia
        id="ekip" ime="Екипът и доставката"
        naTelefon={{
          izvod: red("редът на екипа", () => m.ekip && izvodEkip(m.ekip), "Числата на екипа не се заредиха"),
          vnimanie: red("редът на проектите", () => m.dostavka && izvodProekti(m.dostavka, m.sega), "Проектите не се заредиха"),
        }}
        deistvie={<Link href="/ekip/dashboard" prefetch={false} className="tbl-vrazka">Таблото на екипа <ArrowRight size={15} aria-hidden /></Link>}
      >
        <div className="tbl-mrezha tbl-ekip-red">
          <Pazi chast="Екипът">{() => <Ekip m={m} />}</Pazi>
          <Pazi chast="Оферти и проекти">{() => <Dostavka m={m} />}</Pazi>
        </div>
      </Sekcia>
      {partnyori ? (
        <Pazi chast="Партньорите">
          <Suspense fallback={null}>{partnyori}</Suspense>
        </Pazi>
      ) : null}
      {afiliati ? (
        <Pazi chast="Афилиейтите">
          <Suspense fallback={null}>{afiliati}</Suspense>
        </Pazi>
      ) : null}
      <Pazi chast="Бързо към">{() => <BarzoKam m={m} />}</Pazi>
    </div>
  );
}
