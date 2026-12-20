import { DEMOTA_3D } from "@/lib/site/demota3d";
import { Pokaz3D, type Pokaz3DDemo } from "./Pokaz3D";
import st from "./demota3d.module.css";

/* 20.12.2026 — 3D демотата се пробват направо на началната страница (Ивайло: „Искам
   3D-тата да се виждат на първата страница“). Стои веднага след „Резултатите“: човекът
   току-що е видял числата и тук пипа самите системи, преди да стигне до услугите.
   Данните идват от lib/site/demota3d.ts; сцените се теглят чак когато секцията е в
   кадър (на телефон след допир), по една наведнъж. three.js не е в първия бандъл. */

const RED: { slug: string; tab: string }[] = [
  { slug: "hotel", tab: "Хотелът" },
  { slug: "kashta", tab: "Къщата" },
  { slug: "apartament", tab: "Апартаментът" },
  { slug: "magazin", tab: "Магазинът" },
];

const DEMOTA: Pokaz3DDemo[] = RED.flatMap(({ slug, tab }) => {
  const d = DEMOTA_3D.find((x) => x.slug === slug);
  return d ? [{ slug, tab, zaKogo: d.zaKogo, kakvo: d.kakvo, href: d.href, korica: d.korica }] : [];
});

export function Demota3DV2() {
  return (
    <section id="3d-demota" className={st.sekcia} aria-labelledby="d3-z">
      <div className={st.vatre}>
        <div className={st.glava}>
          <h2 id="d3-z" className={st.h2}>
            Пробвай 3D-то, без да излизаш от страницата
          </h2>
          <p className={st.pod}>
            Избери демо и го завърти. Това са анонимни копия на демота, които направихме за клиенти.
            Данните в тях са примерни.
          </p>
        </div>
        <Pokaz3D demota={DEMOTA} />
      </div>
    </section>
  );
}
