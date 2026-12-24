/* Структурираните данни на ръководствата: Article с корица, VideoObject за
   видеата вътре и страница с истинската си картинка. */
import type { Guide, GuideBlock } from "@/lib/seo/guides";
import { filmPoYoutube, patFilm } from "@/lib/seo/filmi";
import { koricaZa } from "@/lib/seo/korici";
import { ORG, SITE_URL, abs } from "@/lib/seo/site";
import { broiDumi } from "@/lib/seo/tekst";

type Vuzel = Record<string, unknown>;

/** Корицата като ImageObject с абсолютен адрес и истинските размери. */
export function koricaShema(slug: string): Vuzel {
  const k = koricaZa(slug);
  return { "@type": "ImageObject", url: abs(k.src), contentUrl: abs(k.src), width: k.width, height: k.height, caption: k.alt };
}

/** webPageSchema слага логото за основна картинка; тук се сменя с корицата. */
export function sKartinka(vuzli: Vuzel[], slug: string): Vuzel[] {
  return vuzli.map((v) => (v["@type"] === "WebPage" ? { ...v, primaryImageOfPage: koricaShema(slug) } : v));
}

export function articleSchema(g: Guide): Vuzel {
  const url = abs(`/rakovodstva/${g.slug}`);
  return {
    "@type": "Article",
    "@id": `${url}#article`,
    headline: g.metaTitle,
    description: g.description,
    image: koricaShema(g.slug),
    inLanguage: "bg-BG",
    datePublished: g.published,
    dateModified: g.updated,
    author: {
      "@type": "Person",
      "@id": `${SITE_URL}/#ivailo-petev`,
      name: ORG.founder.name,
      url: `${SITE_URL}/ivailo-petev`,
    },
    publisher: { "@id": `${SITE_URL}/#organization` },
    mainEntityOfPage: { "@id": `${url}#webpage` },
    articleSection: g.sections.map((s) => s.h2),
    keywords: g.keywords.join(", "),
    wordCount: broiDumi(g.sections),
  };
}

/** 754 → „PT12M34S“ (ISO 8601, както го иска VideoObject.duration). */
export function traeneIso(sekundi: number): string {
  const h = Math.floor(sekundi / 3600);
  const m = Math.floor((sekundi % 3600) / 60);
  const s = Math.round(sekundi % 60);
  return `PT${h ? `${h}H` : ""}${m ? `${m}M` : ""}${s || (!h && !m) ? `${s}S` : ""}`;
}

/** Само ден → DateTime със зона (Google го иска така): обяд българско време. Точният час е в kachenoV. */
export function denSChas(den: string): string {
  const chas = new Intl.DateTimeFormat("en", { timeZone: "Europe/Sofia", timeZoneName: "longOffset" })
    .formatToParts(new Date(`${den}T12:00:00Z`))
    .find((p) => p.type === "timeZoneName")!.value;
  return `${den}T12:00:00${chas.replace("GMT", "")}`;
}

type BlokVideo = Extract<GuideBlock, { type: "video" }>;

export function videaShema(g: Pick<Guide, "slug" | "sections">): Vuzel[] {
  const url = abs(`/rakovodstva/${g.slug}`);
  return g.sections
    .flatMap((s) => s.blocks)
    .filter((b): b is BlokVideo => b.type === "video")
    .map((b) => {
      // Филм със своя страница в /video сочи към нея; иначе към това ръководство.
      const film = filmPoYoutube(b.youtubeId);
      return {
      "@type": "VideoObject",
      "@id": `${url}#video-${b.youtubeId}`,
      name: b.zaglavie,
      description: b.opisanie,
      thumbnailUrl: `https://i.ytimg.com/vi/${b.youtubeId}/hqdefault.jpg`,
      uploadDate: film?.kachenoV ?? denSChas(b.kacheno),
      ...(b.sekundi ? { duration: traeneIso(b.sekundi) } : {}),
      embedUrl: `https://www.youtube.com/embed/${b.youtubeId}`,
      url: film ? abs(patFilm(film)) : url,
      inLanguage: "bg-BG",
      isPartOf: { "@id": `${url}#webpage` },
      publisher: { "@id": `${SITE_URL}/#organization` },
      };
    });
}
