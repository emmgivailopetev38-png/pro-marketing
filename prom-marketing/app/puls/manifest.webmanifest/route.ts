// Манифестът на „Пулс“. С ?demo=1 демото се инсталира като отделно приложение.
export function GET(req: Request) {
  const demo = new URL(req.url).searchParams.get("demo") === "1";
  const pat = demo ? "/puls/demo" : "/puls";
  const manifest = {
    name: demo ? "Пулс · демо" : "Пулс · ProMarketing",
    short_name: "Пулс",
    description: "Всичко, което се случва в бизнеса, на едно място.",
    id: pat,
    start_url: pat,
    scope: "/",
    display: "standalone",
    background_color: "#05070d",
    theme_color: "#05070d",
    lang: "bg",
    icons: [
      { src: "/puls/ikona-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/puls/ikona-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/puls/ikona-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
  return new Response(JSON.stringify(manifest), {
    headers: { "Content-Type": "application/manifest+json; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
