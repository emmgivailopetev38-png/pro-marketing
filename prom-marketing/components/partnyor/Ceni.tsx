import { DNI_ZAKRILA, KOMISIONA, KOMISIONA_POVISHENA, MIN_CENA, PAKETI, PRAG_POVISHENA, START, TAKSA_MARKETING, USLUGI, VAPROSI, evro, komisiona, type Usluga } from "@/lib/site/targovci";
import { KOI_VARIANT, SAOBSHTENIE_VARIANT_2, VAPROSI_NUZHDA, imeNaUsluga, zaPartnyor } from "@/lib/partnyor/narachnik";
import { KopiraiViber } from "./ui";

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

/** Картата на един вариант на стартовия пакет: какво е, колко трае, нивата и твоите %. */
function Paket({ u, nomer }: { u: Usluga; nomer: number }) {
  const mesechno = u.mesechno;
  // Само маркетингът има такса (mesechnoKakvo); при другия вариант месечното е поддръжката.
  const sTaksa = Boolean(u.mesechnoKakvo);
  return (
    <div className={`pt-item${nomer === 1 ? " hot" : ""}`}>
      <span className="pt-muted" style={{ fontSize: 13 }}>
        Вариант {nomer}
      </span>
      <br />
      <b style={{ fontSize: 18 }}>⭐ {imeNaUsluga(u)}</b>
      <p style={{ margin: "6px 0" }}>{zaPartnyor(u.kakvo)}</p>
      <p className="pt-muted" style={{ margin: 0 }}>
        👉 За кого: {zaPartnyor(u.zaKogo)}
      </p>

      <table className="pt-table" style={{ marginTop: 10 }}>
        <tbody>
          <Red ime="⏱ Колко трае">{u.srok}</Red>
          {u.obuchenie && <Red ime="🎓 Обучението">{u.obuchenie}</Red>}
          <Red ime={sTaksa ? "💶 Инсталацията, еднократно" : "💶 Цената, еднократно"}>
            {u.niva?.map((n) => (
              <div key={n.suma} style={{ marginBottom: 8 }}>
                <b>{evro(n.suma)}</b> <span className="pt-muted">{n.koga}</span>
                <br />
                <span style={ZELENO}>
                  ти: {evro(komisiona(n.suma))} · от {PRAG_POVISHENA}-ата сделка {evro(komisiona(n.suma, KOMISIONA_POVISHENA))}
                </span>
              </div>
            ))}
          </Red>
          <Red ime="💳 Плащане">{u.plashtane}. Процента си взимаш от двете части.</Red>
          <Red ime="🔁 После, на месец">
            <div>AI планът: 20–100 €, плаща се направо на ChatGPT или Claude. От него комисионна няма.</div>
            {sTaksa && <div style={{ marginTop: 4 }}>Рекламният бюджет е на клиента и той го плаща направо на рекламната платформа.</div>}
            <div style={{ marginTop: 4 }}>
              {sTaksa ? "Такса за маркетинга" : "Поддръжката на системата"}: {evro(mesechno)} на месец · <span style={ZELENO}>ти: {evro(komisiona(mesechno))} на месец</span>, докато клиентът плаща.
            </div>
          </Red>
        </tbody>
      </table>
    </div>
  );
}

/** „💶 Цени и твоите %“: двата варианта на стартовия пакет, кой кога, после „след това“ и условията. */
export function Ceni() {
  const vaprosi = VAPROSI.filter((q) => !/Пловдив/.test(q.o)).map((q) => (q.v === MOI_KLIENT.v ? MOI_KLIENT : { v: zaPartnyor(q.v), o: zaPartnyor(q.o) }));
  const oshte = USLUGI.filter((u) => !u.niva);
  const podrazhka = START.mesechno;
  return (
    <>
      <section className="pt-card">
        <h2>💶 Цени и твоите %</h2>
        <p style={{ marginTop: 0 }}>
          Всички цени са без ДДС. Под {evro(MIN_CENA)} не продаваме. Нагоре вдигаш свободно и твоите проценти растат с цената.
        </p>
        <p>
          Стартовият пакет има <b>2 варианта</b>. Започват от една и съща сума, {evro(MIN_CENA)}, и се плащат на 2 части. В първия учим собственика и екипа. Във втория маркетинга го правим ние, а собственикът само снима и одобрява. При „Маркетинг с AI“ тази сума е инсталацията и после има такса {evro(TAKSA_MARKETING)} на месец.
        </p>

        {PAKETI.map((u, i) => (
          <Paket key={u.id} u={u} nomer={i + 1} />
        ))}

        <div className="pt-item">
          <b>🤔 Кой вариант да предложиш</b>
          {KOI_VARIANT.map((k) => (
            <div key={k.koga} className="pt-q">
              <div className="pt-muted">{k.koga}</div>
              <div>👉 {k.predlagash}</div>
            </div>
          ))}
          <div className="pt-q">
            <b>Ако те питат „Трябва ли да се уча всяка седмица?“</b>
            <div>Не е нужно. Ако нямате време, маркетинга го правим ние и системата върви сама. Вие само снимате и одобрявате. Обучението е кратко, колкото да можете да я управлявате.</div>
          </div>
          <div className="pt-q">
            <b>Ако те питат „Еднократно ли е?“</b>
            <div>Цената от {evro(MIN_CENA)} е еднократна и се плаща на 2 части. При „AI автоматизация на бизнеса“ тя е за изработката и обучението. При „Маркетинг с AI“ е за инсталацията, а за маркетинга има месечна такса.</div>
          </div>
          <div className="pt-q">
            <b>Ако те питат „После на месец има ли нещо?“</b>
            <div>Да. AI планът е 20–100 € и се плаща към платформата. Към нас при „AI автоматизация на бизнеса“ е поддръжката, {evro(podrazhka)} на месец. При „Маркетинг с AI“ е таксата за маркетинга, {evro(TAKSA_MARKETING)} на месец, а рекламният бюджет се плаща отделно на рекламната платформа.</div>
          </div>
          <div className="pt-q">
            <b>📲 Готово съобщение за клиента, за втория вариант</b>
            <div style={{ whiteSpace: "pre-line" }}>{SAOBSHTENIE_VARIANT_2}</div>
            <KopiraiViber text={SAOBSHTENIE_VARIANT_2} small />
          </div>
          <p className="pt-muted" style={{ margin: "8px 0 0" }}>
            Като каже кой вариант иска: „💳 Поискай проформа“ под фирмата и избираш същата услуга.
          </p>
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
          Твоите %: {pct(KOMISIONA)} от всяко плащане, от {PRAG_POVISHENA}-ата платена сделка {pct(KOMISIONA_POVISHENA)}. От месечното винаги {pct(KOMISIONA)}. Иска ли клиентът по-евтино, махаме нещо от обхвата и цената остава от{" "}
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
