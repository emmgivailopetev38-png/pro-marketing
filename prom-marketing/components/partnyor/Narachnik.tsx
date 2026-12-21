"use client";
import { useState } from "react";
import {
  AVTOMATIZACII,
  BRANSHOVE,
  DEMOTA,
  DEMOTA_UVOD,
  KATALOG_UVOD,
  NAMIRANE,
  NARACHNIK_UVOD,
  NOMER_IME,
  PARVA_SEDMICA,
  PRAVILO_3,
  PROCES,
  RITAM,
  SISTEMI_UVOD,
  SISTEMI_VAPROSI,
  SKRIPTOVE,
  VAPROSI_NUZHDA,
  cenaZaKatalog,
  demoSaobshtenie,
  demoUrl,
} from "@/lib/partnyor/narachnik";
import { KopiraiViber } from "./ui";

/** Сгъваем блок: заглавие → съдържание. */
function Sgavaem({ title, children, open: start = false }: { title: string; children: React.ReactNode; open?: boolean }) {
  const [open, setOpen] = useState(start);
  return (
    <div className="pt-item">
      <button type="button" onClick={() => setOpen((x) => !x)} style={{ all: "unset", cursor: "pointer", display: "block", width: "100%", fontWeight: 700, fontSize: 17 }}>
        {title} {open ? "▴" : "▾"}
      </button>
      {open && <div style={{ marginTop: 10 }}>{children}</div>}
    </div>
  );
}

function Stapki({ list }: { list: Array<{ zaglavie: string; tekst: string }> }) {
  return (
    <>
      {list.map((s) => (
        <div key={s.zaglavie} style={{ marginTop: 10 }}>
          <b>{s.zaglavie}</b>
          <p style={{ margin: "2px 0 0" }}>{s.tekst}</p>
        </div>
      ))}
    </>
  );
}

/** „📘 Как започвам“ — първата седмица, откъде фирми, скриптове, какво става после. */
export function KakZapochvam() {
  return (
    <section className="pt-card">
      <h2>📘 Как започвам</h2>
      <p style={{ marginTop: 0 }}>{NARACHNIK_UVOD}</p>

      <Sgavaem title="🗓 Първата седмица" open>
        {PARVA_SEDMICA.map((d) => (
          <div key={d.den} style={{ marginTop: 10 }}>
            <b>
              {d.den} · {d.zaglavie}
            </b>
            <p style={{ margin: "2px 0 0" }}>{d.tekst}</p>
          </div>
        ))}
        <p className="pt-muted" style={{ marginBottom: 0 }}>{RITAM}</p>
      </Sgavaem>

      <Sgavaem title="🔎 Откъде да намериш фирми">
        <Stapki list={NAMIRANE} />
      </Sgavaem>

      <Sgavaem title="🗣 Какво да кажеш (скриптове)">
        {SKRIPTOVE.map((s) => (
          <div key={s.id} className="pt-item">
            <b>{s.zaglavie}</b>
            <p className="pt-muted" style={{ margin: "2px 0 8px" }}>{s.koga}</p>
            {s.redove.map((r, i) => (
              <p key={i} style={{ margin: "4px 0", color: r.startsWith("[") ? "#8a9bb3" : undefined, fontStyle: r.startsWith("[") ? "italic" : undefined }}>
                {r}
              </p>
            ))}
            {s.zaKopirane && <KopiraiViber text={s.redove.join("\n")} small />}
          </div>
        ))}
      </Sgavaem>

      <Sgavaem title="❓ Въпросите, които откриват нуждата">
        <p style={{ marginTop: 0 }}>{PRAVILO_3}</p>
        {VAPROSI_NUZHDA.map((a) => (
          <div key={a.pitai} className="pt-item">
            <b>„{a.pitai}“</b>
            <p className="pt-muted" style={{ margin: "4px 0 0" }}>Ако чуеш: {a.znak}</p>
            <p style={{ margin: "4px 0 0" }}>👉 Предлагаш: {a.predlagash}</p>
          </div>
        ))}
      </Sgavaem>

      <Sgavaem title="🤝 Има интерес. Какво сега?">
        <Stapki list={PROCES} />
      </Sgavaem>

      <Sgavaem title="📱 Номерът ми излиза с името на стария магазин">
        <Stapki list={NOMER_IME} />
      </Sgavaem>
    </section>
  );
}

/** „🧩 Какво продаваме“ — каталогът и бързият избор по бранш. */
export function KakvoProdavame({ slug }: { slug: string }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <>
      <section className="pt-card">
        <h2>🧩 Какво продаваме</h2>
        <p style={{ marginTop: 0 }}>{KATALOG_UVOD}</p>
        {AVTOMATIZACII.map((a) => (
          <div key={a.id} className="pt-item">
            <button type="button" onClick={() => setOpen(open === a.id ? null : a.id)} style={{ all: "unset", cursor: "pointer", display: "block", width: "100%" }}>
              <b style={{ fontSize: 17 }}>{a.ime}</b> {open === a.id ? "▴" : "▾"}
              <span className="pt-muted" style={{ display: "block", marginTop: 2 }}>
                {a.zaKogo}
              </span>
            </button>
            {open === a.id && (
              <div style={{ marginTop: 8 }}>
                <p style={{ margin: "4px 0" }}>{a.kakvo}</p>
                <p style={{ margin: "8px 0 0" }}>
                  <b>Собственикът казва:</b> {a.kazva}
                </p>
                <p style={{ margin: "4px 0 0" }}>
                  <b>Ти питаш:</b> „{a.vapros}“
                </p>
                <p style={{ margin: "4px 0 0" }}>
                  <b>Цена:</b> {cenaZaKatalog(a)}
                </p>
                {a.demo.length > 0 && (
                  <div className="pt-row" style={{ marginTop: 8, flexWrap: "wrap" }}>
                    {a.demo.map((d) => (
                      <a key={d} className="pt-b sm" href={demoUrl(d, slug)} target="_blank" rel="noopener">
                        🎬 Демо: {DEMOTA[d].ime}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </section>

      <section className="pt-card">
        <h2>🏷 По бранш: какво да предложиш</h2>
        <table className="pt-table">
          <tbody>
            {BRANSHOVE.map((b) => (
              <tr key={b.bransh}>
                <td>
                  <b>{b.bransh}</b>
                  <br />
                  <span className="pt-muted">{b.bolka}</span>
                  <br />
                  👉 {b.predlagash}
                  {b.demo && (
                    <>
                      {" · "}
                      <a href={demoUrl(b.demo, slug)} target="_blank" rel="noopener" className="pt-tel">
                        демо
                      </a>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="pt-card">
        <h2>🎬 Твоите демота</h2>
        <p className="pt-muted" style={{ marginTop: 0 }}>{DEMOTA_UVOD}</p>
        {(Object.keys(DEMOTA) as Array<keyof typeof DEMOTA>).map((d) => (
          <div key={d} className="pt-item" style={{ padding: 10 }}>
            <a href={demoUrl(d, slug)} target="_blank" rel="noopener" className="pt-tel" style={{ fontWeight: 700 }}>
              {DEMOTA[d].ime} ↗
            </a>
            <div style={{ marginTop: 6 }}>
              <KopiraiViber text={demoSaobshtenie(d, slug)} small />
            </div>
          </div>
        ))}
      </section>
    </>
  );
}

/** „💻 За системите“ — техническите въпроси. */
export function ZaSistemite() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <section className="pt-card">
      <h2>💻 Въпроси за системите</h2>
      <p style={{ marginTop: 0 }}>{SISTEMI_UVOD}</p>
      {SISTEMI_VAPROSI.map((q, i) => (
        <div key={q.v} className="pt-item">
          <button type="button" onClick={() => setOpen(open === i ? null : i)} style={{ all: "unset", cursor: "pointer", display: "block", width: "100%", fontWeight: 600 }}>
            „{q.v}“ {open === i ? "▴" : "▾"}
          </button>
          {open === i && (
            <>
              <p style={{ margin: "8px 0 0" }}>{q.o}</p>
              <KopiraiViber text={q.o} small />
            </>
          )}
        </div>
      ))}
    </section>
  );
}
