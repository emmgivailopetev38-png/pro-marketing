"""Изворът на ръководствата за SEO скриптовете.

От 24.12.2026 всяко ръководство е в свой файл: lib/seo/rakovodstva/<slug>.ts,
а lib/seo/guides.ts държи само типовете и списъка. Скриптовете четат извора
като текст, затова тук той се слепва на едно място.
"""
import glob
import os


def guides_src(root: str) -> str:
    parts = []
    main = os.path.join(root, "lib/seo/guides.ts")
    if os.path.exists(main):
        parts.append(open(main, encoding="utf-8").read())
    for f in sorted(glob.glob(os.path.join(root, "lib/seo/rakovodstva/*.ts"))):
        if f.endswith(".test.ts"):
            continue
        parts.append(open(f, encoding="utf-8").read())
    return "\n".join(parts)


def guide_files(root: str) -> dict:
    """slug → текстът на файла му."""
    out = {}
    for f in sorted(glob.glob(os.path.join(root, "lib/seo/rakovodstva/*.ts"))):
        if f.endswith(".test.ts"):
            continue
        out[os.path.basename(f)[:-3]] = open(f, encoding="utf-8").read()
    return out
