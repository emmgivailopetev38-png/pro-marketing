import { NESHTA, ezik as ezikDanni, type Ezik, type Faza, type Poprava } from "./danni";
import { Kadar } from "./Kadri";
import e from "./ekrani.module.css";

/* Едно нещо от седмицата, както ще го види човек в мрежата: пост или вертикално видео.
   Текстът, надписът в клипа и бутонът са на избрания език. */

export function Pokaz({
  i,
  faza,
  ezik,
  poprava,
  novo,
  malak,
}: {
  i: number;
  faza: Faza;
  ezik: Ezik;
  poprava?: Poprava;
  novo?: boolean;
  malak?: boolean;
}) {
  const n = NESHTA[i];
  const ez = ezikDanni(ezik);
  const t = ez.neshta[faza][i];
  const kratko = !!poprava?.kratko;
  const cta = ez.cta[faza];

  if (n.tip === "video") {
    return (
      <figure className={`${e.video} ${malak ? e.videoMalak : ""}`} lang={ez.id}>
        <div className={e.videoKadar}>
          <Kadar scena={n.scena} format="vertikal" basein={poprava?.basein} />
          <span className={`${e.videoLenta} ${novo ? e.videoLentaTeche : ""}`} aria-hidden="true">
            <i />
          </span>
          <span className={e.videoAi}>{ez.aiVideo}</span>
          <span className={e.videoPlay} aria-hidden="true">
            ▶
          </span>
          <span className={e.videoNadpis}>
            <b key={`${ezik}-${kratko}`} className={e.smyana}>
              {t.z}
            </b>
            {kratko ? null : <small>{t.r}</small>}
            <span className={e.videoCta}>{cta}</span>
          </span>
        </div>
        {malak ? null : <figcaption lang="bg">🤖 AI видео · примерно · 0:15</figcaption>}
      </figure>
    );
  }

  return (
    <figure className={`${e.post} ${malak ? e.postMalak : ""}`} lang={ez.id}>
      <div className={e.postGlava} lang="bg">
        <span className={e.logo} aria-hidden="true">
          лого
        </span>
        <span>
          <b>Твоята платформа</b>
          <small>{n.denDalag} · 10:00</small>
        </span>
      </div>
      <p key={`${ezik}-${kratko}`} className={`${e.postTekst} ${e.smyana}`}>
        <b>{t.z}</b>
        {kratko ? null : <span>{t.r}</span>}
      </p>
      <Kadar scena={n.scena} format="kvadrat" basein={poprava?.basein} />
      <span className={e.postCta}>
        <span aria-hidden="true">🌐</span>
        <span className={e.postCtaBtn}>{cta}</span>
      </span>
      {malak ? null : <figcaption lang="bg">🤖 AI текст · примерна снимка</figcaption>}
    </figure>
  );
}
