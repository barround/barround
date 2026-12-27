"""Die App im Browser, so wie sie von GitHub Pages kommt: fertige Dateien, kein Server dahinter. Vom ersten Start
über einen Abend im Flugmodus bis „Alles löschen“. Braucht die gebaute App (web/dist, `npm run build`)."""
import hashlib
import json
import os
import re
import shutil
import subprocess
from pathlib import Path

import pytest
from playwright.sync_api import Page, expect, sync_playwright

from conftest import PFAD, REPO, WEB_DIST

pytestmark = pytest.mark.skipif(not (WEB_DIST / "index.html").exists(), reason="web/dist fehlt – erst npm run build")

HANDY = {"viewport": {"width": 390, "height": 844}, "locale": "de-DE", "timezone_id": "Europe/Berlin"}
ABENDS = "2026-11-27T21:00:00"
HELLES = "Helles vom Fass 0,5 l buchen"
NODE = os.environ.get("NODE") or shutil.which("node")


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        b = p.chromium.launch()
        yield b
        b.close()


@pytest.fixture
def handy(browser):
    """Ein frisches Handy. Jeder Fehler im Code der App lässt den Test scheitern, auch wenn man ihn nicht sieht."""
    ctx = browser.new_context(**HANDY)
    ctx.set_default_timeout(12_000)              # ein roter Test soll nicht lange warten
    fehler: list[str] = []
    ctx.on("weberror", lambda e: fehler.append(str(e.error)))
    yield ctx
    ctx.close()
    assert fehler == []


def knopf(page: Page, name: str):
    return page.get_by_role("button", name=name, exact=True)


def losgehen(page: Page, url: str, ort: str | None = "Zum Anker", uhr: str | None = None) -> None:
    if uhr:
        page.clock.install(time=uhr)
    page.goto(url)
    knopf(page, "Los geht’s").click()
    if ort is None:
        knopf(page, "Ohne Ort buchen").click()
    else:
        knopf(page, "Ort anlegen").click()
        page.get_by_label("Name").fill(ort)
        knopf(page, "Hier starten").click()
    expect(kachel(page)).to_be_visible()


def neuer_ort(page: Page, name: str) -> None:
    knopf(page, "Neuer Ort").last.click()
    page.get_by_label("Name").fill(name)
    knopf(page, "Hier starten").click()


def kachel(page: Page):
    return page.locator(".kachel")


def zum_preis(page: Page, zeile: str, preis: str) -> None:
    """Das erste Mal: Die App fragt nach dem Preis."""
    knopf(page, zeile).click()
    page.get_by_label("Preis in €").fill(preis)
    knopf(page, "Merken und buchen").click()


def preisfeld(page: Page, was: str):
    return page.get_by_label(f"{was}, Preis in Euro", exact=True)


def seite(page: Page, url: str, weg: str) -> None:
    page.goto(f"{url}/#/{weg}")


def halten(page: Page, name: str) -> None:
    """Eine gute Sekunde gedrückt halten."""
    k = knopf(page, f"{name}: gedrückt halten")
    k.scroll_into_view_if_needed()
    k.hover()
    page.mouse.down()
    page.wait_for_timeout(1300)
    page.mouse.up()


def abgelegt(page: Page) -> dict:
    """Alles, was die App auf dem Gerät liegen hat. Öffnet die Datenbank nur, wenn es sie gibt."""
    return page.evaluate("""async () => {
        const aus = { einstellungen: { ...localStorage }, tabellen: {}, ablagen: await caches.keys(),
                      dienst: (await navigator.serviceWorker.getRegistrations()).length };
        for (const { name } of await indexedDB.databases()) {
            const d = await new Promise((ok, f) => { const r = indexedDB.open(name); r.onsuccess = () => ok(r.result); r.onerror = f; });
            for (const t of d.objectStoreNames)
                aus.tabellen[t] = await new Promise((ok) => { d.transaction(t).objectStore(t).getAll().onsuccess = (e) => ok(e.target.result); });
            d.close();
        }
        return aus; }""")


def offline_bereit(page: Page) -> None:
    """Warten, bis der Service Worker aktiv ist und die App abgelegt hat. Ob er die gerade offene Seite schon steuert, zählt
    nicht: Der nächste Aufruf geht auf jeden Fall über ihn. Abgefragt wird von außen (`evaluate`): `wait_for_function`
    bräuchte `eval` in der Seite, und das verbieten die Inhaltsregeln zu Recht."""
    for _ in range(150):
        if page.evaluate("async () => (await navigator.serviceWorker?.getRegistration())?.active?.state === 'activated'"
                         " && (await caches.keys()).some(n => n.startsWith('bar-tracker-'))"):
            return
        page.wait_for_timeout(100)
    raise AssertionError("Die App liegt nach 15 s nicht offline bereit")


# ------------------------------------------------------------------ Start und Netz

def test_hereinschauen_legt_nichts_ab(adresse, handy):
    page = handy.new_page()
    page.goto(adresse.url)
    expect(knopf(page, "Los geht’s")).to_be_visible()
    page.wait_for_timeout(500)
    assert abgelegt(page) == {"einstellungen": {}, "tabellen": {}, "ablagen": [], "dienst": 0}
    # Gegenprobe: Nach „Los geht's“ sieht dieselbe Abfrage etwas
    losgehen(page, adresse.url)
    offline_bereit(page)
    da = abgelegt(page)
    assert set(da["tabellen"]) == {"orte", "karten", "abende", "buchungen"} and da["dienst"] == 1
    assert [o["name"] for o in da["tabellen"]["orte"]] == ["Zum Anker"]


def test_ein_ganzer_abend_im_flugmodus(adresse, handy, browser):
    page = handy.new_page()
    losgehen(page, adresse.url)
    offline_bereit(page)
    handy.set_offline(True)
    page.reload()                                   # startet ohne Netz
    knopf(page, "Hier starten").click()

    zum_preis(page, HELLES, "4,20")
    knopf(page, HELLES).click()
    expect(kachel(page)).to_contain_text("8,40 €")
    expect(kachel(page)).to_contain_text("2 Getränke")
    knopf(page, "Zurück").click()
    expect(kachel(page)).to_contain_text("4,20 €")
    knopf(page, "Karte").click()
    knopf(page, "Schnaps").click()
    zum_preis(page, "Kräuterschnaps 2 cl", "2,50")
    knopf(page, "Für wen?").click()
    page.get_by_label("Für wen?").fill("Bea")
    knopf(page, "Übernehmen").click()
    expect(kachel(page)).to_contain_text("6,70 €")
    expect(kachel(page)).to_contain_text("1 Getränk ")
    page.reload()                                   # mitten im Abend zu und wieder auf
    expect(kachel(page)).to_contain_text("6,70 €")

    knopf(page, "Zahlen").click()
    page.get_by_role("button", name=re.compile("^auf 7,50")).click()
    knopf(page, "Abend beenden").click()
    expect(page.get_by_role("heading", name="Gute Nacht")).to_be_visible()
    page.get_by_label("Notiz").fill("mit Bea")
    knopf(page, "Fertig").click()
    knopf(page, "Alle Abende").click()
    expect(page.get_by_role("button", name=re.compile("Heute.*mit Bea.*7,50 €"))).to_be_visible()
    page.reload()
    expect(page.get_by_role("button", name=re.compile("Heute.*mit Bea.*7,50 €"))).to_be_visible()

    # Auch die Sicherung braucht kein Netz, weder hier noch auf dem zweiten Handy
    page.goto(adresse.url + "/#/mehr/daten")
    text = sicherung_ablegen(page, "anker2026")
    ctx = browser.new_context(**HANDY)
    neu = ctx.new_page()
    neu.goto(adresse.url)
    expect(knopf(neu, "Sicherung einlesen")).to_be_visible()
    ctx.set_offline(True)
    einlesen(neu, text)
    neu.get_by_role("dialog").get_by_label("Passwort").fill("anker2026")
    knopf(neu, "Öffnen").click()
    knopf(neu, "Übernehmen").click()
    expect(neu.get_by_text("1 Abend übernommen")).to_be_visible()
    assert tabellen(neu) == tabellen(page) and len(tabellen(neu)["buchungen"]) == 2
    ctx.close()


def test_es_gehen_keine_daten_hinaus(adresse, handy):
    """Ein Abend mit Netz: Die App holt nur ihre eigenen Dateien. Nichts wird gesendet, nichts steht in einer Adresse."""
    anfragen = []
    handy.on("request", lambda r: anfragen.append((r.method, r.url, r.post_data)))
    page = handy.new_page()
    losgehen(page, adresse.url, "Geheimer Ort")
    zum_preis(page, HELLES, "4,20")
    seite(page, adresse.url, "mehr/budget")
    page.get_by_text("Promille schätzen").click()
    page.get_by_label("Gewicht in kg").fill("83")
    page.get_by_label("Je Tag").fill("30")
    seite(page, adresse.url, "zahlen")
    knopf(page, "Abend beenden").click()
    offline_bereit(page)
    seite(page, adresse.url, "mehr/info")
    knopf(page, "Suchen").click()
    page.wait_for_timeout(500)

    dateien = {f"{PFAD}/{d.relative_to(WEB_DIST).as_posix()}" for d in WEB_DIST.rglob("*") if d.is_file()} | {PFAD, PFAD + "/"}
    assert len(anfragen) > 3 and len(adresse.anfragen) > 3
    for methode, url, inhalt in anfragen:
        assert (methode, inhalt) == ("GET", None) and url.startswith((adresse.url, "blob:", "data:")), url
    # Was wirklich ankam, sieht der Dateiserver – auch das, was der Service Worker holt
    assert {m for m, _ in adresse.anfragen} == {"GET"}
    assert {p for _, p in adresse.anfragen} <= dateien


def test_die_inhaltsregeln_sperren_fremde_adressen(adresse, handy):
    page = handy.new_page()
    page.goto(adresse.url)
    versuch = "(u) => fetch(u).then(() => 'ging', () => 'gesperrt')"
    assert page.evaluate(versuch, "icon.svg") == "ging"
    # Derselbe Rechner unter anderem Namen: erreichbar, aber nicht die eigene Adresse
    assert page.evaluate(versuch, adresse.url.replace("127.0.0.1", "localhost") + "/icon.svg") == "gesperrt"


def test_lizenzen_stehen_in_der_app(adresse, handy):
    """Die MIT-Lizenz verlangt, dass ihr ganzer Text mit ausgeliefert wird. Der eigene Lizenztext liegt vollständig im Projekt."""
    page = handy.new_page()
    losgehen(page, adresse.url)
    seite(page, adresse.url, "mehr/info")
    knopf(page, "Lizenzen").click()
    expect(page.get_by_text("AGPL-3.0, ohne Gewähr")).to_be_visible()
    text = page.locator(".lizenz").first.inner_text()
    assert text.startswith("Copyright (c)") and "Svelte Contributors" in text
    expect(page.locator(".lizenz").last).to_contain_text("Volodymyr Agafonkin")            # Leaflet
    assert "Permission is hereby granted" in text and "THE SOFTWARE IS PROVIDED" in text
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    eigene = (REPO / "LICENSE").read_text(encoding="utf-8")
    assert "GNU AFFERO GENERAL PUBLIC LICENSE" in eigene and "END OF TERMS AND CONDITIONS" in eigene


def test_neue_fassung_sagt_was_neu_ist(adresse, handy):
    """Eine neue Fassung lädt sich im Hintergrund, zeigt, was sie bringt, und wechselt erst nach dem Tippen."""
    page = handy.new_page()
    losgehen(page, adresse.url)
    zum_preis(page, HELLES, "4,20")
    offline_bereit(page)
    page.reload()                                            # ab jetzt kommt die App vom Gerät
    vorher = page.evaluate("async () => await caches.keys()")
    arbeiter = (WEB_DIST / "sw.js").read_text(encoding="utf-8")
    alte = re.search(r'const FASSUNG = "(\w+)"', arbeiter).group(1)
    bisher = json.loads((WEB_DIST / "aenderungen.json").read_text(encoding="utf-8"))
    adresse.ersetzt |= {"sw.js": arbeiter.replace(alte, "neuefassung"), "aenderungen.json": json.dumps(["Zettel lassen sich teilen", *bisher])}
    seite(page, adresse.url, "mehr/info")
    adresse.anfragen.clear()
    knopf(page, "Suchen").click()
    expect(page.get_by_text("Neue Fassung ist da")).to_be_visible()
    # Geladen wird nur, was sich geändert hat; abgelegt ist trotzdem alles
    geholt = [pfad for _, pfad in adresse.anfragen]
    assert any(p.endswith("/thema.js") for p in geholt) and not [p for p in geholt if "/assets/" in p]
    alt_neu = page.evaluate("async (namen) => Promise.all(namen.map(async (n) => (await (await caches.open(n)).keys()).map((r) => r.url).sort()))", ["bar-tracker-" + alte, "bar-tracker-neuefassung"])
    assert alt_neu[0] == alt_neu[1] and any("/assets/" in u for u in alt_neu[0])
    expect(page.locator(".neu")).to_have_text("Zettel lassen sich teilen")
    assert "bar-tracker-" + alte in vorher and len(page.evaluate("async () => await caches.keys()")) == 2
    page.get_by_role("button", name=re.compile("^Neue Fassung ist da")).click()
    expect(page.get_by_text("Neue Fassung ist da")).to_have_count(0)
    for _ in range(50):
        if (da := page.evaluate("async () => await caches.keys()")) == ["bar-tracker-neuefassung"]:
            break
        page.wait_for_timeout(100)
    assert da == ["bar-tracker-neuefassung"] and len(tabellen(page)["buchungen"]) == 1


# ------------------------------------------------------------------ Abfrage vor dem ersten Start

def mit_satz(satz: str, ordner: Path) -> dict[str, str]:
    """Genau das, was beim Veröffentlichen läuft, in einer Kopie der gebauten App."""
    shutil.copytree(WEB_DIST, ordner / "dist")
    aus = subprocess.run([NODE, str(REPO / "web" / "skripte" / "zugang.ts")], cwd=ordner, env={**os.environ, "SATZ": satz}, capture_output=True, text=True)
    assert aus.returncode == 0, aus.stderr
    geaendert = {d.name: d.read_text(encoding="utf-8") for d in (ordner / "dist").iterdir()
                 if d.is_file() and d.read_bytes() != (WEB_DIST / d.name).read_bytes()}
    assert set(geaendert) == {"zugang.js", "index.html"}, "sonst wäre etwas Ungeprüftes ausgeliefert"
    return geaendert


@pytest.mark.skipif(not NODE, reason="ohne Node lässt sich der Satz nicht davorstellen")
def test_abfrage_vor_dem_ersten_start(adresse, handy, tmp_path):
    dateien = mit_satz("Über sieben Brücken, süß!", tmp_path)
    assert "sieben" not in dateien["zugang.js"].lower() and 'content="noindex"' in dateien["index.html"]
    adresse.ersetzt |= dateien
    page = handy.new_page()
    page.goto(adresse.url)
    expect(page.get_by_text("Geschlossene Beta")).to_be_visible()
    expect(knopf(page, "Los geht’s")).to_have_count(0)
    seite(page, adresse.url, "mehr/daten")                   # auch über eine Adresse kommt man nicht vorbei
    page.reload()
    page.get_by_label("Satz").fill("Über acht Brücken")
    knopf(page, "Weiter").click()
    expect(page.get_by_role("alert").filter(has_text="Das ist er nicht.")).to_be_visible()
    assert abgelegt(page) == {"einstellungen": {}, "tabellen": {}, "ablagen": [], "dienst": 0}
    page.get_by_label("Satz").fill(" ueber SIEBEN brücken süss ")
    page.keyboard.press("Enter")
    knopf(page, "Los geht’s").click()
    expect(knopf(page, "Ort anlegen")).to_be_visible()
    offline_bereit(page)
    # Danach nie wieder, auch ohne Netz
    handy.set_offline(True)
    page.goto(adresse.url + "/")
    expect(knopf(page, "Ort anlegen")).to_be_visible()


# ------------------------------------------------------------------ Startseite

def orte_anlegen(page: Page, *orte: tuple[str, str]) -> None:
    """Orte mit Motiv, in dieser Reihenfolge auf der Startseite."""
    page.evaluate("""async (orte) => {
        const d = await new Promise((ok) => { indexedDB.open('bar-tracker').onsuccess = (e) => ok(e.target.result); });
        const t = d.transaction('orte', 'readwrite');
        orte.forEach(([name, motiv], i) => t.objectStore('orte').put({ id: 'ort' + i, name, motiv, entfernt: false, geaendert: `2026-01-${20 - i}T10:00:00.000Z` }));
        await new Promise((ok) => { t.oncomplete = ok; });
        d.close(); }""", [list(o) for o in orte])
    page.reload()


def startseite(page: Page, url: str, *orte: tuple[str, str]) -> None:
    page.goto(url)
    knopf(page, "Los geht’s").click()
    expect(knopf(page, "Ort anlegen")).to_be_visible()
    orte_anlegen(page, *orte)


def test_startseite_blaettern_und_starten(adresse, handy):
    page = handy.new_page()
    startseite(page, adresse.url, ("Zum Anker", "kneipe"), ("Zur Laterne", "pub"))
    sichtbar = page.locator(".ok.an")
    expect(sichtbar.get_by_role("heading")).to_have_text("Zum Anker")
    # Ein Tipp aufs Bild startet keinen Abend, er öffnet nur „Umsehen“
    sichtbar.click(position={"x": 195, "y": 300})
    expect(page.get_by_role("dialog", name="Umsehen")).to_be_visible()
    knopf(page, "Zurück zur Karte").click()
    expect(page.get_by_role("dialog", name="Umsehen")).to_have_count(0)
    expect(page.get_by_role("heading", name="Wo bist du heute?")).to_be_visible()
    knopf(page, "Zur Laterne").click()
    expect(sichtbar.get_by_role("heading")).to_have_text("Zur Laterne")
    expect(knopf(page, "Umsehen")).to_be_visible()
    knopf(page, "Neuer Ort").click()
    expect(knopf(page, "Ort anlegen")).to_be_visible()
    knopf(page, "Zur Laterne").click()
    expect(knopf(page, "Umsehen")).to_be_visible()
    knopf(page, "Hier starten").click()
    zum_preis(page, HELLES, "4,20")
    # Läuft ein Abend, liegt sein Ort oben
    seite(page, adresse.url, "ort")
    expect(sichtbar.get_by_role("heading")).to_have_text("Zur Laterne")
    expect(knopf(page, "Weiter buchen")).to_be_visible()
    expect(page.get_by_role("button", name=re.compile("^Dein Abend läuft.*Zur Laterne · 4,20 €"))).to_be_visible()
    expect(knopf(page, "Ohne Ort buchen")).to_have_count(0)
    knopf(page, "Zum Anker").click()
    knopf(page, "Hierher wechseln").click()
    expect(page.get_by_role("heading", name="Weiter in Zum Anker")).to_be_visible()
    knopf(page, "Dort lassen").click()
    expect(kachel(page)).to_contain_text("4,20 €")
    expect(page.get_by_text("Zum Anker").first).to_be_visible()


def test_nur_das_sichtbare_bild_bewegt_sich(adresse, handy):
    page = handy.new_page()
    startseite(page, adresse.url, ("Zum Anker", "kneipe"), ("Zur Laterne", "pub"))
    laeuft = """(e) => e.getAnimations({ subtree: true }).filter((a) => a.playState === 'running' && !(a.timeline instanceof (window.ViewTimeline ?? class {}))).length"""
    expect(page.locator(".ok.an")).to_have_count(1)
    assert page.locator(".ok").nth(0).evaluate(laeuft) > 0
    assert page.locator(".ok").nth(1).evaluate(laeuft) == 0
    seite(page, adresse.url, "mehr/aussehen")
    page.get_by_label("Bewegung").set_checked(not page.get_by_label("Bewegung").is_checked())
    seite(page, adresse.url, "ort")
    expect(page.locator(".ok.an")).to_have_count(1)
    assert page.locator(".ok").nth(0).evaluate(laeuft) == 0


def test_motiv_lage_und_blickrichtung(adresse, handy):
    handy.grant_permissions(["geolocation"])
    handy.set_geolocation({"latitude": 52.51627, "longitude": 13.3777})
    page = handy.new_page()
    losgehen(page, adresse.url)
    zum_preis(page, HELLES, "4,20")
    ort = lambda: abgelegt(page)["tabellen"]["orte"][0]
    assert ort()["motiv"] == "kneipe" and "lage" not in ort()
    seite(page, adresse.url, f"mehr/ort/{ort()['id']}")
    page.get_by_role("button", name=re.compile("^Motiv")).click()
    knopf(page, "Pub").click()
    knopf(page, "Fertig").click()
    expect(page.get_by_role("button", name=re.compile("^Motiv.*Pub"))).to_be_visible()

    def lage(text: str) -> None:
        page.get_by_role("button", name=re.compile("^Lage")).click()
        knopf(page, "Koordinaten").click()
        page.get_by_label("Koordinaten oder Kartenlink").fill(text)
        knopf(page, "Übernehmen").click()
    lage("https://maps.app.goo.gl/AbCdEf")
    expect(page.get_by_role("alert").filter(has_text="Der kurze Link enthält keine Lage")).to_be_visible()
    page.keyboard.press("Escape")
    lage("https://www.google.com/maps/@-33.92487,18.42406,3a,75y,210.5h,90t/data=x")
    expect(page.get_by_text("rund um 33,9° Süd, 18,4° Ost, Blick nach Südwesten")).to_be_visible()
    # Genauer als rund 10 km steht es nirgends
    assert ort()["lage"] == [-33.9, 18.4] and "33.92" not in json.dumps(abgelegt(page))
    page.get_by_role("button", name=re.compile("^Lage")).click()
    knopf(page, "Hier bin ich gerade").click()
    expect(page.get_by_text("rund um 52,5° Nord, 13,4° Ost")).to_be_visible()
    knopf(page, "Übernehmen").click()
    expect(page.get_by_role("button", name=re.compile("^Lage.*52,5° Nord"))).to_be_visible()
    assert ort()["lage"] == [52.5, 13.4] and "52.51" not in json.dumps(abgelegt(page))

    # War man dort, bleibt nach dem Entfernen nur der Name, nicht die Lage
    seite(page, adresse.url, "zahlen")
    knopf(page, "Abend beenden").click()
    seite(page, adresse.url, f"mehr/ort/{ort()['id']}")
    page.get_by_role("button", name=re.compile("^Ort entfernen")).click()
    halten(page, "Ort entfernen")
    expect(page.get_by_text("Zum Anker entfernt")).to_be_visible()
    assert set(ort()) == {"id", "name", "entfernt", "geaendert"}


def test_umsehen_findet_sternbilder_auch_offline(adresse, handy):
    page = handy.new_page()
    page.emulate_media(reduced_motion="reduce")       # ohne Kamerafahrt, dann zeichnet die App nur bei Bedarf
    page.clock.install(time="2026-12-27T22:00:00")
    startseite(page, adresse.url, ("Zur Laterne", "pub"))
    offline_bereit(page)
    handy.set_offline(True)
    page.reload()
    expect(knopf(page, "Umsehen")).to_be_visible()
    page.locator(".ok.an").click(position={"x": 195, "y": 300})
    fenster = page.get_by_role("dialog", name="Umsehen")
    expect(fenster.get_by_text("0 von 30 gefunden")).to_be_visible(timeout=15000)
    # Den Himmel abtippen, bis ein Stern dabei ist
    for y in range(90, 420, 24):
        for x in range(20, 380, 24):
            page.mouse.click(x, y)
            if fenster.locator("#legende h3").inner_text():
                break
        else:
            continue
        break
    expect(fenster.get_by_text("Neu gefunden · 1 von 30")).to_be_visible()
    name = fenster.locator("#lname").inner_text()
    # Gemerkt wird nur der Name: kein Ort, keine Zeit
    assert json.loads(abgelegt(page)["einstellungen"]["bar-tracker.sternbilder"]) == [name]
    fenster.locator("#lzu").click()
    knopf(page, "Zurück zur Karte").click()
    expect(fenster).to_have_count(0)
    expect(knopf(page, "Hier starten")).to_be_visible()
    # Auch die Zurück-Taste schließt nur das Fenster
    knopf(page, "Umsehen").click()
    expect(fenster.get_by_text("1 von 30 gefunden")).to_be_visible(timeout=15000)
    page.go_back()
    expect(fenster).to_have_count(0)
    expect(knopf(page, "Hier starten")).to_be_visible()


# ------------------------------------------------------------------ Sicherung

# Ein Teilen-Menü wie auf dem Handy: Es merkt sich, was es bekommen hat, und nimmt nur an, was gerade getippt wurde
TEILEN = """() => { window.geteilt = [];
    navigator.canShare = (d) => !!d?.files?.every((f) => f.name.endsWith('.txt') && f.type === 'text/plain');
    navigator.share = async (d) => { if (!navigator.userActivation.isActive) throw new DOMException('', 'NotAllowedError');
        if (window.abbrechen) throw new DOMException('', 'AbortError');
        window.geteilt.push({ name: d.files[0].name, text: await d.files[0].text() }); }; }"""


def sicherung_ablegen(page: Page, passwort: str | None = None) -> str:
    """Speichern bis zur Datei; beim ersten Mal mit der Frage nach dem Passwort. Gibt den Inhalt zurück."""
    knopf(page, "Sicherung speichern").click()
    if page.get_by_role("dialog").get_by_label("Passwort").count():
        if passwort:
            page.get_by_role("dialog").get_by_label("Passwort").fill(passwort)
        knopf(page, "Mit Passwort speichern" if passwort else "Ohne Passwort speichern").click()
    with page.expect_download() as d:
        knopf(page, "Auf diesem Handy ablegen").click()
    assert re.fullmatch(r"barround-sicherung-\d{4}-\d\d-\d\d\.txt", d.value.suggested_filename)
    return Path(d.value.path()).read_text(encoding="utf-8")


def einlesen(page: Page, inhalt: str, name: str = "sicherung.txt") -> None:
    page.get_by_label("Sicherungsdatei").set_input_files({"name": name, "mimeType": "text/plain", "buffer": inhalt.encode()})


def tabellen(page: Page) -> dict:
    return {t: sorted(z, key=lambda x: x["id"]) for t, z in abgelegt(page)["tabellen"].items()}


def test_sicherung_bringt_alles_auf_ein_neues_handy(adresse, handy, browser):
    alt = handy.new_page()
    losgehen(alt, adresse.url, uhr=ABENDS)
    zum_preis(alt, HELLES, "4,20")
    seite(alt, adresse.url, "mehr/budget")
    alt.get_by_label("Promille schätzen").check()
    alt.get_by_label("Gewicht in kg").fill("83")
    alt.get_by_label("Gewicht in kg").blur()
    seite(alt, adresse.url, "mehr/daten")
    expect(alt.get_by_text("Noch keine")).to_be_visible()
    knopf(alt, "Sicherung speichern").click()
    alt.get_by_role("dialog").get_by_label("Passwort").fill("kurz")
    knopf(alt, "Mit Passwort speichern").click()
    expect(alt.get_by_text("Mindestens 8 Zeichen.")).to_be_visible()
    alt.keyboard.press("Escape")
    text = sicherung_ablegen(alt, "anker2026")
    expect(alt.get_by_text("heute, nur auf diesem Handy")).to_be_visible()
    assert "Helles" not in text and "Anker" not in text and "anker2026" not in text

    ctx = browser.new_context(**HANDY)
    fehler: list[str] = []
    ctx.on("weberror", lambda e: fehler.append(str(e.error)))
    neu = ctx.new_page()
    neu.clock.install(time="2026-11-27T21:10:00")     # später als das alte: Sonst entscheidet das Tempo des Rechners, welcher Stand der neuere ist
    neu.goto(adresse.url)
    expect(knopf(neu, "Sicherung einlesen")).to_be_visible()
    einlesen(neu, "hallo")
    expect(neu.get_by_text("Das ist keine Sicherung dieser App.")).to_be_visible()
    knopf(neu, "Schließen").click()
    einlesen(neu, text)
    feld = neu.get_by_role("dialog").get_by_label("Passwort")
    feld.fill("falsch2026")
    knopf(neu, "Öffnen").click()
    expect(neu.get_by_text("Das Passwort passt nicht, oder die Datei ist beschädigt.")).to_be_visible()
    # Bis hierher liegt auf dem neuen Handy nichts
    assert abgelegt(neu) == {"einstellungen": {}, "tabellen": {}, "ablagen": [], "dienst": 0}
    feld.fill("anker2026")
    knopf(neu, "Öffnen").click()
    dialog = neu.get_by_role("dialog")
    for zeile in ("1 Abend", "1 Ort", "Gewicht"):
        expect(dialog.get_by_text(zeile, exact=True)).to_be_visible()
    knopf(neu, "Übernehmen").click()
    # Der Abend lief noch: Es geht genau dort weiter
    expect(kachel(neu)).to_contain_text("4,20 €")
    assert tabellen(neu) == tabellen(alt)
    assert json.loads(abgelegt(neu)["einstellungen"]["bar-tracker.promille"])["gewicht"] == 83
    neu.reload()
    expect(kachel(neu)).to_contain_text("4,20 €")

    # Und zurück: ein Getränk mehr, dasselbe Passwort, nichts doppelt
    knopf(neu, HELLES).click()
    seite(neu, adresse.url, "mehr/daten")
    expect(neu.get_by_text("auf diesem Handy gemerkt")).to_be_visible()
    text = sicherung_ablegen(neu)
    einlesen(alt, text)
    expect(alt.get_by_role("dialog").get_by_text("1 Abend ist anders")).to_be_visible()
    expect(alt.get_by_role("dialog").get_by_text("bleiben wie auf diesem Handy")).to_be_visible()
    knopf(alt, "Übernehmen").click()
    expect(alt.get_by_text("1 Abend übernommen")).to_be_visible()
    assert tabellen(alt) == tabellen(neu) and len(tabellen(alt)["buchungen"]) == 2
    ctx.close()
    assert fehler == []


def test_geloeschtes_kommt_nur_auf_wunsch_zurueck(adresse, handy):
    page = handy.new_page()
    losgehen(page, adresse.url, uhr=ABENDS)
    zum_preis(page, HELLES, "4,20")
    seite(page, adresse.url, "zahlen")
    knopf(page, "Abend beenden").click()
    # Auch von hier aus geht es, und danach fehlt nichts mehr
    knopf(page, "Sichern").click()
    knopf(page, "Ohne Passwort speichern").click()
    with page.expect_download() as d:
        knopf(page, "Auf diesem Handy ablegen").click()
    text = Path(d.value.path()).read_text(encoding="utf-8")
    assert "Helles" in text
    page.get_by_label("Notiz").fill("später")
    expect(page.get_by_text("heute, nur auf diesem Handy · 1 Abend fehlt")).to_be_visible()

    def loeschen() -> None:
        seite(page, adresse.url, "rueckblick/abende")
        page.get_by_role("button", name=re.compile("Zum Anker")).click()
        halten(page, "Abend löschen")
        expect(page.get_by_role("button", name=re.compile("Zum Anker"))).to_have_count(0)
    loeschen()
    da = abgelegt(page)
    assert da["tabellen"]["abende"] == [] and da["tabellen"]["buchungen"] == []
    # Gemerkt ist nur, dass es den Abend gab: Kennung und Zeitpunkt
    [(kennung, wann)] = json.loads(da["einstellungen"]["bar-tracker.geloescht"]).items()
    assert re.fullmatch(r"[0-9a-f-]{36}", kennung) and wann.startswith("2026-11-27")

    seite(page, adresse.url, "mehr/daten")
    einlesen(page, text)
    dialog = page.get_by_role("dialog")
    expect(dialog.get_by_text("Fr, 27. November · Zum Anker")).to_be_visible()
    knopf(page, "Übernehmen").click()
    expect(page.get_by_text("Übernommen")).to_be_visible()
    assert abgelegt(page)["tabellen"]["abende"] == []
    einlesen(page, text)
    dialog.get_by_label("Gelöschtes zurückholen").check()
    knopf(page, "Übernehmen").click()
    expect(page.get_by_text("1 Abend übernommen")).to_be_visible()
    da = abgelegt(page)
    assert [a["id"] for a in da["tabellen"]["abende"]] == [kennung] and da["einstellungen"]["bar-tracker.geloescht"] == "{}"

    # Was in keiner Datei stehen kann, hinterlässt beim Löschen keine Spur
    page.clock.fast_forward(60_000)
    seite(page, adresse.url, "heute")
    page.get_by_role("button", name="Hier starten").click()
    knopf(page, HELLES).click()
    knopf(page, "Zurück").click()
    page.wait_for_timeout(200)
    assert abgelegt(page)["einstellungen"]["bar-tracker.geloescht"] == "{}"


def test_roter_punkt_nach_dreissig_tagen(adresse, handy):
    page = handy.new_page()
    losgehen(page, adresse.url, uhr=ABENDS)                       # 27. November
    zum_preis(page, HELLES, "4,20")

    def punkte(tag: str, weg: str) -> int:
        page.clock.set_system_time(f"{tag}T12:00:00")
        seite(page, adresse.url, weg)
        page.reload()
        expect(page.get_by_role("button", name=re.compile("^Mehr"))).to_be_visible()
        return page.get_by_role("img", name="Sicherung fällig").count()
    # Noch nie gesichert: Es zählt die älteste Buchung. In der Leiste und an der Zeile
    assert (punkte("2026-12-27", "mehr"), punkte("2026-12-28", "mehr"), punkte("2026-12-28", "mehr/daten")) == (0, 2, 2)
    sicherung_ablegen(page)
    expect(page.get_by_role("img", name="Sicherung fällig")).to_have_count(0)
    # Alt, aber es fehlt nichts: kein Punkt
    assert punkte("2027-02-15", "mehr/daten") == 0
    seite(page, adresse.url, "rueckblick/abende")
    page.get_by_role("button", name=re.compile("Zum Anker")).click()
    page.get_by_label("Notiz").fill("später")
    page.wait_for_timeout(200)
    assert punkte("2027-02-15", "mehr/daten") == 2
    expect(page.get_by_text("1 Abend fehlt")).to_be_visible()


def test_weitergeben_ueber_das_teilen_menue(adresse, handy):
    page = handy.new_page()
    page.add_init_script(f"({TEILEN})()")
    losgehen(page, adresse.url)
    zum_preis(page, HELLES, "4,20")
    seite(page, adresse.url, "mehr/daten")
    knopf(page, "Sicherung speichern").click()
    page.get_by_role("dialog").get_by_label("Passwort").fill("anker2026")
    knopf(page, "Mit Passwort speichern").click()
    page.evaluate("() => { window.abbrechen = true; }")
    knopf(page, "Weitergeben").click()
    page.wait_for_timeout(200)
    assert "zeit" not in json.loads(abgelegt(page)["einstellungen"]["bar-tracker.sicherung"]) or not json.loads(abgelegt(page)["einstellungen"]["bar-tracker.sicherung"])["zeit"]
    page.evaluate("() => { window.abbrechen = false; }")
    knopf(page, "Weitergeben").click()
    expect(page.get_by_text("Sicherung weitergegeben")).to_be_visible()
    [datei] = page.evaluate("() => window.geteilt")
    assert datei["name"].endswith(".txt") and json.loads(datei["text"])["schutz"]["runden"] >= 600_000
    seite(page, adresse.url, "mehr")
    expect(page.get_by_role("button", name=re.compile("^Meine Daten.*Sicherung heute$"))).to_be_visible()


def test_karte_ueber_das_teilen_menue(adresse, handy):
    page = handy.new_page()
    page.add_init_script(f"({TEILEN})()")
    losgehen(page, adresse.url)
    zum_preis(page, HELLES, "4,20")
    seite(page, adresse.url, "mehr/orte")
    page.get_by_role("button", name=re.compile("^Zum Anker")).click()
    page.get_by_role("button", name=re.compile("^Karte weitergeben")).click()
    knopf(page, "Weitergeben").click()
    expect(page.get_by_role("dialog")).to_have_count(0)
    [datei] = page.evaluate("() => window.geteilt")
    assert datei["name"].startswith("zum-anker-karte-") and datei["name"].endswith(".txt")
    assert json.loads(datei["text"])["menu"]["drinks"][0]["sizes"][1]["price"] == 4.2


def test_einlesen_in_vollen_speicher_aendert_nichts(adresse, handy, browser):
    page = handy.new_page()
    losgehen(page, adresse.url)
    zum_preis(page, HELLES, "4,20")
    seite(page, adresse.url, "mehr/daten")
    text = sicherung_ablegen(page)
    ctx = browser.new_context(**HANDY)
    neu = ctx.new_page()
    neu.goto(adresse.url)
    neu.evaluate("""() => { const put = IDBObjectStore.prototype.put; let n = 0;
        IDBObjectStore.prototype.put = function (...x) { if (++n > 2 && !window.platz) throw new DOMException('voll', 'QuotaExceededError'); return put.apply(this, x); }; }""")
    einlesen(neu, text)
    knopf(neu, "Übernehmen").click()
    expect(neu.get_by_text("Dieses Handy nimmt nichts an. Es ist alles wie vorher.")).to_be_visible()
    da = abgelegt(neu)
    assert (da["einstellungen"], da["tabellen"]) == ({}, {})
    neu.evaluate("() => { window.platz = true; }")
    knopf(neu, "Übernehmen").click()
    expect(kachel(neu)).to_contain_text("4,20 €")
    ctx.close()


def test_vor_dem_loeschen_sichern(adresse, handy):
    page = handy.new_page()
    losgehen(page, adresse.url)
    zum_preis(page, HELLES, "4,20")
    seite(page, adresse.url, "mehr/daten")
    page.get_by_role("button", name=re.compile("^Alles löschen")).click()
    knopf(page, "Vorher sichern").click()
    knopf(page, "Ohne Passwort speichern").click()
    with page.expect_download():
        knopf(page, "Auf diesem Handy ablegen").click()
    expect(page.get_by_role("heading", name="Alles löschen?")).to_be_visible()
    halten(page, "Alles löschen")
    expect(knopf(page, "Los geht’s")).to_be_visible()
    da = abgelegt(page)
    assert (da["einstellungen"], da["tabellen"]) == ({}, {})


IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1"


@pytest.mark.parametrize("home", [False, True])
def test_iphone_zuerst_auf_den_home_bildschirm(adresse, browser, home):
    ctx = browser.new_context(**HANDY, user_agent=IPHONE)
    page = ctx.new_page()
    if home:
        page.add_init_script("Object.defineProperty(navigator, 'standalone', { value: true })")
    page.goto(adresse.url)
    if home:
        expect(knopf(page, "Los geht’s")).to_be_visible()
        expect(knopf(page, "Trotzdem hier weiter")).to_have_count(0)
    else:
        expect(page.get_by_role("heading", name="Zuerst auf den Home-Bildschirm")).to_be_visible()
        assert abgelegt(page) == {"einstellungen": {}, "tabellen": {}, "ablagen": [], "dienst": 0}
        knopf(page, "Trotzdem hier weiter").click()
        expect(knopf(page, "Sicherung einlesen")).to_be_visible()
    ctx.close()


# ------------------------------------------------------------------ Der Abend

def test_weiterziehen_laesst_das_trinkgeld_beim_ersten_ort(adresse, handy):
    page = handy.new_page()
    losgehen(page, adresse.url, uhr=ABENDS)
    zum_preis(page, HELLES, "4,20")
    knopf(page, "Zahlen").click()
    knopf(page, "Anders").click()
    page.get_by_label("Betrag in €").fill("0,80")
    knopf(page, "Übernehmen").click()
    knopf(page, "Weiterziehen").click()
    neuer_ort(page, "Zur Laterne")
    expect(kachel(page)).to_contain_text("5,00 €")
    expect(page.get_by_role("button", name=re.compile("Zum Anker.*bezahlt.*5,00 €"))).to_be_visible()
    # Dieselbe Karte, anderer Ort: Dort ist der Preis noch unbekannt
    zum_preis(page, "Radler 0,5 l buchen", "4")
    knopf(page, "Zahlen").click()
    expect(page.get_by_text("Ganzer Abend")).to_be_visible()
    expect(page.locator(".ganz")).to_contain_text("9,00 €")
    # Trinkgeld gewählt, dann doch weitergebucht: Es fällt wieder weg, das vom ersten Ort bleibt
    page.get_by_role("button", name=re.compile("^auf 4,50")).click()
    expect(page.locator(".ganz")).to_contain_text("9,50 €")
    knopf(page, "Weiter buchen").click()
    expect(kachel(page)).to_contain_text("9,00 €")


def test_ort_wechseln_fragt_einmal_wohin_das_gebuchte_gehoert(adresse, handy):
    page = handy.new_page()
    losgehen(page, adresse.url, None)
    zum_preis(page, HELLES, "4")
    page.get_by_role("button", name="Ohne Ort", exact=True).click()
    neuer_ort(page, "Zum Anker")
    expect(page.get_by_text("1 Getränk ist ohne Ort gebucht.")).to_be_visible()
    knopf(page, "Hierher verschieben").click()
    expect(page.get_by_text("Vorher")).to_have_count(0)
    expect(knopf(page, HELLES)).to_contain_text("4,00 €")
    page.reload()
    assert len({b["ort_id"] for b in abgelegt(page)["tabellen"]["buchungen"]}) == 1


def test_eintrag_aendern_und_loeschen(adresse, handy):
    page = handy.new_page()
    losgehen(page, adresse.url, uhr=ABENDS)
    zum_preis(page, HELLES, "4,20")
    knopf(page, HELLES).click()
    kachel(page).click()
    page.get_by_role("button", name=re.compile("2 × Helles vom Fass")).click()
    knopf(page, "Eins weniger").click()
    page.get_by_label("Uhrzeit").fill("20:15")
    page.get_by_label("Preis je Stück in €").fill("4,60")
    knopf(page, "Speichern").click()
    expect(page.get_by_role("button", name=re.compile("20:15.*Helles vom Fass.*4,60 €"))).to_be_visible()
    # Eine Uhrzeit, die erst kommt, geht nicht
    page.get_by_role("button", name=re.compile("20:15.*Helles")).click()
    page.get_by_label("Uhrzeit").fill("22:30")
    knopf(page, "Speichern").click()
    expect(page.get_by_text("Diese Uhrzeit kommt erst noch.")).to_be_visible()
    page.keyboard.press("Escape")
    knopf(page, "Fertig").click()
    expect(kachel(page)).to_contain_text("4,60 €")

    # Beenden, im Rückblick löschen: Auf dem Gerät bleibt nichts davon
    knopf(page, "Zahlen").click()
    knopf(page, "Abend beenden").click()
    knopf(page, "Fertig").click()
    knopf(page, "Alle Abende").click()
    page.get_by_role("button", name=re.compile("Heute.*4,60 €")).click()
    assert len(abgelegt(page)["tabellen"]["buchungen"]) == 1
    page.clock.resume()
    halten(page, "Abend löschen")
    expect(page.get_by_text("Noch keine Abende")).to_be_visible()
    da = abgelegt(page)["tabellen"]
    assert (da["abende"], da["buchungen"]) == ([], [])


def test_abend_nachtragen(adresse, handy):
    page = handy.new_page()
    losgehen(page, adresse.url, uhr=ABENDS)
    seite(page, adresse.url, "rueckblick")
    knopf(page, "Abend nachtragen").click()
    page.get_by_label("Beginn").fill("01:30")            # gehört zur Nacht nach dem 26.
    knopf(page, "Weiter").click()
    # Ohne Getränk bleibt nichts zurück
    assert abgelegt(page)["tabellen"]["abende"] == []
    knopf(page, "Pils 0,5 l").click()
    page.get_by_label("Preis je Stück in €").fill("3,90")
    knopf(page, "Speichern").click()
    expect(page.get_by_text("1:30", exact=True)).to_be_visible()
    knopf(page, "Zurück").click()
    expect(page.get_by_role("heading", name="Alle Abende")).to_be_visible()
    expect(page.get_by_role("button", name=re.compile("26. November.*Zum Anker.*3,90 €"))).to_be_visible()


def test_ein_vergessener_abend_endet_von_selbst(adresse, handy):
    page = handy.new_page()
    losgehen(page, adresse.url, uhr=ABENDS)
    zum_preis(page, HELLES, "4,20")
    page.clock.run_for("03:30:00")
    expect(kachel(page)).to_be_visible()
    page.clock.run_for("00:31:00")
    # Bis 8 Uhr lässt er sich wieder öffnen
    page.get_by_role("button", name=re.compile("Abend wieder öffnen")).click()
    expect(kachel(page)).to_contain_text("4,20 €")


def test_budget_und_promille(adresse, handy):
    page = handy.new_page()
    losgehen(page, adresse.url, uhr=ABENDS)
    seite(page, adresse.url, "mehr/budget")
    page.get_by_label("Je Tag").fill("10")
    page.get_by_label("Je Monat").fill("8")
    page.get_by_text("Promille schätzen").click()
    page.get_by_label("Gewicht in kg").fill("80")
    page.get_by_label("Gewicht in kg").blur()
    seite(page, adresse.url, "heute")
    zum_preis(page, HELLES, "4,20")
    expect(kachel(page)).to_contain_text("Monatsbudget")          # das mit dem kleinsten Rest
    expect(kachel(page)).to_contain_text("noch 3,80 €")
    knopf(page, HELLES).click()
    expect(kachel(page)).to_contain_text("0,40 € drüber")
    page.clock.run_for("00:45:00")
    expect(kachel(page)).to_contain_text(re.compile(r"0,[3-9]\s‰ geschätzt"))
    kachel(page).click()
    expect(page.get_by_text("Nie zum Fahren verwenden.")).to_be_visible()
    # Das Gewicht steht nur in den Einstellungen, nicht am Abend
    da = abgelegt(page)
    assert "80" in da["einstellungen"]["bar-tracker.promille"] and "gewicht" not in str(da["tabellen"])


# ------------------------------------------------------------------ Orte und Karten

def test_karte_aendern_und_ort_entfernen(adresse, handy):
    page = handy.new_page()
    losgehen(page, adresse.url, uhr=ABENDS)
    zum_preis(page, HELLES, "4,20")
    seite(page, adresse.url, "mehr/orte")
    page.get_by_role("button", name=re.compile("^Zum Anker")).click()
    page.get_by_role("button", name=re.compile("^Ort entfernen")).click()
    expect(page.get_by_text("Der Abend dort läuft noch. Danach geht es.")).to_be_visible()
    knopf(page, "Fertig").click()
    page.get_by_role("button", name=re.compile("^Karte ändern")).click()
    preisfeld(page, "Pils 0,3 l").fill("2,80")
    knopf(page, "Fertig").click()
    page.get_by_role("button", name=re.compile("^Ort umbenennen")).click()
    page.get_by_label("Name").fill("Zur Boje")
    knopf(page, "Umbenennen").click()
    seite(page, adresse.url, "karte")
    expect(knopf(page, "Pils 0,3 l")).to_contain_text("2,80 €")

    seite(page, adresse.url, "zahlen")
    knopf(page, "Abend beenden").click()
    seite(page, adresse.url, "mehr/orte")
    page.get_by_role("button", name=re.compile("^Zur Boje")).click()
    page.get_by_role("button", name=re.compile("^Ort entfernen")).click()
    page.clock.resume()
    halten(page, "Ort entfernen")
    expect(page.get_by_role("button", name=re.compile("^Zur Boje"))).to_have_count(0)
    assert abgelegt(page)["tabellen"]["karten"] == []
    # Der Abend behält seinen Ort
    seite(page, adresse.url, "rueckblick/abende")
    expect(page.get_by_role("button", name=re.compile("Zur Boje.*4,20 €"))).to_be_visible()


def test_die_karte_selbst_ist_das_formular(adresse, handy):
    page = handy.new_page()
    losgehen(page, adresse.url, uhr=ABENDS)
    zum_preis(page, HELLES, "4,20")
    knopf(page, "Mehr").click()
    knopf(page, "Bearbeiten").click()                # läuft ein Abend, ist gleich seine Karte da
    expect(page.get_by_role("heading", name="Karte ändern")).to_be_visible()

    feld = preisfeld(page, "Helles vom Fass 0,5 l")
    feld.fill("viel")
    feld.press("Enter")
    expect(page.get_by_text("Das ist kein Preis")).to_be_visible()
    feld.fill("4,5")
    feld.press("Enter")
    expect(preisfeld(page, "Helles vom Fass 1 l")).to_be_focused()       # „Weiter“ springt zum nächsten Preis
    expect(feld).to_have_value(re.compile("^4,50"))
    # Schon gespeichert, nicht erst mit „Fertig“
    karte = abgelegt(page)["tabellen"]["karten"]
    assert [g["price"] for d in karte[0]["daten"]["drinks"] if d["id"] == "helles" for g in d["sizes"]] == [None, 4.5, None]

    page.get_by_role("button", name=re.compile("^Helles vom Fass")).click()
    page.get_by_label("Name").fill("Helles")
    page.get_by_label("Name").press("Enter")
    page.get_by_role("button", name=re.compile("^Kellerbier")).click()
    knopf(page, "Nicht mehr auf der Karte").click()
    expect(knopf(page, "3 Änderungen")).to_be_visible()
    knopf(page, "Rückgängig").click()                # das Kellerbier ist wieder da
    expect(page.get_by_role("button", name=re.compile("^Kellerbier"))).to_be_visible()

    page.get_by_label("Auf der Karte suchen").fill("Federweißer")
    knopf(page, "„Federweißer“ hinzufügen").click()
    knopf(page, "Weiter").click()
    knopf(page, "+ 0,5 l").click()
    preisfeld(page, "Federweißer 0,5 l").fill("5")
    knopf(page, "Wein").last.click()                 # füllt die fehlenden Vol.-%
    expect(page.get_by_label("Vol.-%")).to_have_value("12")

    knopf(page, "Fertig").click()
    expect(page.get_by_role("heading", name="Heute schon gebucht")).to_be_visible()
    knopf(page, "Heute mitändern").click()
    expect(kachel(page)).to_contain_text("4,50 €")
    knopf(page, "Helles 0,5 l buchen").click()       # der neue Name gilt auch für schon Gebuchtes
    expect(kachel(page)).to_contain_text("9,00 €")
    page.reload()
    knopf(page, "Karte").click()
    page.get_by_label("Getränk suchen").fill("feder")
    expect(knopf(page, "Federweißer 0,5 l")).to_contain_text("5,00 €")


def test_karte_ueber_einen_link(adresse, handy):
    """Geholt wird erst nach dem Tippen, nur bei den erlaubten Anbietern, ohne Cookies und ohne die Seite zu verraten."""
    page = handy.new_page()
    losgehen(page, adresse.url)
    karte = {"format": "roundbook-karte", "ort": "Zur Laterne", "valid_from": "2026-11-01", "label": "", "menu": {"version": 2, "currency": "EUR",
             "categories": [{"id": "bier", "name": "Bier"}], "drinks": [{"id": "pils", "name": "Pils", "category": "bier", "sizes": [{"label": "0,5 l", "l": 0.5, "price": 3.9}]}]}}
    geholt, antwort = [], {"status": 404, "body": ""}

    def liefern(route):
        geholt.append((route.request.url, route.request.headers))
        route.fulfill(headers={"Access-Control-Allow-Origin": "*"}, content_type="text/plain", **antwort)
    handy.route(re.compile("^https:"), liefern)

    seite(page, adresse.url, "mehr/orte")
    knopf(page, "Karte einlesen").click()
    feld = page.get_by_label("Oder Link")

    def laden(link: str) -> None:
        feld.fill(link)
        knopf(page, "Link laden").click()
    laden("https://drive.google.com/file/d/abc/view")
    expect(page.get_by_text("Google Drive gibt Dateien nicht heraus. Als Google-Dokument geht es.")).to_be_visible()
    laden("https://karten.beispiel.test/karte.json")
    expect(page.get_by_text("Es gehen Links von Dropbox, GitHub und Google-Dokumenten.")).to_be_visible()
    assert geholt == []
    ziel = "https://www.dropbox.com/scl/fi/abc/karte.txt?rlkey=xyz&dl=0"
    laden(ziel)
    expect(page.get_by_text("Unter dem Link liegt keine freigegebene Karte.")).to_be_visible()
    antwort |= {"status": 200, "body": "<!doctype html><title>Anmelden</title>"}
    laden(ziel)
    expect(knopf(page, "Link laden")).to_be_enabled()
    expect(page.get_by_text("Unter dem Link liegt keine freigegebene Karte.")).to_be_visible()
    antwort["body"] = "\ufeff" + json.dumps(karte)
    laden(ziel)
    expect(page.get_by_role("heading", name="Zur Laterne")).to_be_visible()
    knopf(page, "Übernehmen").click()
    expect(page.get_by_role("heading", name="Zur Laterne")).to_be_visible()
    assert {u for u, _ in geholt} == {"https://dl.dropboxusercontent.com/scl/fi/abc/karte.txt?rlkey=xyz"} and len(geholt) == 3
    assert all("referer" not in k and "cookie" not in k for _, k in geholt)
    assert "dropbox" not in json.dumps(abgelegt(page))
    # Die Inhaltsregeln: alles andere bleibt gesperrt
    assert page.evaluate("() => fetch('https://karten.beispiel.test/').then(() => 'ging', () => 'gesperrt')") == "gesperrt"


def test_ein_neues_blatt_ueberlebt_das_schliessen_des_alten(adresse, handy):
    """Der Browser meldet das Schließen verspätet. Ist bis dahin schon das nächste Blatt offen, darf die Meldung es nicht mitnehmen."""
    page = handy.new_page()
    page.goto(adresse.url)
    einlesen(page, "hallo")
    blatt = page.get_by_role("dialog")
    expect(blatt.get_by_text("Das ist keine Sicherung dieser App.")).to_be_visible()
    blatt.evaluate("(d) => { d.dispatchEvent(new Event('close')); }")
    page.wait_for_timeout(200)
    expect(blatt.get_by_text("Das ist keine Sicherung dieser App.")).to_be_visible()
    page.keyboard.press("Escape")
    expect(blatt).to_have_count(0)


def test_karte_weitergeben_und_wieder_einlesen(adresse, handy):
    """Eine Karte geht als Datei hinaus, kommt geändert zurück und nimmt eigene Änderungen nicht weg."""
    page = handy.new_page()
    losgehen(page, adresse.url, uhr=ABENDS)
    zum_preis(page, HELLES, "4,20")

    def datei(inhalt: str) -> None:
        page.get_by_label("Kartendatei").set_input_files({"name": "karte.json", "mimeType": "application/json", "buffer": inhalt.encode()})

    seite(page, adresse.url, "mehr/orte")
    page.get_by_role("button", name=re.compile("^Zum Anker")).click()
    page.get_by_role("button", name=re.compile("^Karte weitergeben")).click()
    with page.expect_download() as d:
        knopf(page, "Auf diesem Handy ablegen").click()
    assert d.value.suggested_filename == "zum-anker-karte-2026-11-27.txt"
    text = Path(d.value.path()).read_text(encoding="utf-8")
    assert "4.2" in text and "buchungen" not in text and "abend" not in text.lower()

    seite(page, adresse.url, "mehr/orte")
    datei("das ist keine Karte")
    expect(page.get_by_role("heading", name="Das geht nicht")).to_be_visible()
    knopf(page, "Fertig").click()

    datei(text)
    page.get_by_role("dialog").get_by_role("button", name="Neuer Ort", exact=True).click()            # vorgewählt ist der Ort mit demselben Namen
    page.get_by_label("Name").fill("Zur Laterne")
    knopf(page, "Übernehmen").click()
    expect(page.get_by_role("heading", name="Zur Laterne")).to_be_visible()

    page.get_by_role("button", name=re.compile("^Karte ändern")).click()
    preisfeld(page, "Pils 0,5 l").fill("3,90")
    knopf(page, "Fertig").click()
    expect(page.get_by_text("1 selbst geändert")).to_be_visible()
    neu = json.loads(text)
    helles = next(g for g in neu["menu"]["drinks"] if g["id"] == "helles")
    helles["sizes"][1]["price"] = 4.8
    datei(json.dumps(neu))
    expect(page.get_by_text("Meine Änderung behalten")).to_be_visible()
    knopf(page, "1 Unterschied ansehen").click()
    expect(page.get_by_text("4,20 € → 4,80 €")).to_be_visible()
    knopf(page, "Zurück").last.click()
    knopf(page, "Übernehmen").click()
    page.get_by_role("button", name=re.compile("^Karte ansehen")).click()
    expect(knopf(page, "Pils 0,5 l")).to_contain_text("3,90 €")
    expect(knopf(page, "Helles vom Fass 0,5 l")).to_contain_text("4,80 €")
    # Beim ersten Ort ist nichts passiert, auch nicht am Gebuchten
    seite(page, adresse.url, "karte")
    expect(knopf(page, "Helles vom Fass 0,5 l")).to_contain_text("4,20 €")


def test_ohne_ort_ist_jedes_mal_eine_andere_bar(adresse, handy):
    """Die Preise vom letzten Mal ohne Ort wurden in der nächsten Bar ungefragt gebucht."""
    page = handy.new_page()
    losgehen(page, adresse.url, ort=None, uhr=ABENDS)
    zum_preis(page, HELLES, "4,20")
    knopf(page, HELLES).click()                                    # am selben Abend fragt die App nicht noch einmal
    expect(kachel(page)).to_contain_text("8,40 €")
    seite(page, adresse.url, "zahlen")
    knopf(page, "Abend beenden").click()
    expect(page.get_by_role("heading", name="Gute Nacht")).to_be_visible()

    page.clock.set_system_time("2026-12-04T20:00:00")
    seite(page, adresse.url, "ort")
    page.reload()
    knopf(page, "Ohne Ort buchen").click()
    expect(knopf(page, HELLES)).to_contain_text("Preis eintragen")
    knopf(page, HELLES).click()
    feld = page.get_by_label("Preis in €")
    expect(feld).to_have_value("4,20")                             # der letzte Preis steht als Vorschlag da
    feld.fill("4,80")
    knopf(page, "Merken und buchen").click()
    expect(kachel(page)).to_contain_text("4,80 €")
    # Auf der Standardkarte lässt sich mischen, der Preis gilt nur für diesen Schnaps
    seite(page, adresse.url, "karte")
    knopf(page, "Schnaps").click()
    knopf(page, "Wodka mischen").click()
    page.get_by_role("dialog").get_by_role("button", name="Energydrink", exact=True).click()
    zum_preis(page, "Wodka mit Energydrink 0,3 l", "8,50")
    expect(kachel(page)).to_contain_text("13,30 €")

    # Der Ort bekommt einen Namen: Getränke und Preise ziehen um
    page.get_by_role("button", name="Ohne Ort", exact=True).click()
    knopf(page, "Neuer Ort").last.click()
    page.get_by_label("Name").fill("Goldener Hirsch")
    knopf(page, "Hier starten").click()
    knopf(page, "Hierher verschieben").click()
    expect(kachel(page)).to_contain_text("13,30 €")
    seite(page, adresse.url, "karte")
    knopf(page, "Bier").click()
    expect(knopf(page, "Helles vom Fass 0,5 l")).to_contain_text("4,80 €")
    knopf(page, "Schnaps").click()
    expect(knopf(page, "Wodka mischen")).to_contain_text("ab 8,50 €")
    expect(knopf(page, "Whisky mischen")).not_to_contain_text("€")


def test_lage_auf_der_karte_und_echtes_wetter(adresse, handy):
    """Fremde Dienste erst nach dem Tippen; gespeichert und ans Wetter geschickt wird nur die gerundete Lage."""
    handy.grant_permissions(["geolocation"])
    handy.set_geolocation({"latitude": 52.51627, "longitude": 13.3777})
    page = handy.new_page()
    geholt, himmel = [], {"weather_code": 3, "cloud_cover": 100, "wind_speed_10m": 10, "snow_depth": 0.2, "temperature_2m": -3.4}

    def liefern(route):
        geholt.append(route.request.url)
        if "open-meteo" in route.request.url:
            route.fulfill(headers={"Access-Control-Allow-Origin": "*"}, content_type="application/json", body=json.dumps({"current": himmel}))
        else:
            route.fulfill(content_type="image/svg+xml", body='<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"/>')
    handy.route(re.compile("^https:"), liefern)
    losgehen(page, adresse.url)
    zum_preis(page, HELLES, "4,20")
    ort = lambda: abgelegt(page)["tabellen"]["orte"][0]
    seite(page, adresse.url, f"mehr/ort/{ort()['id']}")
    expect(page.get_by_label("Echtes Wetter")).to_have_count(0)          # ohne Lage gibt es keins
    page.get_by_role("button", name=re.compile("^Lage")).click()
    expect(knopf(page, "Übernehmen")).to_be_disabled()
    assert geholt == []
    knopf(page, "Karte laden").click()
    expect(page.locator(".leaflet-tile-loaded").first).to_be_visible()
    assert all(u.startswith("https://tile.openstreetmap.org/") for u in geholt)
    expect(page.get_by_role("link", name="OpenStreetMap-Mitwirkende")).to_be_visible()
    knopf(page, "Hier bin ich gerade").click()
    expect(page.get_by_text("rund um 52,5° Nord, 13,4° Ost")).to_be_visible()

    # Der Punkt am Rand ist, wo man steht: im Osten heißt Blick nach Westen
    griff = page.get_by_role("slider", name="Blickrichtung")
    g, ring = griff.bounding_box(), page.locator(".ring").bounding_box()
    x, y = ring["x"] + ring["width"] / 2, ring["y"] + ring["height"] / 2
    page.mouse.move(g["x"] + g["width"] / 2, g["y"] + g["height"] / 2)
    page.mouse.down()
    page.mouse.move(x + 60, y - 60, steps=4)
    page.mouse.move(x + 80, y, steps=4)
    page.mouse.up()
    expect(page.get_by_text("Blick nach Westen")).to_be_visible()
    griff.press("ArrowRight")
    expect(griff).to_have_attribute("aria-valuenow", "275")
    expect(page.get_by_text("rund um 52,5° Nord, 13,4° Ost")).to_be_visible()     # die Karte blieb dabei stehen
    knopf(page, "Übernehmen").click()
    expect(page.get_by_text("rund um 52,5° Nord, 13,4° Ost, Blick nach Westen")).to_be_visible()
    assert ort()["lage"] == [52.5, 13.4] and ort()["richtung"] == 275 and "52.51" not in json.dumps(abgelegt(page))

    assert not any("open-meteo" in u for u in geholt)
    page.get_by_label("Echtes Wetter").check()
    expect(page.get_by_text("−3°, bedeckt")).to_be_visible()
    wetter = [u for u in geholt if "open-meteo" in u]
    assert len(wetter) == 1 and "latitude=52.5&longitude=13.4&" in wetter[0]
    seite(page, adresse.url, "ort")
    expect(page.get_by_text("jetzt · −3°, bedeckt")).to_be_visible()
    assert page.locator(".ok.an svg .sn").count() > 0                    # es liegt Schnee, auch wenn gerade keiner fällt
    assert "grad" not in json.dumps(abgelegt(page)) and len([u for u in geholt if "open-meteo" in u]) == 1

    # „Lage entfernen“ schaltet auch das Wetter ab
    seite(page, adresse.url, f"mehr/ort/{ort()['id']}")
    page.get_by_role("button", name=re.compile("^Lage")).click()
    knopf(page, "Lage entfernen").click()
    expect(page.get_by_label("Echtes Wetter")).to_have_count(0)
    assert not {"lage", "richtung", "wetter"} & {k for k, v in ort().items() if v is not None}


def motiv_pub(page: Page, adresse) -> None:
    losgehen(page, adresse.url)
    zum_preis(page, HELLES, "4,20")
    seite(page, adresse.url, f"mehr/ort/{abgelegt(page)['tabellen']['orte'][0]['id']}")
    page.get_by_role("button", name=re.compile("^Motiv")).click()
    knopf(page, "Pub").click()
    knopf(page, "Fertig").click()
    expect(page.get_by_role("button", name=re.compile("^Motiv.*Pub"))).to_be_visible()


def bildpunkte(page: Page) -> str:
    """Eine Prüfsumme über die 3D-Fläche, ohne das, was darüberliegt."""
    return hashlib.sha256(page.evaluate("""() => new Promise(r => requestAnimationFrame(() => {
        const c = document.querySelector('.drei canvas'), k = document.createElement('canvas'); k.width = 98; k.height = 211;
        k.getContext('2d').drawImage(c, 0, 0, 98, 211); r(k.toDataURL()); }))""").encode()).hexdigest()


def leeres_bild(page: Page) -> str:
    leer = "(() => { const k = document.createElement('canvas'); k.width = 98; k.height = 211; return k.toDataURL(); })()"
    return hashlib.sha256(page.evaluate(leer).encode()).hexdigest()


def test_startseite_aus_dem_3d_modell(adresse, handy):
    """Das Motiv wird einmal gerechnet, kippt mit dem Handy und braucht in Ruhe keine Rechenzeit."""
    handy.add_init_script("""(() => { const alt = requestAnimationFrame; window.bilder = 0; window.requestAnimationFrame = f => alt(t => { window.bilder++; f(t); });
        Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 5 });
        if (window.DeviceOrientationEvent) DeviceOrientationEvent.requestPermission = async () => 'granted'; })()""")          # die gibt es auch in Chrome, nicht nur auf dem iPhone
    page = handy.new_page()
    motiv_pub(page, adresse)
    seite(page, adresse.url, "ort")
    expect(page.locator(".ok.an svg")).to_have_count(0)                  # kein flaches Bild darunter
    leeres = leeres_bild(page)

    def ruht() -> str:
        """Wartet, bis zwei Sekunden lang kein Bild mehr gerechnet wurde."""
        for _ in range(40):
            vorher = page.evaluate("window.bilder")
            page.wait_for_timeout(500)
            if page.evaluate("window.bilder") - vorher == 0 and (b := bildpunkte(page)) != leeres:
                return b
        raise AssertionError("Die Startseite rechnet ohne Pause")
    gerade = ruht()

    def neigen(*grad: float) -> None:
        # Der Prüfbrowser hat keinen Sensor, die Ereignisse kommen darum von hier
        page.evaluate("""l => { for (const g of l) dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: 45, gamma: g })); }""", list(grad))
    neigen(0)
    # Eine ruhige Hand zittert um Zehntelgrade, das löst nichts aus
    vorher = page.evaluate("window.bilder")
    neigen(*[0, .1] * 10)
    page.wait_for_timeout(300)
    assert page.evaluate("window.bilder") == vorher
    neigen(0, 12)
    assert ruht() != gerade

    seite(page, adresse.url, "mehr/aussehen")
    page.get_by_label("Bilder kippen").uncheck()
    seite(page, adresse.url, "ort")
    ruht()
    ohne = bildpunkte(page)
    neigen(0, 12)
    page.wait_for_timeout(400)
    assert bildpunkte(page) == ohne


def test_beim_wischen_ruht_das_3d_bild(adresse, handy):
    """Während die Reihe sich bewegt, steht dort ein Standbild: Die 3D-Fläche ist weg, und nichts wird gerechnet, auch wenn das Handy kippt."""
    handy.add_init_script("""(() => { const alt = requestAnimationFrame; window.bilder = 0; window.requestAnimationFrame = f => alt(t => { window.bilder++; f(t); });
        Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 5 }); })()""")
    page = handy.new_page()
    startseite(page, adresse.url, ("Zur Laterne", "pub"), ("Zum Anker", "kneipe"))
    flaeche, reihe, standbild = page.locator(".drei canvas"), page.locator(".orte"), page.locator(".ok > canvas")
    expect(flaeche).to_have_css("opacity", "1", timeout=20_000)
    # Ohne Einrasten, sonst bliebe die Reihe nicht auf halbem Weg stehen
    reihe.evaluate("e => { e.style.scrollSnapType = 'none'; e.scrollLeft = e.clientWidth * .4; }")
    expect(flaeche).to_have_css("opacity", "0")
    expect(standbild).to_have_css("opacity", "1")
    assert standbild.evaluate("e => { const p = e.getContext('2d').getImageData(e.width / 2, e.height / 2, 1, 1).data; return p[0] + p[1] + p[2]; }") > 0
    page.wait_for_timeout(300)
    vorher = page.evaluate("window.bilder")
    page.evaluate("() => { for (const g of [0, 12]) dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: 45, gamma: g })); }")
    page.wait_for_timeout(300)
    assert page.evaluate("window.bilder") == vorher
    reihe.evaluate("e => { e.scrollLeft = 0; }")
    expect(flaeche).to_have_css("opacity", "1")
    expect(standbild).to_have_css("opacity", "0")


def test_hoehe_auf_android(adresse, browser):
    """Chrome rechnet nach dem Neuladen einer installierten App eine Adressleiste zu viel in die Höhe. Hier liefert nur innerHeight den wahren Wert."""
    for geraet, android in (("Linux; Android 16; Pixel", True), ("iPhone; CPU iPhone OS 19_0 like Mac OS X", False)):
        umfeld = browser.new_context(user_agent=f"Mozilla/5.0 ({geraet})", viewport={"width": 427, "height": 917})
        page = umfeld.new_page()
        hoehe = lambda: page.locator("#app").bounding_box()["height"]
        voll = lambda: "viewport-fit=cover" in page.locator("meta[name=viewport]").get_attribute("content")
        page.goto(adresse.url)
        page.locator(".app h1, .app h2").first.wait_for()
        assert hoehe() == 917 and voll()
        page.add_init_script("Object.defineProperty(window, 'innerHeight', { get: () => 861 })")
        page.reload()
        page.locator(".app h1, .app h2").first.wait_for()
        assert hoehe() == (861 if android else 917) and voll() is not android
        umfeld.close()


def test_flache_motive_laden_kein_3d(adresse, handy):
    page = handy.new_page()
    geladen: list[str] = []
    page.on("request", lambda r: geladen.append(r.url))
    startseite(page, adresse.url, ("Zur Laterne", "kneipe"))
    expect(page.locator(".ok.an svg.sz")).to_have_count(1)
    page.wait_for_timeout(500)
    assert not [u for u in geladen if "umsehen" in u or "startbild" in u]


def test_oberflaechen_kommen_nur_fuer_3d_motive_und_duerfen_fehlen(adresse, browser):
    """Fehlen die fertigen Oberflächen, rechnet die Startseite das Bild ohne sie. Gezeichnete Motive holen sie gar nicht."""
    for motiv, raeumlich in (("kneipe", False), ("strandbar", True), ("pub", True)):
        # Ohne Service Worker, sonst liefert der die fehlenden Dateien aus seiner Ablage
        umfeld = browser.new_context(viewport={"width": 390, "height": 844}, service_workers="block")
        umfeld.route("**/*.webp", lambda r: r.abort())
        page = umfeld.new_page()
        geladen: list[str] = []
        page.on("request", lambda r, geladen=geladen: geladen.append(r.url))
        startseite(page, adresse.url, ("Zur Laterne", motiv))
        if raeumlich:
            expect(page.locator(".drei canvas")).to_have_count(1)
            leer = leeres_bild(page)
            for _ in range(60):
                if bildpunkte(page) != leer:
                    break
                page.wait_for_timeout(250)
            else:
                raise AssertionError(f"{motiv}: Die Fläche bleibt leer")
        else:
            expect(page.locator(".ok.an svg.sz")).to_have_count(1)
            page.wait_for_timeout(500)
        assert any(u.endswith(".webp") for u in geladen) is raeumlich, motiv
        umfeld.close()


def test_randlicht_laeuft_beim_buchen_um_die_kachel(adresse, handy):
    """Das Licht wandert, statt nur vom Anfang ans Ende zu springen. Chrome ab 159 rechnet Zwischenschritte nur mit Einheit."""
    page = handy.new_page()
    losgehen(page, adresse.url)
    zum_preis(page, HELLES, "4,20")
    expect(kachel(page)).to_contain_text("4,20 €")
    expect(page.locator(".kachel.lichtrand")).to_have_count(0)
    # Buchen und die Bewegung an festen Stellen anhalten, damit das Tempo des Rechners keine Rolle spielt
    ziel, orte = page.evaluate("""async name => {
        [...document.querySelectorAll('button')].find(b => b.ariaLabel === name || b.textContent.trim() === name).click();
        const kopf = [...document.querySelectorAll('.ring rect')].at(-1);
        for (let k = 0; k < 200 && !kopf.getAnimations().length; k++) await new Promise(r => setTimeout(r, 1));
        const lauf = kopf.getAnimations()[0]; lauf.pause();
        return [lauf.effect.getKeyframes().at(-1).strokeDashoffset, [160, 320, 480].map(t => { lauf.currentTime = t; return getComputedStyle(kopf).strokeDashoffset; })]; }""", HELLES)
    assert ziel == "-96px"      # ohne Einheit steht hier calc(-96px); das Chrome der Tests ist älter und spränge selbst dann nicht
    assert [o.endswith("px") and round(float(o[:-2])) for o in orte] == [-21, -46, -71]


def test_startseite_ohne_3d_zeigt_das_flache_bild(adresse, handy):
    handy.add_init_script("""(() => { const alt = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (art, ...r) { return /webgl/.test(art) ? null : alt.call(this, art, ...r); }; })()""")
    page = handy.new_page()
    motiv_pub(page, adresse)
    seite(page, adresse.url, "ort")
    expect(page.locator(".ok.an svg.sz")).to_have_count(1)


def test_umsehen_geht_mit_jedem_motiv_und_ohne_3d(adresse, handy):
    """Am eigenen Ort steht das Motiv vor dem Himmel und Umrisse rundherum, ganz ohne 3D. Das braucht erst die Weltreise."""
    handy.add_init_script("""(() => { const alt = HTMLCanvasElement.prototype.getContext; window.gefragt = 0;
        HTMLCanvasElement.prototype.getContext = function (art, ...r) { if (/webgl/.test(art)) { window.gefragt++; return null; } return alt.call(this, art, ...r); }; })()""")
    page = handy.new_page()
    page.emulate_media(reduced_motion="reduce")
    page.clock.install(time="2026-12-27T22:00:00")
    startseite(page, adresse.url, ("Zur Laterne", "weinberg"))
    fenster, motiv = page.get_by_role("dialog", name="Umsehen"), page.locator(".um3 .vorn")
    himmel = """() => { const c = document.querySelector('#himmel'), d = c.getContext('2d').getImageData(0, c.height * .6, c.width, c.height * .3).data;
        const f = new Set(); for (let i = 0; i < d.length; i += 4) f.add(d[i] << 16 | d[i + 1] << 8 | d[i + 2]); return f.size; }"""
    knopf(page, "Umsehen").click()
    expect(fenster.get_by_text("0 von 30 gefunden")).to_be_visible()
    expect(motiv.locator("svg.sz")).to_be_visible()

    def drehen() -> None:
        page.mouse.move(330, 420)
        page.mouse.down()
        page.mouse.move(60, 420, steps=6)
        page.mouse.up()
    # Einmal halb herum: Das Motiv ist hinter einem, dort stehen Umrisse mit Fenstern statt einer leeren Fläche
    for _ in range(4):
        drehen()
    expect(motiv).to_be_hidden()
    assert page.evaluate(himmel) > 40
    assert page.evaluate("window.gefragt") == 0
    fenster.locator("#reiseknopf").click()
    page.locator("[data-ziel=gizeh]").click()
    meldung = page.get_by_text("Dieser Browser kann keine 3D-Bilder zeigen")
    expect(meldung).to_be_visible()
    # Sie liegt über dem Fenster, nicht darunter
    assert meldung.evaluate("e => { e.style.pointerEvents = 'auto'; const r = e.getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === e; }")
    # Danach geht es am eigenen Ort weiter
    expect(fenster.locator("#reisename")).to_have_text("Zur Laterne")
    knopf(page, "Zurück zur Karte").click()
    expect(fenster).to_have_count(0)


def test_umsehen_zeigt_das_foto_aus_dem_3d_modell(adresse, handy):
    """Bei Motiven mit 3D-Modell steht dasselbe Haus da wie auf der Startseite, ohne Himmel und mit weichen Seiten."""
    page = handy.new_page()
    page.emulate_media(reduced_motion="reduce")
    page.clock.install(time="2026-12-27T22:00:00")
    startseite(page, adresse.url, ("Zur Laterne", "pub"))
    knopf(page, "Umsehen").click()
    foto = page.locator(".um3 .vorn canvas")
    expect(foto).to_have_count(1, timeout=20000)
    expect(page.locator(".um3 .vorn svg")).to_have_count(0)
    deckt = foto.evaluate("""e => { const x = e.getContext('2d'), an = (u, v) => x.getImageData(Math.floor(e.width * u), Math.floor(e.height * v), 1, 1).data[3];
        return { rand: an(0, .8), haus: an(.5, .6), himmel: an(.5, .02) }; }""")
    assert deckt["haus"] == 255 and deckt["rand"] < 10 and deckt["himmel"] < 10


def test_neuer_ort_mit_lage_und_karte(adresse, handy):
    """Beim Anlegen gleich die Lage und die Getränkekarte wählen. Beides ist freiwillig, nichts davon legt den Ort schon an."""
    karte = {"format": "roundbook-karte", "ort": "Zur Laterne", "valid_from": "2026-11-01", "label": "", "menu": {"version": 2, "currency": "EUR",
             "categories": [{"id": "bier", "name": "Bier"}], "drinks": [{"id": "pils", "name": "Pils", "category": "bier", "sizes": [{"label": "0,5 l", "l": 0.5, "price": 3.9}]}]}}
    page = handy.new_page()
    page.goto(adresse.url)
    page.evaluate("""() => { window.gefragt = 0; navigator.geolocation.getCurrentPosition = (ja, nein) => { window.gefragt++; window.ja = ja; window.nein = nein; }; }""")
    knopf(page, "Los geht’s").click()
    knopf(page, "Ort anlegen").click()
    expect(knopf(page, "Standardkarte")).to_have_attribute("aria-pressed", "true")

    # Die Karte bringt ihren Namen mit, solange noch keiner da steht
    knopf(page, "Datei oder Link").click()
    page.get_by_label("Kartendatei").set_input_files({"name": "karte.txt", "mimeType": "text/plain", "buffer": json.dumps(karte).encode()})
    expect(page.get_by_role("dialog", name="Zur Laterne")).to_contain_text("1 Getränk")
    knopf(page, "Übernehmen").click()
    expect(knopf(page, "Datei oder Link")).to_have_attribute("aria-pressed", "true")
    expect(page.get_by_text("Zur Laterne · 1 Getränk")).to_be_visible()
    expect(page.get_by_label("Name")).to_have_value("Zur Laterne")

    zeile = page.get_by_role("button", name=re.compile("^Lage und Blickrichtung"))
    expect(zeile).to_contain_text("nicht angegeben")
    zeile.click()
    assert page.evaluate("() => window.gefragt") == 0
    knopf(page, "Hier bin ich gerade").click()
    page.evaluate("() => window.nein({ code: 1 })")
    expect(page.get_by_text("Der Standort ist hier nicht erlaubt.")).to_be_visible()
    knopf(page, "Hier bin ich gerade").click()
    page.evaluate("() => window.ja({ coords: { latitude: 52.51627, longitude: 13.3777 } })")
    knopf(page, "Übernehmen").click()
    expect(zeile).to_contain_text("rund um 52,5° Nord, 13,4° Ost")
    assert not abgelegt(page)["tabellen"]["orte"]

    page.get_by_label("Name").fill("Zum Anker")
    knopf(page, "Hier starten").click()
    knopf(page, "Karte").click()
    expect(page.get_by_text("3,90 €")).to_be_visible()
    [ort] = abgelegt(page)["tabellen"]["orte"]
    assert (ort["name"], ort["lage"]) == ("Zum Anker", [52.5, 13.4]) and "52.51" not in json.dumps(abgelegt(page))
    assert [k["ort_id"] for k in abgelegt(page)["tabellen"]["karten"]] == [ort["id"]]

    # Zurück zur Standardkarte geht vor dem Anlegen mit einem Tipp
    seite(page, adresse.url, "mehr/orte")
    knopf(page, "Neuer Ort").click()
    page.get_by_label("Name").fill("Zur Linde")
    knopf(page, "Datei oder Link").click()
    page.get_by_label("Kartendatei").last.set_input_files({"name": "karte.txt", "mimeType": "text/plain", "buffer": json.dumps(karte).encode()})
    knopf(page, "Übernehmen").click()
    expect(page.get_by_label("Name")).to_have_value("Zur Linde")
    knopf(page, "Standardkarte").click()
    knopf(page, "Anlegen").click()
    expect(page.get_by_role("button", name=re.compile("^Zur Linde"))).to_contain_text("Standardkarte")


def test_seite_eines_getraenks(adresse, handy):
    page = handy.new_page()
    losgehen(page, adresse.url, uhr=ABENDS)
    zum_preis(page, HELLES, "4,20")
    knopf(page, "Karte").click()
    knopf(page, "Helles vom Fass").click()
    blatt = page.get_by_role("dialog")
    expect(blatt).to_contain_text("Keine Angabe")            # nie „keine enthalten“, solange es niemand sagt
    expect(blatt).to_contain_text("1 × hier getrunken")
    expect(blatt).to_contain_text("Bei Allergien im Lokal nachfragen.")
    knopf(page, "Helles vom Fass 0,5 l buchen").click()
    expect(kachel(page)).to_contain_text("8,40 €")

    knopf(page, "Mehr").click()
    knopf(page, "Bearbeiten").click()
    page.get_by_role("button", name=re.compile("^Helles vom Fass")).click()
    page.get_by_role("button", name=re.compile("^Allergene und Zusatzstoffe")).click()
    knopf(page, "Gluten").click()
    page.get_by_role("dialog").get_by_role("button", name="Fertig").click()
    knopf(page, "Fertig").click()
    knopf(page, "Karte").click()
    knopf(page, "Helles vom Fass").click()
    expect(blatt).to_contain_text(re.compile("Allergene\\s*Gluten"))
    expect(blatt).to_contain_text("Von dir eingetragen.")


# ------------------------------------------------------------------ Runde und Rückblick

def test_eine_runde_ausgeben(adresse, handy):
    page = handy.new_page()
    losgehen(page, adresse.url, uhr=ABENDS)
    knopf(page, "Karte").click()
    knopf(page, "Runde").click()
    knopf(page, "Helles vom Fass 0,5 l").click()
    page.get_by_label("Preis in €").fill("4")
    knopf(page, "Merken").click()
    for _ in range(2):
        knopf(page, "Helles vom Fass 0,5 l").click()
    page.reload()                                    # das Tablett steht am selben Ort noch da
    knopf(page, "Hier starten").click()
    page.get_by_role("button", name=re.compile("^Runde angefangen.*3 Getränke")).click()
    knopf(page, "3 Getränke, 12,00 €").click()
    page.get_by_role("button", name=re.compile("^Helles vom Fass.*ohne Namen")).click()
    page.get_by_label("Neuer Name").fill("Tom")      # stehen gelassen gilt er auch
    knopf(page, "Buchen, 12,00 €").click()

    expect(kachel(page)).to_contain_text("1 Getränk ")       # nur meins zählt für mich, bezahlt habe ich alles
    expect(kachel(page)).to_contain_text("12,00 €")
    expect(page.get_by_role("button", name=re.compile("Runde, 2 Getränke.*für Tom und 1 weitere.*8,00 €"))).to_be_visible()
    da = abgelegt(page)
    assert sorted(b["fuer"] for b in da["tabellen"]["buchungen"]) == ["", "Tom", "die Runde"]
    assert "bar-tracker.runde" not in da["einstellungen"]    # Namen bleiben nicht nebenher liegen

    knopf(page, "Nochmal").click()
    knopf(page, "Buchen, 12,00 €").click()
    expect(kachel(page)).to_contain_text("24,00 €")
    knopf(page, "Zurück").click()                    # die ganze Runde auf einmal
    expect(kachel(page)).to_contain_text("12,00 €")
    page.get_by_role("button", name=re.compile("^Runde, 2 Getränke")).click()
    page.clock.resume()
    halten(page, "Runde löschen")
    expect(kachel(page)).to_contain_text("0,00 €")
    assert abgelegt(page)["tabellen"]["buchungen"] == []


def test_rueckblick_auf_monat_und_jahr(adresse, handy):
    page = handy.new_page()
    losgehen(page, adresse.url, uhr=ABENDS)
    zum_preis(page, HELLES, "4,20")
    for tag, preis in (("2026-11-20", "3,90"), ("2026-10-10", "5")):
        seite(page, adresse.url, "rueckblick/abende")
        knopf(page, "Abend nachtragen").click()
        page.get_by_label("Tag").fill(tag)
        knopf(page, "Weiter").click()
        knopf(page, "Pils 0,5 l").click()
        page.get_by_label("Preis je Stück in €").fill(preis)
        knopf(page, "Speichern").click()
        expect(page.get_by_role("heading", name=re.compile("Was|Pils"))).to_have_count(0)
    seite(page, adresse.url, "rueckblick")
    summe = page.locator(".in .summe")
    expect(summe).to_have_text("3,90 €")             # der laufende Abend zählt noch nicht mit, und das steht da
    expect(page.get_by_text("ohne den laufenden Abend")).to_be_visible()
    knopf(page, "Monat davor").click()
    expect(page.get_by_role("heading", name="Oktober")).to_be_visible()
    expect(summe).to_have_text("5,00 €")
    expect(knopf(page, "Monat davor")).to_be_disabled()
    knopf(page, "Jahr").click()
    expect(summe).to_have_text("8,90 €")
    page.get_by_role("button", name=re.compile("^Pils.*2 ×")).click()
    page.get_by_role("dialog").get_by_role("button", name=re.compile("10. Oktober")).click()
    expect(page.get_by_text("5,00 €").first).to_be_visible()
    page.go_back()
    expect(page.get_by_role("heading", name="2026")).to_be_visible()     # wieder dort, wo man war


# ------------------------------------------------------------------ Was schiefgehen kann

def test_voller_speicher_sagt_es_und_verliert_nichts(adresse, handy):
    page = handy.new_page()
    losgehen(page, adresse.url)
    zum_preis(page, HELLES, "4,20")
    page.evaluate("""() => { window.echt = IDBObjectStore.prototype.put;
        IDBObjectStore.prototype.put = () => { throw new DOMException('voll', 'QuotaExceededError'); }; }""")
    knopf(page, HELLES).click()
    balken = page.get_by_role("button", name=re.compile("wird nichts gespeichert"))
    expect(balken).to_be_visible()
    expect(kachel(page)).to_contain_text("8,40 €")           # zu sehen ist die Buchung trotzdem
    balken.click()
    knopf(page, "Nochmal versuchen").click()
    expect(page.get_by_text("Es geht immer noch nicht.")).to_be_visible()
    page.evaluate("() => { IDBObjectStore.prototype.put = window.echt; }")
    knopf(page, "Nochmal versuchen").click()
    expect(balken).to_have_count(0)
    page.reload()
    expect(kachel(page)).to_contain_text("8,40 €")


def test_nur_ein_fenster_bucht(adresse, handy):
    eins = handy.new_page()
    losgehen(eins, adresse.url)
    zum_preis(eins, HELLES, "4,20")
    zwei = handy.new_page()
    zwei.goto(adresse.url)
    expect(kachel(zwei)).to_contain_text("4,20 €")
    expect(eins.get_by_text("In einem anderen Fenster geöffnet")).to_be_visible()
    knopf(zwei, HELLES).click()
    expect(kachel(zwei)).to_contain_text("8,40 €")
    knopf(eins, "Hier weitermachen").click()
    expect(kachel(eins)).to_contain_text("8,40 €")           # mit dem, was das andere gebucht hat
    expect(zwei.get_by_text("In einem anderen Fenster geöffnet")).to_be_visible()


def test_alles_loeschen(adresse, handy):
    page = handy.new_page()
    losgehen(page, adresse.url)
    zum_preis(page, HELLES, "4,20")
    seite(page, adresse.url, "mehr/aussehen")
    knopf(page, "Hell").click()
    knopf(page, "Violett").click()
    expect(page.locator("html")).to_have_attribute("data-farbe", "violett")
    da = abgelegt(page)
    assert da["einstellungen"] and da["tabellen"]["buchungen"]
    seite(page, adresse.url, "mehr/daten")
    page.get_by_role("button", name=re.compile("^Alles löschen")).click()
    halten(page, "Alles löschen")
    expect(knopf(page, "Los geht’s")).to_be_visible()
    page.wait_for_timeout(300)
    da = abgelegt(page)
    assert (da["einstellungen"], da["tabellen"]) == ({}, {})


@pytest.mark.parametrize("breite", [320, 390])
def test_nichts_ragt_ueber_den_rand(adresse, handy, breite):
    """Auch mit breiter Schrift, vierstelliger Summe und langem Namen; die Schrift der Testumgebung ist breiter als am Handy."""
    page = handy.new_page()
    page.set_viewport_size({"width": breite, "height": 700})
    losgehen(page, adresse.url, "Gasthaus zur untergehenden Abendsonne am Marktplatz")
    seite(page, adresse.url, "aendern")
    page.get_by_role("button", name=re.compile("^Gasthaus")).click()
    preisfeld(page, "Helles vom Fass 0,5 l").fill("987,65")
    page.get_by_role("button", name=re.compile("^Radler")).click()
    page.wait_for_timeout(200)
    assert page.evaluate("() => document.querySelector('.in').scrollWidth - document.querySelector('.in').clientWidth") <= 0
    knopf(page, "Fertig").click()
    knopf(page, HELLES).click()
    knopf(page, HELLES).click()                     # zwei, denn „Getränke“ ist breiter als „Getränk“
    page.reload()
    for weg in ("heute", "karte", "karte/runde", "zahlen", "rueckblick", "rueckblick/abende", "aendern", "aendern/ohne", "mehr", "mehr/budget", "mehr/aussehen", "mehr/orte", "ort", "mehr/daten", "mehr/info", "mehr/text/daten"):
        seite(page, adresse.url, weg)
        page.wait_for_timeout(350)
        zu_breit = page.evaluate("""() => { const b = innerWidth, wischbar = (e) => e.closest('.chips:not(.um), .orte');
            return [...document.querySelectorAll('.app *')].filter((e) => !(e instanceof SVGElement) && !wischbar(e) && e.getClientRects().length
              && (e.getBoundingClientRect().right > b + 1 || e.getBoundingClientRect().left < -1)).map((e) => e.tagName + '.' + e.className).slice(0, 5); }""")
        assert zu_breit == [], weg
        if weg == "heute":
            ueber = page.evaluate("""() => { const k = document.querySelector('.kachel').getBoundingClientRect(), s = document.querySelector('.summe small').getBoundingClientRect();
                return s.right - k.right; }""")
            assert ueber <= -10, "Das € steht nicht mehr ganz in der Kachel"
