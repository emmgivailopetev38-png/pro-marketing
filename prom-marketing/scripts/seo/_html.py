"""Основният текст на една билдната страница: без менюто и футъра.

Броенето на думи и връзки по цялата страница лъже: менюто и футърът са
стотици думи и десетки връзки, еднакви навсякъде. С тях „тънка“ страница
почти не може да светне, а всяка страница изглежда добре свързана.
"""
import html
import re


def bez_kod(h: str) -> str:
    """Без скриптове, стилове и рисунки: те не са текст за четене."""
    return re.sub(r"<script\b.*?</script>|<style\b.*?</style>|<svg\b.*?</svg>", " ", h, flags=re.S)


def elementi(h: str, tag: str) -> list:
    """Външните <tag>…</tag> блокове; вложените от същия вид остават вътре."""
    out, dalbochina, nachalo = [], 0, 0
    for m in re.finditer(r"<(/?)%s(?=[\s/>])[^>]*>" % tag, h):
        if not m.group(1):
            if dalbochina == 0:
                nachalo = m.start()
            dalbochina += 1
        elif dalbochina:
            dalbochina -= 1
            if dalbochina == 0:
                out.append(h[nachalo:m.end()])
    return out


def _mahni(h: str, tag: str) -> str:
    for el in elementi(h, tag):
        h = h.replace(el, " ")
    return h


def osnovno(h: str) -> str:
    """HTML-ът на основния текст: <main> без навигация и футър.

    Без <main> (някои демота) се взима тялото без header, nav и footer.
    Вътре в <main> <header> остава: там са заглавия на раздели.
    """
    h = bez_kod(h)
    telo = " ".join(elementi(h, "body")) or h
    main = elementi(telo, "main")
    chast = " ".join(main) if main else telo
    for tag in ("nav", "footer") if main else ("nav", "header", "footer"):
        chast = _mahni(chast, tag)
    return chast


def statiya(h: str) -> str:
    """Тялото на статията: най-големият <article> без раздела с въпросите."""
    statii = elementi(bez_kod(h), "article")
    if not statii:
        return ""
    chast = max(statii, key=len)
    vatre = chast[chast.index(">") + 1:chast.rindex("<")]
    for sekcia in elementi(vatre, "section"):
        if re.match(r'<section\b[^>]*\bid="vaprosi"', sekcia):
            vatre = vatre.replace(sekcia, " ")
    return _mahni(vatre, "nav")


def tekst(h: str) -> str:
    t = re.sub(r"<[^>]+>", " ", bez_kod(h))
    return re.sub(r"\s+", " ", html.unescape(t)).strip()


def vrazki(h: str) -> set:
    """Различните вътрешни адреси, към които сочат <a> таговете (без ? и #)."""
    out = set()
    for href in re.findall(r'<a\b[^>]*?\shref="(/(?!/)[^"]*)"', h):
        out.add(re.split(r"[?#]", href)[0].rstrip("/") or "/")
    return out
