import { DNI_ZAKRILA, KOMISIONA, KOMISIONA_POVISHENA, MIN_CENA, PRAG_POVISHENA, START, USLUGI, VAPROSI, evro, komisiona } from "@/lib/site/targovci";
import { VAPROSI_NUZHDA, imeNaUsluga, zaPartnyor } from "@/lib/partnyor/narachnik";

const pct = (x: number) => `${Math.round(x * 100)} %`;
const ZELENO = { color: "#34d399" } as const;

/** На /targovci отговорът е „прати ни я във Viber“; партньорът си я записва сам в портала. */
const MOI_KLIENT = {
  v: "Как се знае, че клиентът е мой?",
  o: `Записваш фирмата в „Моите фирми“, преди Ивайло да говори с нея. Купи ли в рамките на ${DNI_ZAKRILA} дни, сделката е твоя.`,
};

/** Ред от картата: емоджи + заглавие вляво, съдържанието вдясно. */
function Red({ ime, children }: { ime: string; children: React.ReactNode }) {
  return (
    <tr>
      <td style={{ width: "34%" }}>
        <b>{ime}</b>
      </td>
      <td>{children}</td>
    </tr>
  );
}

/** „💶 Цени и твоите %“: първо стартовият пакет, после „след това“, после условията. */
export function Ceni() {
  const vaprosi = VAPROSI.filter((q) => !/Пловдив/.test(q.o)).map((q) => (q.v === MOI_KLIENT.v ? MOI_KLIENT : { v: zaPartnyor(q.v), o: zaPartnyor(q.o) }));
  const oshte = USLUGI.filter((u) => u.id !== START.id);
  const podrazhka = START.mesechno;
  return (
    <>
      <section className="pt-card">
        <h2>💶 Цени и твоите %</h2>
        <p style={{ marginTop: 0 }}>
          Всички цени са без ДДС. Под {evro(MIN_CENA)} не продаваме. Нагоре вдигаш свободно и твоите проценти растат с цената.
        </p>

        <div className="pt-item hot">
          <b style={{ fontSize: 18 }}>⭐ {imeNaUsluga(START)}</b>
          <p style={{ margin: "6px 0" }}>{zaPartnyor(START.kakvo)}</p>
          <p className="pt-muted" style={{ margin: 0 }}>
            👉 За кого: {zaPartnyor(START.zaKogo)}
          </p>

          <table className="pt-table" style={{ marginTop: 10 }}>
            <tbody>
              <Red ime="⏱ Колко трае">{START.srok}, с 1 или 2 срещи на седмица с Ивайло и IT екипа.</Red>
              <Red ime="💶 Цената, еднократно">
                {START.niva?.map((n) => (
                  <div key={n.suma} style={{ marginBottom: 8 }}>
                    <b>{evro(n.suma)}</b> <span className="pt-muted">{n.koga}</span>
                    <br />
                    <span style={ZELENO}>
                      ти: {evro(komisiona(n.suma))} · от {PRAG_POVISHENA}-ата сделка {evro(komisiona(n.suma, KOMISIONA_POVISHENA))}
                    </span>
                  </div>
                ))}
              </Red>
              <Red ime="💳 Плащане">{START.plashtane}. Процента си взимаш от двете части.</Red>
              <Red ime="🔁 После, на месец">
                <div>AI планът: 20–100 €, плаща се направо на ChatGPT или Claude. От него комисионна няма.</div>
                <div style={{ marginTop: 4 }}>
                  Поддръжката на системата: {evro(podrazhka)}. <span style={ZELENO}>ти: {evro(komisiona(podrazhka))} на месец</span>, докато клиентът плаща.
                </div>
              </Red>
            </tbody>
          </table>

          <div className="pt-q">
            <b>Ако те питат „Еднократно ли е?“</b>
            <div>Да. Цената от {evro(MIN_CENA)} е за изработката и обучението и се плаща на 2 части.</div>
          </div>
          <div className="pt-q">
            <b>Ако те питат „После на месец има ли нещо?“</b>
            <div>Да, две неща: AI планът 20–100 € към платформата и поддръжката {evro(podrazhka)} към нас.</div>
          </div>
        </div>

        {oshte.map((u) => (
          <div key={u.id} className="pt-item">
            <b>{imeNaUsluga(u)}</b>
            <p style={{ margin: "6px 0" }}>{zaPartnyor(u.kakvo)}</p>
            <p className="pt-muted" style={{ margin: 0 }}>
              👉 За кого: {zaPartnyor(u.zaKogo)}
            </p>
            <p style={{ margin: "6px 0 0" }}>
              По оферта, от <b>{evro(u.cena)}</b>. <span style={ZELENO}>ти: {pct(KOMISIONA)} от сумата</span>
            </p>
          </div>
        ))}

        <p className="pt-muted" style={{ marginBottom: 0 }}>
          Твоите %: {pct(KOMISIONA)} от всяко плащане, от {PRAG_POVISHENA}-ата платена сделка {pct(KOMISIONA_POVISHENA)}. Иска ли клиентът по-евтино, махаме нещо от обхвата и цената остава от{" "}
          {evro(MIN_CENA)}.
        </p>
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
