#!/usr/bin/env python3
"""IndexNow — казва на Bing (и през него на Copilot, Yandex, Naver, Seznam)
кои адреси са нови или променени, вместо да чака обхождане.

Защо (17.12.2026): Bing Webmaster „AI Performance“ показва цитатите в Copilot,
а IndexNow е начинът новото ръководство да влезе там за часове. Google НЕ
ползва IndexNow — за него са sitemap.xml и Search Console.

Ключът е файлът public/78ff213bb70dbc3c53556149120239f4.txt (публичен по протокол, не е тайна).

    python3 scripts/seo/indexnow.py https://promarketing.pw/rakovodstva/<slug> ...
    python3 scripts/seo/indexnow.py --all      # всички адреси от живия sitemap.xml

200/202 = получено (не значи „индексирано“). 422 = адрес извън домейна/ключа.
Не пращай едни и същи адреси всеки ден — само новото и съществено промененото.
"""
import json, re, sys, urllib.request

HOST = "promarketing.pw"
KEY = "78ff213bb70dbc3c53556149120239f4"
KEY_URL = f"https://{HOST}/{KEY}.txt"

def sitemap_urls():
    xml = urllib.request.urlopen(f"https://{HOST}/sitemap.xml", timeout=30).read().decode("utf-8")
    return re.findall(r"<loc>([^<]+)</loc>", xml)

def main(argv):
    urls = sitemap_urls() if argv == ["--all"] else [u for u in argv if u.startswith(f"https://{HOST}")]
    if not urls:
        print(__doc__); return 1
    body = json.dumps({"host": HOST, "key": KEY, "keyLocation": KEY_URL, "urlList": urls[:10000]}).encode()
    req = urllib.request.Request("https://api.indexnow.org/indexnow", data=body,
                                 headers={"Content-Type": "application/json; charset=utf-8"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            print(f"IndexNow: {r.status} · {len(urls)} адреса")
            return 0
    except urllib.error.HTTPError as e:
        print(f"IndexNow: {e.code} {e.reason} · {len(urls)} адреса"); return 1

if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
