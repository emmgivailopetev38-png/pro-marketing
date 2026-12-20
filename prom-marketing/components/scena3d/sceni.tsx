/* =====================================================================
   Сцените — всяка показва смисъла на една услуга или един процес.
   Размерът на масата (pw × pd) е в пиксели на масата; мащабът е в CSS.
   ===================================================================== */
import { Fragment, type ReactNode } from "react";
import { B, F, K } from "./prim";

export type Vid3D =
  | "chat"
  | "glas"
  | "crm"
  | "softuer"
  | "poshta"
  | "integracii"
  | "filtar"
  | "sadarjanie"
  | "marketing"
  | "sait"
  | "protses"
  | "ekspert"
  | "vapros"
  | "obratno"
  | "niva";

type Scena = { pw: number; pd: number; telo: ReactNode; nad?: ReactNode };

/* чат: балончетата се подреждат в разговор; зелените са отговорите на агента */
const chat: Scena = {
  pw: 170,
  pd: 190,
  telo: (
    <>
      <K x={35} y={8} w={100} d={174} h={8} t="d" />
      <F x={41} y={16} z={8.5} w={88} d={158} c="s3-ekran" />
      <K x={45} y={26} z={9} w={54} d={22} h={6} t="n" i={0} c="s3-balon" />
      <K x={71} y={56} z={9} w={54} d={22} h={6} t="a" i={1} c="s3-balon" />
      <K x={45} y={86} z={9} w={44} d={22} h={6} t="n" i={2} c="s3-balon" />
      <K x={63} y={116} z={9} w={62} d={30} h={6} t="a" i={3} c="s3-balon" />
      <K x={45} y={154} z={9} w={30} d={12} h={3} t="m" c="s3-pishe" />
    </>
  ),
};

/* глас: телефонът звъни → AI вдига → вълни на гласа → записан час в календара */
const VALNI = [14, 26, 38, 30, 20, 34, 16];
const glas: Scena = {
  pw: 210,
  pd: 170,
  telo: (
    <>
      <F x={45} y={104} w={0} d={0} c="s3-zvan-krag" />
      <i className="s3-zvan">
        <K x={20} y={96} w={50} d={11} h={92} t="d" c="s3-telefon" />
      </i>
      {VALNI.map((h, i) => (
        <K key={i} x={84 + i * 11} y={98} w={7} d={7} h={h} t="a" i={i} c="s3-val" />
      ))}
      <K x={160} y={70} w={42} d={46} h={8} t="n" />
      <K x={160} y={70} z={8} w={42} d={12} h={3} t="a" />
      <F x={169} y={88} z={8.5} w={22} d={11} c="s3-otmetka s3-pop" />
    </>
  ),
  nad: <span className="s3-etiket s3-etiket-gore">✅ Записан час</span>,
};

/* CRM: картонът минава по колоните на пайплайна до „спечелен" */
const crm: Scena = {
  pw: 200,
  pd: 170,
  telo: (
    <>
      {[8, 72, 136].map((x, i) => (
        <Fragment key={x}>
          <F x={x} y={8} w={56} d={156} c="s3-kolona" />
          <K x={x} y={8} w={56} d={12} h={6} t={i === 2 ? "a" : "m"} />
        </Fragment>
      ))}
      <K x={18} y={70} w={36} d={22} h={5} t="n" />
      <K x={18} y={102} w={36} d={22} h={5} t="n" />
      <K x={82} y={102} w={36} d={22} h={5} t="n" />
      <K x={146} y={70} w={36} d={22} h={5} t="n" />
      <K x={18} y={34} w={36} d={24} h={8} t="a" c="s3-crm-hod" />
    </>
  ),
};

/* софтуер: модулите падат и се сглобяват в една система */
const softuer: Scena = {
  pw: 170,
  pd: 170,
  telo: (
    <>
      <K x={18} y={18} w={134} d={134} h={6} t="n" />
      <K x={28} y={28} z={6} w={54} d={54} h={22} t="m" i={0} c="s3-modul" />
      <K x={88} y={28} z={6} w={54} d={54} h={22} t="n" i={1} c="s3-modul" />
      <K x={28} y={88} z={6} w={54} d={54} h={22} t="n" i={2} c="s3-modul" />
      <K x={88} y={88} z={6} w={54} d={54} h={22} t="m" i={3} c="s3-modul" />
      <K x={53} y={53} z={28} w={64} d={64} h={16} t="a" i={4} c="s3-modul" />
    </>
  ),
};

/* имейл и SMS: плик и съобщение тръгват сами по пътя до телефона */
const poshta: Scena = {
  pw: 200,
  pd: 170,
  telo: (
    <>
      <F x={18} y={134} w={146} d={4} c="s3-pateka" />
      <F x={160} y={46} w={4} d={92} c="s3-pateka" />
      <K x={140} y={8} w={44} d={34} h={14} t="d" />
      <B x={184} y={8} z={22} r={11} c="s3-izvestie" />
      <K x={8} y={121} w={40} d={28} h={5} t="n" c="s3-plik s3-po-pat" i={0} />
      <K x={18} y={128} w={20} d={14} h={4} t="a" c="s3-sms s3-po-pat" i={1} />
    </>
  ),
};

/* интеграции: системите около центъра, данните текат по лъчите */
const integracii: Scena = {
  pw: 190,
  pd: 190,
  telo: (
    <>
      <F x={93} y={42} z={9} w={4} d={34} c="s3-luch" />
      <F x={93} y={114} z={9} w={4} d={34} c="s3-luch" />
      <F x={42} y={93} z={9} w={34} d={4} c="s3-luch" />
      <F x={114} y={93} z={9} w={34} d={4} c="s3-luch" />
      <K x={75} y={75} w={40} d={40} h={26} t="a" c="s3-hab" />
      <K x={75} y={4} w={40} d={38} h={18} t="n" />
      <K x={148} y={75} w={38} d={40} h={18} t="m" />
      <K x={75} y={148} w={40} d={38} h={18} t="m" />
      <K x={4} y={75} w={38} d={40} h={18} t="n" />
      <K x={92} y={40} z={7} w={6} d={6} h={6} t="a" i={0} c="s3-impuls s3-imp-s" />
      <K x={142} y={92} z={7} w={6} d={6} h={6} t="a" i={1} c="s3-impuls s3-imp-i" />
      <K x={92} y={142} z={7} w={6} d={6} h={6} t="a" i={2} c="s3-impuls s3-imp-yu" />
      <K x={40} y={92} z={7} w={6} d={6} h={6} t="a" i={3} c="s3-impuls s3-imp-z" />
    </>
  ),
};

/* квалификация: запитванията минават през фунията; горещите отиват вляво */
const filtar: Scena = {
  pw: 200,
  pd: 190,
  telo: (
    <>
      <K x={78} y={138} w={48} d={44} h={7} t="a" />
      <K x={148} y={66} w={44} d={48} h={7} t="n" />
      <K x={93} y={83} w={14} d={14} h={34} t="m" />
      <F x={100} y={90} z={36} w={0} d={0} c="s3-prasten" st={{ "--r": 54 }} />
      <F x={100} y={90} z={56} w={0} d={0} c="s3-prasten" st={{ "--r": 84 }} />
      <F x={100} y={90} z={78} w={0} d={0} c="s3-prasten" st={{ "--r": 116 }} />
      <B x={102} y={160} z={14} r={13} c="s3-sfera s3-gor s3-sort-l" i={0} st={{ "--dx": "-2px", "--dy": "-70px" }} />
      <B x={170} y={90} z={14} r={13} c="s3-sfera s3-stud s3-sort-d" i={1} st={{ "--dx": "-70px", "--dy": "0px" }} />
      <B x={96} y={152} z={14} r={13} c="s3-sfera s3-gor s3-sort-l" i={2} st={{ "--dx": "4px", "--dy": "-62px" }} />
      <B x={176} y={96} z={14} r={13} c="s3-sfera s3-stud s3-sort-d" i={3} st={{ "--dx": "-76px", "--dy": "-6px" }} />
    </>
  ),
};

/* съдържание: пост, статия и видео — слоевете се разтварят един от друг */
const sadarjanie: Scena = {
  pw: 170,
  pd: 170,
  telo: (
    <>
      <K x={35} y={35} w={100} d={100} h={4} t="d" c="s3-sloy s3-sloy-video" i={0} />
      <K x={35} y={35} z={10} w={100} d={100} h={4} t="n" c="s3-sloy s3-sloy-statiya" i={1} />
      <K x={35} y={35} z={20} w={100} d={100} h={4} t="n" c="s3-sloy s3-sloy-post" i={2} />
    </>
  ),
};

/* маркетинг: стрелката улучва целта, клиентите растат */
const STALBOVE = [22, 34, 48, 64, 86];
const marketing: Scena = {
  pw: 200,
  pd: 170,
  telo: (
    <>
      <F x={48} y={48} w={0} d={0} c="s3-cel" st={{ "--r": 76 }} />
      <F x={48} y={48} z={0.5} w={0} d={0} c="s3-cel s3-cel-2" st={{ "--r": 48 }} />
      <F x={48} y={48} z={1} w={0} d={0} c="s3-cel s3-cel-3" st={{ "--r": 20 }} />
      <K x={45} y={45} w={6} d={6} h={30} t="d" c="s3-strela" />
      {STALBOVE.map((h, i) => (
        <K key={i} x={36 + i * 30} y={118} w={20} d={20} h={h} t={i === 4 ? "a" : "m"} i={i} c="s3-stalb" />
      ))}
    </>
  ),
};

/* сайт: формата се отделя от страницата, запитването отива в CRM-а */
const sait: Scena = {
  pw: 210,
  pd: 170,
  telo: (
    <>
      <K x={12} y={14} w={122} d={142} h={6} t="n" c="s3-brauzar" />
      <K x={30} y={70} z={6} w={86} d={56} h={4} t="m" c="s3-forma" />
      <K x={162} y={106} w={38} d={38} h={22} t="a" c="s3-priema" />
      <K x={70} y={95} z={14} w={8} d={8} h={8} t="a" c="s3-zapitvane" />
    </>
  ),
};

/* процесът: запитване → AI агент → CRM → записана среща */
const protses: Scena = {
  pw: 340,
  pd: 110,
  telo: (
    <>
      <F x={24} y={53} w={300} d={4} c="s3-pateka" />
      <K x={8} y={30} w={34} d={52} h={14} t="d" />
      <F x={124} y={55} z={1} w={0} d={0} c="s3-prasten s3-prasten-yadro" st={{ "--r": 64 }} />
      <B x={124} y={55} z={30} r={32} c="s3-yadro" />
      <K x={186} y={28} w={56} d={54} h={8} t="n" />
      <K x={192} y={34} z={8} w={12} d={40} h={6} t="m" />
      <K x={208} y={34} z={8} w={12} d={40} h={12} t="m" />
      <K x={224} y={34} z={8} w={12} d={40} h={18} t="a" />
      <K x={282} y={34} w={46} d={42} h={8} t="n" />
      <K x={282} y={34} z={8} w={46} d={11} h={3} t="a" />
      <F x={294} y={50} z={8.5} w={22} d={11} c="s3-otmetka s3-pop" />
      <K x={18} y={49} z={14} w={12} d={12} h={8} t="a" c="s3-paket" />
    </>
  ),
};

/* експертът: пътят от маркетинга до AI агентите, слой по слой */
const ekspert: Scena = {
  pw: 150,
  pd: 150,
  telo: (
    <>
      {[0, 1, 2, 3, 4].map((i) => {
        const w = 110 - i * 12;
        const o = (150 - w) / 2;
        return <K key={i} x={o} y={o} z={i * 15} w={w} d={w} h={12} t={i === 4 ? "a" : i % 2 ? "n" : "m"} i={i} c="s3-etaj" />;
      })}
      <B x={75} y={75} z={98} r={24} c="s3-yadro s3-yadro-malko" />
    </>
  ),
};

/* въпросите: картата с въпроса се вдига и отдолу излиза отговорът */
const vapros: Scena = {
  pw: 170,
  pd: 170,
  telo: (
    <>
      <K x={35} y={24} w={100} d={64} h={3} t="n" />
      <K x={35} y={24} z={6} w={100} d={64} h={3} t="m" />
      <K x={35} y={24} z={12} w={100} d={64} h={3} t="a" c="s3-otgovor s3-redove" />
      <K x={35} y={24} z={18} w={100} d={64} h={3} t="n" c="s3-vapros s3-redove" />
    </>
  ),
};

/* формата: оставяш контакт → данните летят → телефонът ти звъни обратно */
const obratno: Scena = {
  pw: 220,
  pd: 150,
  telo: (
    <>
      <K x={12} y={36} w={72} d={82} h={6} t="n" c="s3-redove" />
      <F x={100} y={76} w={50} d={3} c="s3-pateka" />
      <K x={42} y={72} z={8} w={10} d={10} h={8} t="a" c="s3-kontakt" />
      <F x={173} y={80} z={1} w={0} d={0} c="s3-zvan-krag" />
      <i className="s3-zvan s3-zvan-kas">
        <K x={150} y={72} w={46} d={11} h={86} t="d" c="s3-telefon" />
      </i>
    </>
  ),
};

/* нивата: учиш се, работиш с ментор, ние строим — сферата се качва */
const niva: Scena = {
  pw: 200,
  pd: 150,
  telo: (
    <>
      <K x={14} y={40} w={54} d={70} h={12} t="m" />
      <K x={73} y={40} w={54} d={70} h={30} t="n" />
      <K x={132} y={40} w={54} d={70} h={50} t="a" />
      <B x={159} y={75} z={50} r={16} c="s3-yadro s3-skok" />
    </>
  ),
};

export const SCENI: Record<Vid3D, Scena> = {
  chat,
  glas,
  crm,
  softuer,
  poshta,
  integracii,
  filtar,
  sadarjanie,
  marketing,
  sait,
  protses,
  ekspert,
  vapros,
  obratno,
  niva,
};
