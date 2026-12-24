/* Под вграден филм: връзка към страницата му в /video, ако има такава. */
import Link from "next/link";
import { filmPoYoutube, patFilm } from "@/lib/seo/filmi";

export function VrazkaKamFilm({ youtubeId }: { youtubeId: string }) {
  const film = filmPoYoutube(youtubeId);
  if (!film) return null;
  return (
    <span>
      Текстът и източниците:{" "}
      <Link href={patFilm(film)} className="pmA-vrazka">
        {film.zaglavie}
      </Link>
    </span>
  );
}
