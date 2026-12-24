/* „Виж ме в работа“ (24.12.2026): три филма от канала и три истински кадъра.
   Заглавията са тези в YouTube (oembed, 24.12.2026), датите и времетраенето са
   от страницата на всяко видео. Плейърът е лекият на вълна 1: без JavaScript
   остава връзка към YouTube. */
import Image from "next/image";
import Link from "next/link";
import { VrazkaKamFilm } from "@/components/seo/video/VrazkaKamFilm";
import { denSChas } from "@/components/seo/vizualno/shema";
import { VideoYT } from "@/components/seo/vizualno/VideoYT";
import { GALERIA } from "@/lib/site/uspehi";
import { filmPoYoutube, patFilm } from "@/lib/seo/filmi";
import { SITE_URL, abs } from "@/lib/seo/site";
import "@/app/v2/rakovodstva.css";

type Film = {
  id: string;
  zaglavie: string;
  opisanie: string;
  /** Гласът или картината са направени с AI: видим надпис (EU AI Act чл. 50). */
  ai?: string;
  minuti: string;
  kacheno: string;
  traene: string;
};

export const FILMI: Film[] = [
  {
    id: "BOIx5lhjx-M",
    zaglavie: "Гласов AI агент: от обаждането до CRM — без сценарий",
    opisanie: "Записи от истински срещи с фирми за това как гласовият AI агент звъни, отсява клиентите и вкарва всичко в CRM.",
    minuti: "5:49",
    kacheno: "2026-11-05",
    traene: "PT5M49S",
  },
  {
    id: "hLuPHM0EE7A",
    zaglavie: "Направих фирма с AI служители. Ето какво стана.",
    opisanie: "Шестте AI служителя във фирмата ми с истинските ми екрани: какво вършат и какво не им давам да решават сами.",
    ai: "🤖 AI глас (клонинг на моя). Роботът и музиката са направени с AI.",
    minuti: "11:02",
    kacheno: "2026-10-08",
    traene: "PT11M2S",
  },
  {
    id: "vTc2evU4M2A",
    zaglavie: "5 AI служители, които работят вместо мен — без сценарий",
    opisanie: "Пак от истински срещи: кое поемат AI служителите вместо мен, от обажданията до рекламите.",
    minuti: "6:43",
    kacheno: "2026-11-07",
    traene: "PT6M43S",
  },
];

const KADRI = ["/uspehi/kola-pulen-otchet.jpg", "/uspehi/burgas-nosht.jpg", "/uspehi/hotel-kostyum.jpg"].flatMap(
  (src) => GALERIA.filter((s) => s.src === src),
);

/** Страницата на филма в /video, ако има такава. */
const stranicaNa = (id: string) => {
  const film = filmPoYoutube(id);
  return film && patFilm(film);
};

export function filmiShema(path: string) {
  return FILMI.map((f) => ({
    "@type": "VideoObject",
    "@id": `${abs(path)}#video-${f.id}`,
    name: f.zaglavie,
    description: f.ai ? `${f.opisanie} ${f.ai}` : f.opisanie,
    thumbnailUrl: `https://i.ytimg.com/vi/${f.id}/hqdefault.jpg`,
    uploadDate: filmPoYoutube(f.id)?.kachenoV ?? denSChas(f.kacheno),
    duration: f.traene,
    embedUrl: `https://www.youtube.com/embed/${f.id}`,
    url: abs(stranicaNa(f.id) ?? path),
    inLanguage: "bg-BG",
    isPartOf: { "@id": `${abs(path)}#webpage` },
    publisher: { "@id": `${SITE_URL}/#organization` },
  }));
}

export function VizhMe() {
  return (
    <section className="v2-section" id="vizh-me">
      <div className="v2-wrap">
        <h2 className="v2-title-plain">Виж ме в работа</h2>
        <p className="pmA-tekst">Три филма от канала ми в YouTube. Пускаш ги тук, без да напускаш страницата.</p>
        <ul className="dr-filmi">
          {FILMI.map((f) => (
            <li key={f.id}>
              <figure className="rk-video">
                <VideoYT youtubeId={f.id} zaglavie={f.zaglavie} />
                <figcaption>
                  <b>{f.zaglavie}</b>
                  <span>
                    {f.opisanie} ({f.minuti})
                  </span>
                  {f.ai ? <span className="dr-ai">{f.ai}</span> : null}
                  <VrazkaKamFilm youtubeId={f.id} />
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
        <ul className="dr-kadri">
          {KADRI.map((s) => (
            <li key={s.src}>
              <figure>
                <div className="dr-kadar">
                  <Image src={s.src} alt={s.alt} width={s.width} height={s.height} sizes="(max-width: 699px) 64vw, 380px" />
                  <span>📍 РЕАЛЕН КАДЪР</span>
                </div>
                <figcaption>{s.etiket}</figcaption>
              </figure>
            </li>
          ))}
        </ul>
        <Link href="/uspehi" className="pm-link mt-6">
          Още кадри и видеа в „Успехи“
        </Link>
      </div>
    </section>
  );
}
