import type { Metadata, Viewport } from "next";
import { KlientPortal } from "./KlientPortal";
import { Pod } from "./Pod";
import st from "./klient.module.css";

/**
 * Анонимно демо „Вход за купувача“: купувачът влиза от телефона и сам отговаря на около 50 въпроса
 * за апартамента, а офисът получава готов бриф и 3 варианта в 3D. Всичко е примерно. Не влиза в индекса.
 * С ?brif=1 се отваря направо брифът.
 */

const TITLE = "Вход за купувача · демо · ProMarketing";
const DESCRIPTION =
  "Купувачът отговаря сам на въпросите за апартамента от телефона си, а офисът получава готов бриф и 3 варианта в 3D. Демо с примерни данни.";
const OG_TITLE = "Вход за купувача · бриф и 3 варианта в 3D";
const OG_DESCRIPTION = "Купувачът отговаря сам от телефона. Офисът получава готов бриф. Демо с примерни данни.";
const URL = "https://promarketing.pw/demo/imoti/kupuvach";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: URL },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  openGraph: { type: "website", locale: "bg_BG", url: URL, siteName: "ProMarketing", title: OG_TITLE, description: OG_DESCRIPTION },
  twitter: { card: "summary_large_image", title: OG_TITLE, description: OG_DESCRIPTION },
};

export const viewport: Viewport = { themeColor: "#f7f4ef", colorScheme: "light" };

export default async function KlientPage({ searchParams }: { searchParams: Promise<{ [k: string]: string | string[] | undefined }> }) {
  const sp = await searchParams;
  const brif = sp.brif === "1";
  return (
    <div className={st.koren}>
      <main>
        <KlientPortal brif={brif} />
        <Pod />
      </main>
      <footer className={st.dolu}>
        <div className={st.obvivka}>ProMarketing · AI автоматизации за фирми · 🌐 petevai.com · promarketing.pw</div>
      </footer>
    </div>
  );
}
