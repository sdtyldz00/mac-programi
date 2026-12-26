"""Eklenti dosyaları + pwa/ -> _site/ (telefon uygulaması). Fikstür dosyalarını da data/ altına indirir."""
import json, pathlib, re, shutil, sys, urllib.request

root = pathlib.Path(__file__).resolve().parent.parent
out = root / "_site"
shutil.rmtree(out, ignore_errors=True)
(out / "data").mkdir(parents=True)

version = json.loads((root / "manifest.json").read_text(encoding="utf-8"))["version"]
html = (root / "popup.html").read_text(encoding="utf-8")
head = """  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#101418">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
  <meta name="apple-mobile-web-app-title" content="Maçlar">
  <link rel="apple-touch-icon" href="icon-180.png">
  <link rel="manifest" href="manifest.webmanifest">
  <link rel="stylesheet" href="mobile.css">
</head>"""
html = html.replace("</head>", head)
html = html.replace('<script src="popup.js"></script>',
    f'<script>window.APP_VERSION="{version}";</script>\n  <script src="shim.js"></script>\n  <script src="popup.js"></script>')
assert "shim.js" in html and "mobile.css" in html
(out / "index.html").write_text(html, encoding="utf-8")

for f in ["popup.js", "popup.css"]:
    shutil.copy(root / f, out / f)
for f in (root / "pwa").iterdir():
    if f.is_file() and f.suffix != ".py":
        shutil.copy(f, out / f.name)

slugs = re.findall(r'fd: "([a-z0-9-]+)"', (root / "popup.js").read_text(encoding="utf-8"))
if "--no-data" not in sys.argv:
    ok = 0
    for slug in slugs:
        try:
            req = urllib.request.Request(f"https://fixturedownload.com/feed/json/{slug}", headers={"User-Agent": "mac-programi"})
            body = urllib.request.urlopen(req, timeout=30).read()
            assert isinstance(json.loads(body), list)
            (out / "data" / f"{slug}.json").write_bytes(body)
            ok += 1
        except Exception as e:
            print(f"::warning::{slug} indirilemedi: {e}")
    print(f"{ok}/{len(slugs)} fikstür indirildi")
    if not ok:
        sys.exit("Hiç fikstür indirilemedi; eski yayın korunuyor")
