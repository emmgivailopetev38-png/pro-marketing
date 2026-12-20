import type { Metadata, Viewport } from "next";
import { ObyaviDemo } from "./ObyaviDemo";
import { withSocial } from "@/lib/seo/social";

/**
 * Анонимно демо: обявите за апартаменти във Facebook групите с AI.
 * Всичко е примерно (обяви, групи, хора, цени). Не влиза в индекса.
 */

const TITLE = "Демо · обявите за апартаменти във Facebook групите с AI · ProMarketing";
const DESCRIPTION =
  "AI взима обявите от imot.bg или от сайта на сградата, качва ги във Facebook групите, подновява ги и отговаря на първите въпроси.";
const URL_PATH = "/demo/imoti/obyavi";

export const metadata: Metadata = withSocial({
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: URL_PATH },
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false },
  },
  openGraph: {
    type: "website",
    locale: "bg_BG",
    url: URL_PATH,
    siteName: "ProMarketing",
    title: TITLE,
    description: DESCRIPTION,
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
});

export const viewport: Viewport = {
  themeColor: "#f6f7f4",
  colorScheme: "light",
};

export default function ImotiObyaviPage() {
  return <ObyaviDemo />;
}
