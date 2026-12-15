import { DNI_ZAKRILA, KOMISIONA, KOMISIONA_POVISHENA, PRAG_POVISHENA, USLUGI, VAPROSI, evro, komisiona } from "@/lib/site/targovci";
import { VAPROSI_NUZHDA, imeNaUsluga, zaPartnyor } from "@/lib/partnyor/narachnik";

const pct = (x: number) => `${Math.round(x * 100)} %`;

/** На /targovci отговорът е „прати ни я във Viber“ — партньорът си я записва сам в портала. */
const MOI_KLIENT = {
  v: "Как се знае, че клиентът е мой?",
  o: `Записваш фирмата в „Моите фирми“, преди Ивайло да говори с нея. Купи ли в рамките на ${DNI_ZAKRILA} дни, сделката е твоя.`,
};

/** „Цени и твоите %“ — същите условия като публичната /targovci. */
export function Ceni() {
  const vaprosi = VAPROSI.filter((q) => !/Пловдив/.test(q.o)).map((q) => (q.v === MOI_KLIENT.v ? MOI_KLIENT : { v: zaPartnyor(q.v), o: zaPartnyor(q.o) }));
  return (
    <>
      <section className="pt-card">
        <h2>💶 Цени и твоите %</h2>
        <p style={{ marginTop: 0 }}>
          Взимаш <b>{pct(KOMISIONA)}</b> от всяко плащане на клиента, а от {PRAG_POVISHENA}-ата си платена сделка <b>{pct(KOMISIONA_POVISHENA)}</b>. Плюс {pct(KOMISIONA)} от
          месечната поддръжка, докато клиентът плаща. Цените са без ДДС. Нагоре можеш да ги вдигаш свободно, и твоите проценти растат с тях.
        </p>
        <table className="pt-table">
          <tbody>
            {USLUGI.map((u) => (
              <tr key={u.id}>
                <td>
                  <b>{imeNaUsluga(u)}</b>
                  <br />
                  <span className="pt-muted">{zaPartnyor(u.kakvo)}</span>
                  <br />
                  <span className="pt-muted">👉 {zaPartnyor(u.zaKogo)}</span>
                </td>
                <td className="n">
                  {u.cena > 0 && (
                    <>
                      {u.ot ? "от " : ""}
                      <b>{evro(u.cena)}</b>
                      <br />
                      <span style={{ color: "#34d399" }}>ти: {evro(komisiona(u.cena))}</span>
                      <br />
                    </>
                  )}
                  {u.mesechno > 0 && (
                    <>
                      {evro(u.mesechno)}/мес.
                      <br />
                      <span style={{ color: "#34d399" }}>ти: {evro(komisiona(u.mesechno))}/мес.</span>
                    </>
                  )}
                  {u.minimum ? <div className="pt-muted">мин. {evro(u.minimum)}</div> : null}
                  {u.primer ? <div className="pt-muted">по оферта</div> : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="pt-card">
        <h2>🗣 Как да говориш с фирма</h2>
        <p style={{ marginTop: 0 }}>
          Съветът на Ивайло: <b>питай за проблема</b>. Чуй какво ги боли и предложи <b>до 3 неща</b>, които решават точно него. Не изреждай всичко, което правим.
        </p>
        {VAPROSI_NUZHDA.map((a) => (
          <div key={a.pitai} className="pt-q">
            <b>❓ {a.pitai}</b>
            <div className="pt-muted">Знакът: {a.znak}</div>
            <div>👉 {a.predlagash}</div>
          </div>
        ))}
      </section>

      <section className="pt-card">
        <h2>Въпроси за условията</h2>
        {vaprosi.map((q) => (
          <div key={q.v} className="pt-q">
            <b>{q.v}</b>
            <div>{q.o}</div>
          </div>
        ))}
      </section>
    </>
  );
}
