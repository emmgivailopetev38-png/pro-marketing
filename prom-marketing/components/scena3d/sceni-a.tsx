/* =====================================================================
   Сцените на услугите, част А: чат, глас, CRM, софтуер, имейл/SMS,
   интеграции, квалификация. Всяка разказва за ~5 s: нещо идва → AI го
   поема → резултат ✅, после пауза в крайния кадър.
   Класовете s3-pNN = „появи се на NN % от цикъла и стой" (scena3d-ui.css).
   ===================================================================== */
import { Fragment } from "react";
import { F, K, S, Ten } from "./prim";
import { Av, Balon, Chip, Kalendar, Kontakt, Pishe, Red, Tel } from "./ui";
import type { Scena } from "./sceni-tip";

/* чат: съобщение от канал → агентът пише → отговор ✓✓ */
export const chat: Scena = {
  pw: 200,
  pd: 170,
  telo: (
    <>
      <Ten x={100} y={118} w={130} d={46} />
      <S x={100} y={118} z={0} w={100} h={156}>
        <Tel>
          <span className="s3-tel-glava">
            <Av />
            <Red d={50} />
          </span>
          <Balon redove={[90, 55]} c="s3-p05" />
          <Balon out redove={[95, 70]} c="s3-p20" />
          <Balon redove={[70]} c="s3-p38" />
          <span className="s3-b-slot">
            <Pishe c="s3-tmp" />
            <Balon out redove={[100, 80]} c="s3-p62">
              <b className="s3-cek">✓✓</b>
            </Balon>
          </span>
        </Tel>
      </S>
      <S x={30} y={70} z={46} w={26} h={26} c="s3-kanal s3-k-msg s3-plava" i={0} />
      <S x={176} y={44} z={70} w={26} h={26} c="s3-kanal s3-k-vib s3-plava" i={1} />
      <S x={22} y={150} z={18} w={26} h={26} c="s3-kanal s3-k-ig s3-plava" i={2} />
      <S x={186} y={140} z={34} w={26} h={26} c="s3-kanal s3-k-web s3-plava" i={3} />
    </>
  ),
};

/* глас: входящо 📞 → AI вдига и говори → ✅ записан час в календара */
const VALNI = [10, 22, 34, 26, 16, 30, 12];
export const glas: Scena = {
  pw: 220,
  pd: 170,
  telo: (
    <>
      <F x={62} y={128} w={0} d={0} c="s3-valna-krag" />
      <Ten x={62} y={128} w={100} d={40} />
      <S x={62} y={128} z={2} w={90} h={148} c="s3-zvani">
        <Tel>
          <span className="s3-zv-a">
            <Av c="s3-av-golyam" />
            <Chip c="s3-chip-mal">📞 Входящо</Chip>
            <i className="s3-vdigni" />
          </span>
          <span className="s3-zv-b">
            <Chip c="s3-chip-ai">AI</Chip>
            <span className="s3-forma-vali">
              {Array.from({ length: 9 }, (_, i) => (
                <i key={i} style={{ ["--i" as string]: i }} />
              ))}
            </span>
            <Red d={80} />
            <Red d={55} />
          </span>
        </Tel>
      </S>
      {VALNI.map((h, i) => (
        <K key={i} x={104 + i * 9} y={104} w={5} d={5} h={h} t="a" i={i} c="s3-val" />
      ))}
      <Ten x={182} y={110} w={80} d={30} />
      <S x={182} y={110} z={0} w={80} h={84} c="s3-p55">
        <Kalendar c="s3-kal-gotov" />
      </S>
      <S x={182} y={110} z={92} w={120} h={30} c="s3-p62">
        <Chip>✅ Записан час</Chip>
      </S>
    </>
  ),
};

/* CRM: картонът с клиента минава Ново → Оферта → Клиент */
const KOLONI = [
  { x: 8, ime: "Ново" },
  { x: 78, ime: "Оферта" },
  { x: 148, ime: "Клиент" },
];
export const crm: Scena = {
  pw: 212,
  pd: 170,
  telo: (
    <>
      <K x={0} y={0} w={212} d={170} h={6} t="n" c="s3-tablo" />
      {KOLONI.map((k, i) => (
        <Fragment key={k.ime}>
          <F x={k.x} y={30} z={6.5} w={60} d={132} c="s3-kolona" />
          <S x={k.x + 30} y={166} z={6} w={78} h={26}>
            <Chip c={i === 2 ? "s3-chip-kraj" : undefined}>{k.ime}</Chip>
          </S>
        </Fragment>
      ))}
      <K x={14} y={104} z={6} w={48} d={30} h={5} t="n" c="s3-redove" />
      <K x={84} y={104} z={6} w={48} d={30} h={5} t="n" c="s3-redove" />
      <K x={154} y={104} z={6} w={48} d={30} h={5} t="m" c="s3-redove" />
      <i className="s3-grupa s3-crm-hod">
        <K x={14} y={44} z={6} w={48} d={34} h={8} t="a" />
        <S x={38} y={62} z={15} w={28} h={28}>
          <Av c="s3-av-golyam s3-av-bial" />
        </S>
      </i>
    </>
  ),
};

/* софтуер: прозорецът на приложението се сглобява от модули → ✅ готово */
export const softuer: Scena = {
  pw: 200,
  pd: 170,
  telo: (
    <>
      <Ten x={100} y={128} w={170} d={50} />
      <K x={26} y={112} w={148} d={30} h={8} t="n" />
      <S x={100} y={128} z={8} w={186} h={130} c="s3-prozorec">
        <span className="s3-pr-lenta">
          <i />
          <i />
          <i />
        </span>
        <span className="s3-pr-telo">
          <span className="s3-pr-strana">
            <Red d={80} />
            <Red d={60} />
            <Red d={70} />
            <Red d={50} />
          </span>
          <span className="s3-pr-mreja">
            <span className="s3-mod s3-mod-grafika s3-m1">
              {[40, 62, 50, 78, 92].map((h, i) => (
                <i key={i} style={{ ["--hh" as string]: `${h}%` }} />
              ))}
            </span>
            <span className="s3-mod s3-mod-krag s3-m2" />
            <span className="s3-mod s3-mod-chislo s3-m3">
              <Red d={45} />
              <i className="s3-golyam-red" />
            </span>
            <span className="s3-mod s3-mod-spisak s3-m4">
              <Red d={90} />
              <Red d={70} />
              <Red d={80} />
            </span>
          </span>
        </span>
      </S>
      <S x={100} y={128} z={158} w={96} h={30} c="s3-p70">
        <Chip>✅ Готово</Chip>
      </S>
    </>
  ),
};

/* имейл и SMS: тръгват сами по пътя → известие на телефона */
export const poshta: Scena = {
  pw: 220,
  pd: 170,
  telo: (
    <>
      <F x={22} y={136} w={160} d={4} c="s3-pateka" />
      <F x={178} y={96} w={4} d={44} c="s3-pateka" />
      <K x={8} y={124} w={26} d={26} h={10} t="a" c="s3-start" />
      <Ten x={186} y={92} w={70} d={26} />
      <S x={186} y={92} z={0} w={64} h={106}>
        <Tel c="s3-tel-mal">
          <span className="s3-izv s3-p78">
            <i className="s3-izv-plik" />
            <Red d={70} />
          </span>
          <Red d={80} />
          <Red d={60} />
          <Red d={75} />
        </Tel>
        <i className="s3-znachka s3-p78" />
      </S>
      <S x={28} y={138} z={6} w={50} h={36} c="s3-po-pat s3-plik-s" i={0}>
        <span className="s3-plik" />
      </S>
      <S x={28} y={138} z={6} w={40} h={28} c="s3-po-pat s3-sms-s" i={1}>
        <span className="s3-b s3-b-out s3-sms">
          <Red d={90} />
          <Red d={60} />
        </span>
      </S>
    </>
  ),
};

/* интеграции: CRM, сайт, поща и склад вързани към AI в центъра */
const SAT = [
  { x: 76, y: 2, ime: "CRM", kl: "s3-imp-s" },
  { x: 150, y: 76, ime: "Сайт", kl: "s3-imp-i" },
  { x: 76, y: 150, ime: "Поща", kl: "s3-imp-yu" },
  { x: 2, y: 76, ime: "Склад", kl: "s3-imp-z" },
];
export const integracii: Scena = {
  pw: 196,
  pd: 196,
  telo: (
    <>
      <F x={96} y={42} z={8} w={4} d={36} c="s3-luch" />
      <F x={96} y={118} z={8} w={4} d={36} c="s3-luch" />
      <F x={42} y={96} z={8} w={36} d={4} c="s3-luch" />
      <F x={118} y={96} z={8} w={36} d={4} c="s3-luch" />
      <K x={76} y={76} w={44} d={44} h={30} t="d" c="s3-hab" />
      <S x={98} y={98} z={32} w={44} h={30}>
        <Chip c="s3-chip-ai">AI</Chip>
      </S>
      {SAT.map((s, i) => (
        <Fragment key={s.ime}>
          <K x={s.x} y={s.y} w={42} d={42} h={18} t={i % 2 ? "m" : "n"} />
          <S x={s.x + 21} y={s.y + 21} z={20} w={70} h={28}>
            <Chip>{s.ime}</Chip>
          </S>
          <K x={s.x + 18} y={s.y + 18} z={8} w={7} d={7} h={7} t="a" i={i} c={`s3-impuls ${s.kl}`} />
        </Fragment>
      ))}
    </>
  ),
};

/* квалификация: запитванията влизат във фунията и излизат подредени, 🔥 най-отгоре */
export const filtar: Scena = {
  pw: 210,
  pd: 190,
  telo: (
    <>
      <K x={58} y={48} w={24} d={24} h={30} t="m" />
      <F x={70} y={60} z={34} w={0} d={0} c="s3-prasten" st={{ "--r": 56 }} />
      <F x={70} y={60} z={56} w={0} d={0} c="s3-prasten" st={{ "--r": 88 }} />
      <F x={70} y={60} z={80} w={0} d={0} c="s3-prasten" st={{ "--r": 122 }} />
      <Ten x={172} y={150} w={70} d={30} />
      <K x={142} y={136} w={60} d={30} h={4} t="n" />
      <S x={172} y={150} z={4} w={58} h={26} c="s3-lid s3-lid-0" i={0}>
        <Kontakt av="s3-av-siv" />
      </S>
      <S x={172} y={150} z={30} w={58} h={26} c="s3-lid s3-lid-1" i={1}>
        <Kontakt av="s3-av-svetal" />
      </S>
      <S x={172} y={150} z={56} w={58} h={26} c="s3-lid s3-lid-2" i={2}>
        <Kontakt c="s3-kontakt-goresht" />
      </S>
      <S x={196} y={150} z={112} w={96} h={30} c="s3-p78">
        <Chip>🔥 Горещ</Chip>
      </S>
    </>
  ),
};
