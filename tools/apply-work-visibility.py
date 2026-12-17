#!/usr/bin/env python3
"""Apply assets/work-visibility.json to the static site.

One change to publish a case study after client approval of the numbers:
  1. Set the case key to true in assets/work-visibility.json
  2. From the repo root (this folder's parent): python3 tools/apply-work-visibility.py

The script toggles noindex, the hidden review banner, sitemap entries,
robots.txt Disallow rules, and the welcome-page portfolio card.
"""
from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
VIS = ROOT / "assets" / "work-visibility.json"
ROBOTS = ROOT / "robots.txt"
SITEMAP = ROOT / "sitemap.xml"

CASES = {
    "almonjez": {
        "ar_page": ROOT / "ar/work/almonjez/index.html",
        "en_page": ROOT / "work/almonjez/index.html",
        "ar_url": "https://btop-ads-coder.github.io/ar/work/almonjez/",
        "en_url": "https://btop-ads-coder.github.io/work/almonjez/",
        "disallow": ["/work/almonjez/", "/ar/work/almonjez/"],
        "welcome": [
            (ROOT / "ar/welcome/index.html", "../work/almonjez/", "اقرأ القصة"),
            (ROOT / "welcome/index.html", "../work/almonjez/", "Read the story"),
        ],
        "card_ar": """                <article class="work-case" data-work-case="almonjez">
                  <p class="p-kicker">المنجز <span lang="en" dir="ltr">Shipping Express</span></p>
                  <p>شركة شحن بدأت أونلاين من الصفر.<br>اشتغلنا على الأخطاء السبعة اللي بتوقف أي نشاط أونلاين، واحدة واحدة.</p>
                  <ul><li>هوية وموقع جديد وصفحة ترحيب للعميل.</li><li>إعلانات على ميتا بأقل فئة تمويل إعلاني جابت 78 محادثة واتساب.</li></ul>
                  <a class="btn btn-ghost" href="../work/almonjez/">اقرأ القصة</a>
                </article>
""",
        "card_en": """                <article class="work-case" data-work-case="almonjez">
                  <p class="p-kicker">Al-Monjez <span lang="en" dir="ltr">Shipping Express</span></p>
                  <p>A shipping company that started online from zero.<br>We worked through the seven mistakes that stall any online business, one by one.</p>
                  <ul><li>A new identity, website and customer welcome page.</li><li>Meta ads on the smallest ad budget tier brought 78 WhatsApp conversations.</li></ul>
                  <a class="btn btn-ghost" href="../work/almonjez/">Read the story</a>
                </article>
""",
    }
}

SITEMAP_BLOCK = """  <url>
    <loc>{en}</loc>
    <changefreq>monthly</changefreq>
    <xhtml:link rel="alternate" hreflang="en" href="{en}"/>
    <xhtml:link rel="alternate" hreflang="ar" href="{ar}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="{en}"/>
  </url>
  <url>
    <loc>{ar}</loc>
    <changefreq>monthly</changefreq>
    <xhtml:link rel="alternate" hreflang="en" href="{en}"/>
    <xhtml:link rel="alternate" hreflang="ar" href="{ar}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="{en}"/>
  </url>
"""

ROBOTS_START = "# Hidden case studies. Publish with assets/work-visibility.json + tools/apply-work-visibility.py"


def load_flags() -> dict:
    data = json.loads(VIS.read_text(encoding="utf-8"))
    return {k: bool(v) for k, v in data.items() if not k.startswith("_")}


def set_robots_meta(html: str, public: bool) -> str:
    if public:
        html = re.sub(
            r'<meta name="robots" content="noindex, nofollow" data-work-visibility="([^"]+)">\n?',
            "",
            html,
            count=1,
        )
    else:
        if 'data-work-visibility="' not in html:
            html = html.replace(
                '  <meta name="theme-color" content="#faf8f3">',
                '  <meta name="robots" content="noindex, nofollow" data-work-visibility="almonjez">\n  <meta name="theme-color" content="#faf8f3">',
                1,
            )
    return html


def set_banner(html: str, public: bool) -> str:
    if public:
        html = re.sub(
            r'\n?  <div class="work-hidden-banner" data-work-banner="[^"]+" role="note">.*?</div>\n?',
            "\n",
            html,
            count=1,
            flags=re.S,
        )
    # When hiding, the banner is already in the committed hidden pages.
    # If it was removed, the operator should restore from git rather than inventing copy here.
    return html


def set_sitemap(xml: str, case: dict, public: bool) -> str:
    en, ar = case["en_url"], case["ar_url"]
    # Drop any existing blocks for these URLs
    xml = re.sub(
        rf"  <url>\s*<loc>{re.escape(en)}</loc>.*?</url>\n?",
        "",
        xml,
        flags=re.S,
    )
    xml = re.sub(
        rf"  <url>\s*<loc>{re.escape(ar)}</loc>.*?</url>\n?",
        "",
        xml,
        flags=re.S,
    )
    if public:
        xml = xml.replace("</urlset>", SITEMAP_BLOCK.format(en=en, ar=ar) + "</urlset>")
    return xml


def set_robots(text: str, flags: dict) -> str:
    lines = text.splitlines()
    # Drop previous hidden-case block
    out = []
    skip = False
    for line in lines:
        if line.startswith(ROBOTS_START) or line.startswith("# Hidden case studies"):
            skip = True
            continue
        if skip:
            if line.startswith("Disallow: /work/") or line.startswith("Disallow: /ar/work/"):
                continue
            if line.strip() == "":
                skip = False
                continue
            skip = False
        out.append(line)
    hidden_paths = []
    for key, case in CASES.items():
        if not flags.get(key, False):
            hidden_paths.extend(case["disallow"])
    if hidden_paths:
        block = [ROBOTS_START] + [f"Disallow: {p}" for p in hidden_paths] + [""]
        # Insert before the Sitemap line if present, else at end
        inserted = False
        final = []
        for line in out:
            if not inserted and line.startswith("Sitemap:"):
                final.extend(block)
                inserted = True
            final.append(line)
        if not inserted:
            if final and final[-1].strip():
                final.append("")
            final.extend(block)
        out = final
    return "\n".join(out).rstrip() + "\n"


def set_welcome(case_key: str, case: dict, public: bool) -> None:
    for path, _href, _label in case["welcome"]:
        html = path.read_text(encoding="utf-8")
        html = re.sub(
            rf'\n?                <article class="work-case" data-work-case="{case_key}">.*?</article>\n?',
            "\n",
            html,
            flags=re.S,
        )
        if public:
            card = case["card_ar"] if "/ar/welcome/" in str(path) else case["card_en"]
            # Insert the card just before the empty-work disclaimer, so the
            # "we don't publish without approval" note stays for other clients.
            if '<div class="empty-work">' in html and f'data-work-case="{case_key}"' not in html:
                html = html.replace(
                    '                  <div class="empty-work">',
                    "                  <div class=\"work-cases\">\n"
                    + card
                    + "                  </div>\n"
                    "                  <div class=\"empty-work\">",
                    1,
                )
        path.write_text(html, encoding="utf-8")


def main() -> None:
    flags = load_flags()
    robots = ROBOTS.read_text(encoding="utf-8")
    sitemap = SITEMAP.read_text(encoding="utf-8")
    for key, case in CASES.items():
        public = flags.get(key, False)
        for page in (case["ar_page"], case["en_page"]):
            html = page.read_text(encoding="utf-8")
            html = set_robots_meta(html, public)
            html = set_banner(html, public)
            page.write_text(html, encoding="utf-8")
        sitemap = set_sitemap(sitemap, case, public)
        set_welcome(key, case, public)
        print(f"{key}: {'public' if public else 'hidden'}")
    ROBOTS.write_text(set_robots(robots, flags), encoding="utf-8")
    SITEMAP.write_text(sitemap, encoding="utf-8")
    print("applied", VIS.relative_to(ROOT))


if __name__ == "__main__":
    main()
