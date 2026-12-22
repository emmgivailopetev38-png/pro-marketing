const STEPS = [
  {
    n: "01",
    title: "Discovery call",
    body: "60-минутен разговор. Обсъждаме клиента, целите, обхвата. Ти решаваш дали white-label или ProMarketing-branded.",
    tag: "Безплатно",
  },
  {
    n: "02",
    title: "Оферта по scope",
    body: "В рамките на 2 работни дни получаваш фиксирана цена за конкретния проект. Без скрити такси, без месечни абонаменти за теб.",
    tag: "2 раб. дни",
  },
  {
    n: "03",
    title: "Изпълнение + handover",
    body: "Изграждаме, тестваме, пускаме на живо. Ти получаваш playbook, видео обучение и достъп до дашборда. Поддръжката е по договаряне.",
    tag: "30–60 дни",
  },
];

export function PartneriProcess() {
  return (
    <section className="v2-section vc-meko">
      <div className="v2-wrap">
        <Glava3D vid="partnyor">
          <div className="v2-head">
            <span className="v2-eyebrow">03 · Как работим заедно</span>
            <h2 className="v2-title-plain">
              Три стъпки до <span className="v2-grad">handover</span>.
            </h2>
          </div>
        </Glava3D>

        <div className="vc-r3">
          {STEPS.map((s) => (
            <div key={s.n} className="v2-card vc-karta">
              <div className="mb-5 flex items-center justify-between gap-3">
                <span className="text-[40px] font-extrabold leading-none tabular-nums text-[var(--pm-g)] [font-family:var(--pm-display)]">
                  {s.n}
                </span>
                <span className="rounded-lg bg-[var(--pm-mark)] px-3 py-1.5 text-[14px] font-bold leading-tight text-[var(--pm-g-d)]">
                  {s.tag}
                </span>
              </div>
              <h3>{s.title}</h3>
              <p>{s.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
import { Glava3D } from "@/components/scena3d/Glava3D";
