/* =====================================================================
   Сцените, част Б: съдържание, маркетинг, сайт, процесът, експертът,
   въпросите, обратното обаждане, нивата.
   ===================================================================== */
import { Fragment } from "react";
import { B, F, K, S, Ten } from "./prim";
import { Av, Balon, Chip, Kalendar, Kontakt, Red, Tel } from "./ui";
import type { Scena } from "./sceni-tip";

/* съдържание: от AI излизат пост, статия и видео
   (22.12.2026: картите са по-високо над масата, иначе тя реже етикетите им наполовина) */
export const sadarjanie: Scena = {
  pw: 210,
  pd: 170,
  telo: (
    <>
      <Ten x={105} y={105} w={200} d={120} />
      <K x={135} y={135} w={30} d={30} h={14} t="d" c="s3-iztochnik" />
      <S x={150} y={150} z={16} w={36} h={26}>
        <Chip c="s3-chip-ai">AI</Chip>
      </S>
      <S x={30} y={150} z={22} w={74} h={96} c="s3-format s3-f-0" i={0}>
        <span className="s3-post">
          <i className="s3-post-snimka" />
          <span className="s3-post-red">
            <i className="s3-sarce" />
            <Red d={60} />
          </span>
          <Red d={85} />
        </span>
        <Chip c="s3-chip-mal s3-chip-dolu">Пост</Chip>
      </S>
      <S x={105} y={105} z={26} w={74} h={96} c="s3-format s3-f-1" i={1}>
        <span className="s3-statiya">
          <i className="s3-statiya-zaglavie" />
          <Red d={95} />
          <Red d={88} />
          <Red d={92} />
          <Red d={70} />
          <Red d={84} />
        </span>
        <Chip c="s3-chip-mal s3-chip-dolu">Статия</Chip>
      </S>
      <S x={180} y={60} z={22} w={74} h={96} c="s3-format s3-f-2" i={2}>
        <span className="s3-video">
          <i className="s3-video-play" />
          <i className="s3-video-lenta" />
        </span>
        <Chip c="s3-chip-mal s3-chip-dolu">Видео</Chip>
      </S>
    </>
  ),
};

/* маркетинг: реклама → фуния → клиентите растат */
const STALBOVE = [16, 28, 42, 58, 78];
export const marketing: Scena = {
  pw: 230,
  pd: 170,
  telo: (
    <>
      <Ten x={46} y={96} w={74} d={30} />
      <S x={46} y={96} z={20} w={74} h={84} c="s3-reklama-s">
        <span className="s3-reklama">
          <i className="s3-post-snimka" />
          <Red d={85} />
          <i className="s3-cta" />
        </span>
        <Chip c="s3-chip-mal s3-chip-dolu">Реклама</Chip>
      </S>
      <F x={70} y={94} w={66} d={4} c="s3-pateka" />
      {[0, 1, 2].map((i) => (
        <B key={i} x={74} y={96} z={6} r={9} i={i} c="s3-tochka" />
      ))}
      <K x={110} y={84} w={20} d={20} h={20} t="m" />
      <F x={120} y={94} z={22} w={0} d={0} c="s3-prasten" st={{ "--r": 40 }} />
      <F x={120} y={94} z={38} w={0} d={0} c="s3-prasten" st={{ "--r": 62 }} />
      {STALBOVE.map((h, i) => (
        <K key={i} x={146 + i * 16} y={118} w={12} d={12} h={h} t={i === 4 ? "a" : "m"} i={i} c="s3-stalb" />
      ))}
      <S x={216} y={124} z={84} w={86} h={30} c="s3-p78">
        <Chip>Клиенти</Chip>
      </S>
    </>
  ),
};

/* сайт: формата се попълва → запитването лети в CRM-а ✅ */
export const sait: Scena = {
  pw: 230,
  pd: 170,
  telo: (
    <>
      <Ten x={78} y={132} w={150} d={46} />
      <S x={78} y={132} z={2} w={146} h={128} c="s3-prozorec">
        <span className="s3-pr-lenta">
          <i />
          <i />
          <i />
          <b className="s3-pr-adres" />
        </span>
        <span className="s3-sait-telo">
          <i className="s3-sait-geroy" />
          <span className="s3-sait-forma">
            <i className="s3-pole" />
            <i className="s3-pole" />
            <i className="s3-buton" />
          </span>
        </span>
      </S>
      <Ten x={196} y={128} w={60} d={30} />
      <K x={174} y={108} w={44} d={40} h={24} t="d" c="s3-hab" />
      <S x={196} y={128} z={26} w={56} h={28}>
        <Chip c="s3-chip-ai">CRM</Chip>
      </S>
      <S x={78} y={118} z={40} w={60} h={28} c="s3-lid-let">
        <Kontakt />
      </S>
      <S x={196} y={128} z={60} w={50} h={30} c="s3-p78">
        <Chip>✅</Chip>
      </S>
    </>
  ),
};

/* процесът: запитване → AI агент → CRM → записана среща */
const STANCII = [
  { x: 34, ime: "Запитване" },
  { x: 132, ime: "AI агент" },
  { x: 230, ime: "CRM" },
  { x: 326, ime: "Среща" },
];
export const protses: Scena = {
  pw: 360,
  pd: 120,
  telo: (
    <>
      <F x={30} y={70} w={300} d={4} c="s3-pateka" />
      {STANCII.map((s, i) => (
        <Fragment key={s.ime}>
          <Ten x={s.x} y={72} w={64} d={26} />
          <S x={s.x} y={112} z={0} w={84} h={28} c={`s3-st s3-st-${i}`}>
            <Chip>{s.ime}</Chip>
          </S>
        </Fragment>
      ))}
      <S x={34} y={72} z={0} w={50} h={88}>
        <Tel c="s3-tel-mal">
          <Balon redove={[90, 60]} />
        </Tel>
      </S>
      <B x={132} y={72} z={14} r={40} c="s3-yadro" />
      <S x={230} y={72} z={0} w={70} h={58} c="s3-mini-tablo">
        <i />
        <i />
        <i className="s3-mini-tablo-ok" />
      </S>
      <S x={326} y={72} z={0} w={64} h={66}>
        <Kalendar c="s3-kal-gotov s3-kal-protses" />
      </S>
      <S x={34} y={76} z={22} w={30} h={22} c="s3-paket">
        <span className="s3-b s3-b-out s3-sms">
          <Red d={80} />
        </span>
      </S>
    </>
  ),
};

/* експертът: пътят от маркетинга до AI агентите, слой по слой */
const ETAJI = ["Маркетинг", "Реклами", "Имейли", "CRM", "AI агенти"];
export const ekspert: Scena = {
  pw: 210,
  pd: 160,
  telo: (
    <>
      <Ten x={70} y={84} w={130} d={60} />
      {ETAJI.map((ime, i) => {
        const w = 104 - i * 12;
        const o = 70 - w / 2;
        return (
          <Fragment key={ime}>
            <K x={o} y={84 - w / 2} z={i * 16} w={w} d={w} h={12} t={i === 4 ? "a" : i % 2 ? "n" : "m"} i={i} c="s3-etaj" />
            <S x={168} y={112} z={i * 31} w={96} h={24} c="s3-etaj-ime" i={i}>
              <Chip c={i === 4 ? "s3-chip-ai" : "s3-chip-mal"}>{ime}</Chip>
            </S>
          </Fragment>
        );
      })}
      <B x={70} y={84} z={86} r={22} c="s3-yadro s3-yadro-malko" />
    </>
  ),
};

/* въпросите: въпросът се вдига → отдолу излиза отговорът ✅ */
export const vapros: Scena = {
  pw: 190,
  pd: 160,
  telo: (
    <>
      <Ten x={90} y={104} w={150} d={50} />
      <K x={40} y={74} w={100} d={56} h={4} t="n" />
      <K x={40} y={74} z={5} w={100} d={56} h={4} t="m" />
      <S x={74} y={100} z={10} w={96} h={84} c="s3-vapros-karta">
        <span className="s3-karta-v">
          <b className="s3-v-znak">?</b>
          <Red d={90} />
          <Red d={60} />
        </span>
      </S>
      <S x={126} y={118} z={4} w={96} h={70} c="s3-otgovor-karta">
        <span className="s3-karta-o">
          <Red d={95} />
          <Red d={85} />
          <Red d={70} />
          <b className="s3-cek-krag">✓</b>
        </span>
      </S>
    </>
  ),
};

/* формата: оставяш контакт → картата лети → телефонът ти звъни */
export const obratno: Scena = {
  pw: 230,
  pd: 150,
  telo: (
    <>
      <Ten x={52} y={110} w={96} d={36} />
      <S x={52} y={110} z={0} w={92} h={108}>
        <span className="s3-forma-k">
          <b className="s3-pole-ime">Име</b>
          <i className="s3-pole" />
          <b className="s3-pole-ime">Телефон</b>
          <i className="s3-pole" />
          <i className="s3-buton" />
        </span>
      </S>
      <F x={96} y={100} w={92} d={4} c="s3-pateka" />
      <S x={60} y={100} z={30} w={60} h={28} c="s3-kontakt-let">
        <Kontakt />
      </S>
      <F x={190} y={104} w={0} d={0} c="s3-valna-krag s3-valna-kasno" />
      <Ten x={190} y={104} w={60} d={26} />
      <S x={190} y={104} z={0} w={60} h={106} c="s3-zvani s3-zvani-kasno">
        <Tel c="s3-tel-mal">
          <Av c="s3-av-golyam" />
          <i className="s3-vdigni" />
        </Tel>
      </S>
      <S x={190} y={104} z={112} w={84} h={30} c="s3-p62">
        <Chip>📞 Звъним</Chip>
      </S>
    </>
  ),
};

/* нивата: учиш се → с ментор → ние строим */
const STAPALA = [
  { x: 14, h: 12, ime: "Учиш се", t: "m" as const },
  { x: 80, h: 32, ime: "С ментор", t: "n" as const },
  { x: 146, h: 54, ime: "Ние строим", t: "a" as const },
];
export const niva: Scena = {
  pw: 210,
  pd: 150,
  telo: (
    <>
      <Ten x={105} y={78} w={200} d={80} />
      {STAPALA.map((s, i) => (
        <Fragment key={s.ime}>
          <K x={s.x} y={44} w={56} d={66} h={s.h} t={s.t} />
          <S x={s.x + 28} y={112} z={0} w={104} h={28} c={`s3-p${["05", "38", "70"][i]}`} st={{ "--kam": 72 }}>
            <Chip c={i === 2 ? "s3-chip-ai" : "s3-chip-mal"}>{s.ime}</Chip>
          </S>
        </Fragment>
      ))}
      <B x={174} y={77} z={54} r={18} c="s3-yadro s3-skok" />
    </>
  ),
};
