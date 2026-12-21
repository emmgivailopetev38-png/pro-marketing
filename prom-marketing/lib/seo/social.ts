import type { Metadata } from "next";
import { ORG, abs } from "./site";

/* ---------------------------------------------------------------------
   Споделянето (Viber/Facebook/LinkedIn/X) — на ЕДНО място.

   Проблемът (20.12.2026): страница с `openGraph` в `metadata` замазва целия
   `openGraph` на корена, заедно с картинката от `app/opengraph-image.tsx`.
   Резултатът — 48 страници без `og:image`/`twitter:image`, а `twitter:title`
   и `twitter:description` на началната.

   `withSocial(metadata)` връща същите метаданни, но:
     • `openGraph.images` = общата картинка `/opengraph-image` (1200×630),
       освен ако страницата си има своя (`images` или `opengraph-image.tsx`
       в нейната папка — там НЕ се ползва помощникът);
     • `twitter` е `summary_large_image` със заглавие, описание и картинка
       на самата страница;
     • `title`, `description`, `robots`, `alternates` не се пипат.
   --------------------------------------------------------------------- */

// ?v= сменя адреса, за да не показват Viber/Facebook старата картинка от кеша си.
export const OG_IMAGE_PATH = "/opengraph-image?v=petevai";

export const OG_IMAGES = [
  { url: abs(OG_IMAGE_PATH), width: 1200, height: 630, alt: "Ивайло Петев · PETEV AI · AI автоматизации за бизнеса" },
];

type Titleish = Metadata["title"];

function titleText(t: Titleish | undefined | null): string | undefined {
  if (!t) return undefined;
  if (typeof t === "string") return t;
  if ("absolute" in t && t.absolute) return t.absolute;
  if ("default" in t && t.default) return t.default;
  return undefined;
}

export function withSocial(m: Metadata): Metadata {
  const og = (m.openGraph ?? {}) as NonNullable<Metadata["openGraph"]>;
  const tw = (m.twitter ?? {}) as NonNullable<Metadata["twitter"]>;
  const title = (og.title as Titleish) ?? m.title;
  const text = titleText(title);
  const description = og.description ?? m.description ?? undefined;
  const canonical = m.alternates?.canonical;
  const url = og.url ?? (typeof canonical === "string" ? canonical : undefined);

  const openGraph = {
    type: "website",
    locale: "bg_BG",
    siteName: ORG.name,
    ...(url ? { url } : {}),
    ...(text ? { title: text } : {}),
    ...(description ? { description } : {}),
    ...og,
    images: og.images ?? OG_IMAGES,
  } as NonNullable<Metadata["openGraph"]>;

  const twitter = {
    card: "summary_large_image",
    ...(text ? { title: text } : {}),
    ...(description ? { description } : {}),
    ...tw,
    images: tw.images ?? openGraph.images,
  } as NonNullable<Metadata["twitter"]>;

  return { ...m, openGraph, twitter };
}
