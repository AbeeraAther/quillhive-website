"""Builds the Quillhive site pages.

Page bodies live in _src/pages/*.html. Each starts with comment lines:
  <!-- title: ... -->
  <!-- desc: ... -->
  <!-- nav: index|services|work|about|contact -->
  <!-- hive3d: yes -->   (optional, loads the 3D hero)
Placeholders like {{icon:arrow}} are replaced with inline SVG icons.
Run:  python _src/build.py      (from the website folder or anywhere)
Output: index.html, services.html, ... in the website folder.
"""
import re
from pathlib import Path

SRC = Path(__file__).resolve().parent
OUT = SRC.parent

WA = "923126592340"
WA_TEXT = "Hi%20Quillhive%2C%20I%27d%20like%20to%20talk%20about%20a%20project."
EMAIL = "quillhivelabs@gmail.com"
IG = "https://www.instagram.com/quillhive_/"
FB = "https://www.facebook.com/QuilHive"

S = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"'
F = 'viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"'
ICONS = {
    "arrow": f'<svg {S}><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    "wa": f'<svg {F}><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.39-1.47-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.19 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12.05 21.5h-.01a9.43 9.43 0 0 1-4.8-1.32l-.35-.2-3.57.94.95-3.48-.22-.36a9.4 9.4 0 0 1-1.45-5.03c0-5.2 4.24-9.44 9.46-9.44a9.4 9.4 0 0 1 6.68 2.77 9.38 9.38 0 0 1 2.77 6.68c0 5.21-4.24 9.44-9.46 9.44m8.05-17.5A11.3 11.3 0 0 0 12.05.67C5.78.67.67 5.77.67 12.05c0 2 .52 3.96 1.52 5.69L.57 23.33l5.72-1.5a11.35 11.35 0 0 0 5.75 1.47h.01c6.27 0 11.38-5.11 11.38-11.39 0-3.04-1.18-5.9-3.33-8.05"/></svg>',
    "ig": f'<svg {S}><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8" fill="currentColor"/></svg>',
    "fb": f'<svg {F}><path d="M14 8.5V6.6c0-.8.5-1.1 1-1.1h2V2h-2.8C11.1 2 10 4.2 10 6.3v2.2H7.5V12H10v10h4V12h2.8l.4-3.5H14z"/></svg>',
    "mail": f'<svg {S}><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
    "code": f'<svg {S}><path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/></svg>',
    "pen": f'<svg {S}><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
    "trend": f'<svg {S}><path d="m3 17 6-6 4 4 8-8"/><path d="M14 7h7v7"/></svg>',
    "flow": f'<svg {S}><circle cx="6" cy="6" r="3"/><circle cx="18" cy="18" r="3"/><path d="M9 6h4a3 3 0 0 1 3 3v6"/></svg>',
    "headset": f'<svg {S}><path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="2" y="14" width="5" height="6" rx="2"/><rect x="17" y="14" width="5" height="6" rx="2"/></svg>',
    "chat": f'<svg {S}><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>',
    "chip": f'<svg {S}><rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/></svg>',
    "db": f'<svg {S}><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/></svg>',
    "bell": f'<svg {S}><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>',
}

NAV = [("index", "Home"), ("services", "Services"), ("work", "Work"), ("about", "About"), ("contact", "Contact")]
BRAND = '<a class="brand" href="index.html"><img src="assets/img/logo.png" alt="" width="34" height="39"><span>Quillhive</span></a>'

HEAD = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<script>document.documentElement.classList.add("js")</script>
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:type" content="website">
<meta name="theme-color" content="#faf6ee">
<link rel="icon" type="image/png" href="assets/img/favicon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/css/style.css">
{extra_head}</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="site-header">
  <div class="wrap nav">
    {brand}
    <button class="menu-btn" aria-label="Menu" aria-expanded="false" aria-controls="nav-links"><span></span><span></span><span></span></button>
    <ul class="nav-links" id="nav-links">
{nav}
      <li><a class="btn btn-gold nav-cta" href="contact.html">Let's Talk</a></li>
    </ul>
  </div>
</header>
<main id="main">
"""

FOOT = """</main>
<footer class="site-footer">
  <div class="wrap">
    <div class="foot-grid">
      <div>
        {brand}
        <p>Development, design, content, marketing, AI automation and business support, under one coordinated roof.</p>
        <div class="socials">
          <a href="{ig}" target="_blank" rel="noopener" aria-label="Instagram">{{{{icon:ig}}}}</a>
          <a href="{fb}" target="_blank" rel="noopener" aria-label="Facebook">{{{{icon:fb}}}}</a>
          <a href="https://wa.me/{wa}?text={wa_text}" target="_blank" rel="noopener" aria-label="WhatsApp">{{{{icon:wa}}}}</a>
          <a href="mailto:{email}" aria-label="Email">{{{{icon:mail}}}}</a>
        </div>
      </div>
      <div>
        <h4>Explore</h4>
        <ul><li><a href="index.html">Home</a></li><li><a href="services.html">Services</a></li><li><a href="work.html">Work</a></li><li><a href="about.html">About</a></li><li><a href="contact.html">Contact</a></li></ul>
      </div>
      <div>
        <h4>Services</h4>
        <ul><li><a href="services.html#build">Web &amp; App Development</a></li><li><a href="services.html#automate">AI Automation</a></li><li><a href="services.html#create">Design &amp; Branding</a></li><li><a href="services.html#grow">Marketing &amp; Content</a></li><li><a href="services.html#support">Business Support</a></li></ul>
      </div>
      <div>
        <h4>Get in touch</h4>
        <ul>
          <li><a href="https://wa.me/{wa}?text={wa_text}" target="_blank" rel="noopener">WhatsApp: 0312 6592340</a></li>
          <li><a href="mailto:{email}">{email}</a></li>
          <li><a href="{ig}" target="_blank" rel="noopener">Instagram: @quillhive_</a></li>
          <li><a href="{fb}" target="_blank" rel="noopener">Facebook: QuilHive</a></li>
        </ul>
      </div>
    </div>
    <div class="foot-bottom">
      <span>&copy; <span data-year>2026</span> Quillhive. All rights reserved.</span>
      <span>Ideas need a hive.</span>
    </div>
  </div>
</footer>
<a class="wa-float" href="https://wa.me/{wa}?text={wa_text}" target="_blank" rel="noopener" aria-label="Chat with Quillhive on WhatsApp">{{{{icon:wa}}}}</a>
<script src="assets/js/main.js"></script>
{extra_body}</body>
</html>
"""

HIVE_HEAD = """<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js"}}</script>
<link rel="modulepreload" href="https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js" crossorigin>
"""
HIVE_BODY = '<script type="module" src="assets/js/hive3d.js"></script>\n'


def meta(body, key):
    m = re.search(r"<!--\s*" + key + r":\s*(.*?)\s*-->", body)
    return m.group(1) if m else ""


def build():
    for src in sorted((SRC / "pages").glob("*.html")):
        body = src.read_text(encoding="utf-8")
        name = src.stem
        title, desc, nav_key = meta(body, "title"), meta(body, "desc"), meta(body, "nav") or name
        hive = meta(body, "hive3d") == "yes"
        body = re.sub(r"<!--\s*(title|desc|nav|hive3d):.*?-->\n?", "", body)
        nav = "\n".join(
            f'      <li><a href="{k}.html"{" aria-current=\"page\"" if k == nav_key else ""}>{label}</a></li>'
            for k, label in NAV)
        common = dict(brand=BRAND, wa=WA, wa_text=WA_TEXT, email=EMAIL, ig=IG, fb=FB)
        html = (HEAD.format(title=title, desc=desc, nav=nav, extra_head=HIVE_HEAD if hive else "", **common)
                + body
                + FOOT.format(extra_body=HIVE_BODY if hive else "", **common))
        for k, v in common.items():
            html = html.replace("{{" + k + "}}", v)
        html = re.sub(r"\{\{icon:(\w+)\}\}", lambda m: ICONS[m.group(1)], html)
        (OUT / f"{name}.html").write_text(html, encoding="utf-8")
        print("built", f"{name}.html")


if __name__ == "__main__":
    build()
