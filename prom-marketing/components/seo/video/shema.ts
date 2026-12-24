/* Структурираните данни на /video: VideoObject на всеки филм и списъкът на
   хъба. Плейърът е на YouTube, затова embedUrl и contentUrl сочат там. */
import { traeneIso } from "@/components/seo/vizualno/shema";
import { FILMI, TEMI_VIDEO, patFilm, plakatFilm, type Film } from "@/lib/seo/filmi";
import { getGuide } from "@/lib/seo/guides";
import { webPageSchema } from "@/lib/seo/schema";
import { ORG, SITE_URL, abs } from "@/lib/seo/site";

type Vuzel = Record<string, unknown>;

const plakatShema = (f: Film): Vuzel => ({
  "@type": "ImageObject",
  url: plakatFilm(f),
  contentUrl: plakatFilm(f),
  width: 1280,
  height: 720,
});

export function filmShema(f: Film): Vuzel {
  const url = abs(patFilm(f));
  const guide = getGuide(f.rakovodstvo);
  return {
    "@type": "VideoObject",
    "@id": `${url}#video`,
    name: f.zaglavie,
    description: f.description,
    thumbnailUrl: [plakatFilm(f), `https://i.ytimg.com/vi/${f.youtubeId}/hqdefault.jpg`],
    uploadDate: f.kachenoV,
    duration: traeneIso(f.sekundi),
    embedUrl: `https://www.youtube.com/embed/${f.youtubeId}`,
    contentUrl: `https://www.youtube.com/watch?v=${f.youtubeId}`,
    url,
    inLanguage: "bg-BG",
    isFamilyFriendly: true,
    genre: TEMI_VIDEO.find((t) => t.kluch === f.tema)?.ime,
    author: {
      "@type": "Person",
      "@id": `${SITE_URL}/#ivailo-petev`,
      name: ORG.founder.name,
      url: `${SITE_URL}/ivailo-petev`,
    },
    publisher: { "@id": `${SITE_URL}/#organization` },
    mainEntityOfPage: { "@id": `${url}#webpage` },
    isPartOf: { "@id": `${url}#webpage` },
    ...(guide
      ? { subjectOf: { "@type": "WebPage", name: guide.title, url: abs(`/rakovodstva/${guide.slug}`) } }
      : {}),
  };
}

/** Страницата на един филм: WebPage, трохи и видеото като главно съдържание. */
export function stranitsaFilm(f: Film): Vuzel[] {
  const path = patFilm(f);
  const vuzli = webPageSchema({
    path,
    name: f.metaTitle,
    description: f.description,
    breadcrumbs: [
      { name: "Видео", path: "/video" },
      { name: f.zaglavie, path },
    ],
  }).map((v) =>
    v["@type"] === "WebPage"
      ? {
          ...v,
          primaryImageOfPage: plakatShema(f),
          mainEntity: { "@id": `${abs(path)}#video` },
        }
      : v,
  );
  return [...vuzli, filmShema(f)];
}

export function stranitsaHab(o: { path: string; name: string; description: string }): Vuzel[] {
  const spisak = `${abs(o.path)}#list`;
  return [
    ...webPageSchema({ ...o, breadcrumbs: [{ name: "Видео", path: o.path }] }).map((v) =>
      v["@type"] === "WebPage"
        ? { ...v, "@type": "CollectionPage", primaryImageOfPage: plakatShema(FILMI[0]), mainEntity: { "@id": spisak } }
        : v,
    ),
    {
      "@type": "ItemList",
      "@id": spisak,
      name: o.name,
      numberOfItems: FILMI.length,
      itemListElement: FILMI.map((f, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: abs(patFilm(f)),
        name: f.zaglavie,
        image: plakatFilm(f),
      })),
    },
  ];
}
