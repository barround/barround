"""Rechnet die Oberflächen des Startbilds neu und legt sie in web/src/lib/umsehen ab.

Aufruf in der Prüfumgebung (braucht Playwright): python werkzeug/stoffe.py
"""

import base64
import pathlib

from playwright.sync_api import sync_playwright

HIER = pathlib.Path(__file__).resolve().parent
ZIEL = HIER.parent / "web" / "src" / "lib" / "umsehen"

with sync_playwright() as p:
    browser = p.chromium.launch()
    seite = browser.new_page()
    seite.set_content("<canvas></canvas>")
    seite.add_script_tag(path=str(HIER / "stoffe.js"))
    for name, bild in zip(("stoffe-farbe.webp", "stoffe-hoehe.webp", "stoffe-rauheit.webp"), seite.evaluate("rechnen()"), strict=True):
        inhalt = base64.b64decode(bild.split(",")[1])
        (ZIEL / name).write_bytes(inhalt)
        print(f"{name}: {len(inhalt) / 1024:.0f} KB")
    browser.close()
