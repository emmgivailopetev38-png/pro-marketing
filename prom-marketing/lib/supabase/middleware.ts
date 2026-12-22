import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, readSession } from "@/lib/admin/session";
import { isDemoAdminPath } from "@/lib/admin/demo-paths";

/**
 * Три затворени зони с една бисквитка:
 *   /admin — само собственикът (общата парола). Човек от екипа, който попадне
 *            тук, отива в своята зона, не на страницата за вход.
 *   /ekip  — екипът и собственикът (той също може да звъни от телефона).
 *   /puls  — приложението на собственика; отворени са само демото и манифестът.
 * Страниците за вход и двата auth API-я са отворени.
 */
export async function updateSession(request: NextRequest) {
  const url = request.nextUrl.clone();
  const path = url.pathname;
  const token = request.cookies.get(ADMIN_COOKIE)?.value ?? null;

  if (path.startsWith("/ekip")) {
    // Входът, поканата (личен линк, с който човекът сам си прави входа) и личният
    // линк за вход без парола (/ekip/v/<токен>, само ролята „napomnyane“) са отворени —
    // маршрутът сам проверява токена.
    if (path === "/ekip/login" || path.startsWith("/ekip/pokana/") || path.startsWith("/ekip/v/")) return NextResponse.next({ request });
    if (!readSession(token)) {
      url.pathname = "/ekip/login";
      url.search = "";
      url.searchParams.set("next", path);
      return NextResponse.redirect(url);
    }
    return NextResponse.next({ request });
  }

  if (path === "/puls" || path.startsWith("/puls/")) {
    const otvoren = path === "/puls/demo" || path.startsWith("/puls/demo/") || path === "/puls/manifest.webmanifest";
    const session = otvoren ? null : readSession(token);
    if (otvoren || session?.kind === "owner") return NextResponse.next({ request });
    if (session) {
      url.pathname = "/ekip";
      url.search = "";
      return NextResponse.redirect(url);
    }
    // С търсенето: известието отваря /puls?s=<id> и след входа пак стига до събитието.
    const next = `${path}${url.search}`;
    url.pathname = "/admin/login";
    url.search = "";
    url.searchParams.set("next", next);
    return NextResponse.redirect(url);
  }

  const isAdminRoute = path.startsWith("/admin");
  const isLoginPage = path === "/admin/login";
  const isAuthApi = path === "/api/admin/auth";

  if (!isAdminRoute || isLoginPage || isAuthApi) {
    return NextResponse.next({ request });
  }

  const session = readSession(token);
  // Човек от екипа с модул „Демо“ отваря само трите демо страници; дали има
  // модула го проверява layout-ът (getAdminViewer). Всичко друго под /admin
  // го връща в неговата зона — без страница за вход, той вече е влязъл.
  if (session?.kind === "member" && isDemoAdminPath(path)) {
    return NextResponse.next({ request });
  }
  if (session?.kind === "member") {
    url.pathname = "/ekip";
    url.search = "";
    return NextResponse.redirect(url);
  }
  if (!session) {
    url.pathname = "/admin/login";
    url.search = "";
    url.searchParams.set("next", path);
    return NextResponse.redirect(url);
  }

  return NextResponse.next({ request });
}
