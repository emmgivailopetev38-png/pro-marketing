/* Плейърът на страницата за един филм: лекият VideoYT върху остър плакат.

   VideoYT тегли плаката лениво и в 480×360. Тук видеото е героят и LCP
   елементът, затова отдолу стои същият кадър в 1280×720 през next/image, с
   предварително зареждане. Малкият плакат на VideoYT е скрит от video.css, а
   понеже е lazy + display:none, браузърът не го тегли. Натиснат ли е бутонът,
   рамката на YouTube покрива плаката. Без JavaScript остава връзка към YouTube. */
import Image from "next/image";
import { VideoYT } from "@/components/seo/vizualno/VideoYT";
import { dalzhina, plakatFilm, type Film } from "@/lib/seo/filmi";
import { AiEtiket } from "./AiEtiket";

const dataBg = (d: string) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString("bg-BG", { day: "numeric", month: "long", year: "numeric" });

export function Pleyar({ f }: { f: Film }) {
  return (
    <div className="fv-ekran">
      <div className="fv-kadar">
        <Image
          src={plakatFilm(f)}
          alt={`Кадър от видеото „${f.zaglavie}“`}
          width={1280}
          height={720}
          sizes="(min-width: 1240px) 720px, (min-width: 1024px) 60vw, 100vw"
          preload
          fetchPriority="high"
        />
        <VideoYT youtubeId={f.youtubeId} zaglavie={f.zaglavie} />
      </div>
      <p className="fv-lenta">
        <span>{dalzhina(f.sekundi)} мин.</span>
        <time dateTime={f.kacheno}>{dataBg(f.kacheno)}</time>
        <AiEtiket f={f} />
      </p>
    </div>
  );
}
