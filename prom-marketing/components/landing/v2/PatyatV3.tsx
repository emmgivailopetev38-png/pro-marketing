/* =====================================================================
   PatyatV3 — „как протича“ като картина (24.12.2026).

   Консултация → демо за твоята фирма → тестов период. Три 3D макета и една
   зелена линия, която се чертае със скрола (само CSS, animation-timeline:
   view()). Където браузърът не го поддържа или човек е изключил движението,
   линията стои начертана. Сървърен компонент; клиентски е само бутонът.
   Имената на стъпките идват от lib/site/priziv.ts.
   ===================================================================== */
import { Scena3D, type Vid3D } from "@/components/scena3d/Scena3D";
import { PRIZIV, PRIZIV_STAPKI } from "@/lib/site/priziv";
import { nb } from "@/lib/site/tipografia";
import { PrizivButon } from "./PrizivRed";
import s from "./PatyatV3.module.css";

type Red = { koi: "Ти" | "Ние"; tekst: string };

/* Редовете са в реда, в който се случват: понякога първи сме ние. */
const STANCII: Record<(typeof PRIZIV_STAPKI)[number]["kluch"], { vid: Vid3D; redove: [Red, Red] }> = {
  konsultacia: {
    vid: "sreshta",
    redove: [
      { koi: "Ти", tekst: "Разказваш как минава денят във фирмата и къде се губят запитвания." },
      { koi: "Ние", tekst: "За 60 минути онлайн намираме с теб откъде да започнеш." },
    ],
  },
  demo: {
    vid: "chat",
    redove: [
      { koi: "Ние", tekst: "Сглобяваме го по твоите услуги и по въпросите, които клиентите ти задават." },
      { koi: "Ти", tekst: "Пробваш го на телефона и казваш какво да се смени." },
    ],
  },
  test: {
    vid: "softuer",
    redove: [
      { koi: "Ние", tekst: "Пускаме системата при теб. Условията сме ги уточнили още на консултацията." },
      { koi: "Ти", tekst: "Работиш с нея всеки ден и гледаш как се справя." },
    ],
  },
};

export function PatyatV3() {
  return (
    <section id="patyat" aria-labelledby="patyat-zaglavie" className={`v2-section ${s.sekcia}`}>
      <div className="v2-wrap">
        <div className="v2-head">
          <h2 id="patyat-zaglavie" className="v2-title">
            {nb("Първо го виждаш, после решаваш")}
          </h2>
          <p className="v2-sub">
            {nb("Започваме с разговор за твоята фирма и стигаме до система, която пробваш в истинската работа.")}
          </p>
        </div>

        <ol className={s.pat}>
          {PRIZIV_STAPKI.map((st, i) => {
            const { vid, redove } = STANCII[st.kluch];
            return (
              <li key={st.kluch} className={s.stancia}>
                <Scena3D vid={vid} className={s.scena} />
                <span aria-hidden className={s.vazel}>{i + 1}</span>
                {i < PRIZIV_STAPKI.length - 1 && (
                  <span aria-hidden className={s.linia}><i /></span>
                )}
                <div className={s.tekst}>
                  <h3 className={s.ime}>{nb(st.ime)}</h3>
                  <dl className={s.redove}>
                    {redove.map((r) => (
                      <div key={r.koi} className={s.red}>
                        <dt>{r.koi}</dt>
                        <dd>{nb(r.tekst)}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </li>
            );
          })}
        </ol>

        <div className={s.krai}>
          <PrizivButon location="patyat" />
          <p className={s.koi}>{nb(PRIZIV.koi)}</p>
        </div>
      </div>
    </section>
  );
}
