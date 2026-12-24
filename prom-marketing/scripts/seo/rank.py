#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Проследяване на позициите по целевите заявки.

    python3 scripts/seo/rank.py

ЗАЩО НЕ Е ПРЕЗ GOOGLE: Google връща CAPTCHA на автоматични заявки, а
решаването ѝ е извън правилата. DuckDuckGo ползва индекса на Bing и е
достатъчен за посоката — важното е дали се движим, не абсолютната
позиция. Точните числа за Google идват от Search Console, щом бъде
свързан.

Историята се пази в `scripts/seo/rank-history.json` — един запис на
пускане, за да се вижда движението, а не само днешното състояние.

⚠️ Резултатът е ориентир, не измерване. От 24.12.2026 DuckDuckGo връща
HTTP 202 и анти-бот страница: тогава скриптът спира веднага (изход 0),
вместо да чака и повтаря близо половин час. Позициите се взимат от
Google Search Console.
"""
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
HISTORY = os.path.join(HERE, "rank-history.json")
OUR_HOSTS = ("promarketing.pw",)

UA = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
                  "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36",
    "Accept-Language": "bg-BG,bg;q=0.9",
}

# Заявките, по които искаме да излизаме. Първите шест са стълбовете;
# останалите идват от ръководствата.
QUERIES = [
    "AI автоматизация",
    "бизнес автоматизация",
    "автоматизация на бизнес процеси",
    "AI агенти за бизнес",
    "AI чатбот за сайт на български",
    "CRM система България",
    "гласов AI агент",
    "AI автоматизация Пловдив",
    "колко струва AI автоматизация",
    "AI за счетоводна кантора",
    "AI агенция България",
    "AI за хотел",
    "AI маркетинг",
    "AI видео реклама",
]


# Следи от анти-бот страницата. Гледат се само когато резултати няма, за да
# не спре скриптът заради дума в чужд откъс.
ANTIBOT = ("anomaly-modal", "anomaly.js", "challenge-form", "bots use DuckDuckGo", "g-recaptcha")


class Blokirano(Exception):
    """Търсачката отказва автоматични заявки: по-нататък няма смисъл."""


def ddg(query, tries=2):
    """Връща списък от домейни в реда на класирането, или None."""
    for attempt in range(tries):
        data = urllib.parse.urlencode({"q": query, "kl": "bg-bg"}).encode()
        req = urllib.request.Request("https://html.duckduckgo.com/html/", data=data, headers=UA)
        status = 0
        try:
            with urllib.request.urlopen(req, timeout=15) as r:
                status = r.status
                html = r.read().decode("utf-8", "replace")
        except urllib.error.HTTPError as e:
            status, html = e.code, ""
        except Exception:
            html = ""
        if status in (202, 403, 429):
            raise Blokirano(f"HTTP {status}")
        hits = re.findall(r'class="result__a"[^>]*href="([^"]+)"', html)
        if hits:
            out = []
            for u in hits:
                if "uddg=" in u:
                    m = re.search(r"uddg=([^&]+)", u)
                    if m:
                        u = urllib.parse.unquote(m.group(1))
                out.append(urllib.parse.urlparse(u).netloc.replace("www.", ""))
            return out
        if any(m in html for m in ANTIBOT):
            raise Blokirano("анти-бот страница")
        if attempt + 1 < tries:
            time.sleep(5)
    return None


def position(domains):
    for i, d in enumerate(domains, 1):
        if any(h in d for h in OUR_HOSTS):
            return i
    return None


history = []
if os.path.exists(HISTORY):
    try:
        history = json.load(open(HISTORY, encoding="utf-8"))
    except Exception:
        history = []

prev = history[-1]["results"] if history else {}
run = {}

print(f"{'заявка':<38}{'позиция':>9}{'преди':>8}   топ 3")
print("─" * 96)

blokirano = None
bez_otgovor = 0  # поредни заявки без отговор

for q in QUERIES:
    try:
        doms = ddg(q)
    except Blokirano as e:
        blokirano = str(e)
        break
    if doms is None:
        bez_otgovor += 1
        print(f"{q[:37]:<38}{'—':>9}{'':>8}   (без отговор)", flush=True)
        if bez_otgovor >= 2:
            blokirano = "две поредни заявки без отговор"
            break
        time.sleep(8)
        continue
    bez_otgovor = 0
    pos = position(doms)
    run[q] = pos
    before = prev.get(q)
    arrow = ""
    if isinstance(pos, int) and isinstance(before, int):
        arrow = " ↑" if pos < before else (" ↓" if pos > before else " =")
    elif isinstance(pos, int) and before is None and q in prev:
        arrow = " ★нов"
    print(f"{q[:37]:<38}{(str(pos) if pos else 'няма'):>9}"
          f"{(str(before) if before else '—'):>8}{arrow:<4} {', '.join(doms[:3])[:44]}", flush=True)
    time.sleep(10)

if blokirano:
    print("─" * 96)
    print(f"⛔ DuckDuckGo не пуска автоматични заявки ({blokirano}). Спирам веднага.")
    print("   Позициите се взимат от Google Search Console (Performance → заявки за последните 28 дни).")

# В историята влиза само измереното: неизмерена заявка не е „няма ни“.
if not run:
    print("Нищо не е измерено и историята не е пипана.")
    sys.exit(0)

history.append({"at": datetime.now(timezone.utc).isoformat(timespec="seconds"), "results": run})
history = history[-60:]          # два месеца при дневно пускане
json.dump(history, open(HISTORY, "w", encoding="utf-8"), ensure_ascii=False, indent=1)

ranked = [q for q, p in run.items() if p]
print("─" * 96)
print(f"Класираме се по {len(ranked)} от {len(run)} измерени заявки (общо {len(QUERIES)}). "
      f"Записът е {len(history)}-ти в историята.")
if ranked:
    print("Най-добра позиция:", min(run[q] for q in ranked), "—",
          min(ranked, key=lambda q: run[q]))

sys.exit(0)
