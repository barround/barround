# Prüfen

Zwei Teile: Typen, Rechnungen und Bau mit Node, die gebaute App im Browser mit Python und Playwright. GitHub macht beides bei jedem Push (`.github/workflows/bauen.yml`).

## App (im Ordner `web/`)

```bash
npm ci              # einmal, und nach jeder Änderung an package-lock.json
npm run pruefen     # Typen (svelte-check)
npm test            # Kern-Tests (vitest)
npm run build       # baut web/dist – die Browser-Tests brauchen das, nach jeder Änderung neu
```

## Browser (Linux oder WSL)

```bash
pip install -r requirements-dev.txt
python -m playwright install --with-deps chromium
ruff check tests
pytest -q -n 4
```

`test_oberflaeche.py` öffnet `web/dist` über einen kleinen Dateiserver (`conftest.py`), der wie GitHub Pages nur Dateien ausliefert, in einem Unterordner liegt
und mitschreibt, was die App abholt. `test_doku.py` prüft Verweise und dass keine Mail-Adressen, Schlüssel oder lokalen Pfade im Bestand stehen. Ohne gebautes `web/dist` werden die
Browser-Tests übersprungen.

## Lehren aus roten Tests

- **Zeitzone:** Datum immer in der Zeitzone, in der die App rechnet – im Test ausdrücklich setzen, nie `date.today()`.
- **Zeiten als Zeitpunkte vergleichen, nicht als Text:** `…12Z` und `…12.345Z` sind dieselbe Sekunde, als Text aber verschieden geordnet.
- **Dasselbe nie zweimal ausrechnen**, wenn es „dasselbe“ sein soll.
- **Prüfen, was die Aussage des Tests ist**, nicht was sich leicht zählen lässt. Und erst messen, dann erklären.
- **Ein Test, der „da ist nichts“ sagt, braucht eine Gegenprobe**, dass er etwas sähe, wenn es da wäre.
- **Den Runner fest benennen** (`ubuntu-24.04`, nicht `ubuntu-latest`): Er wird zusammen mit Playwright hochgezogen.
- **Offline bereit heißt: Service Worker aktiv und App abgelegt.** Ob er die gerade offene Seite schon steuert, hängt davon ab, wann sie neu geladen wurde (`offline_bereit`).
- **`page.evaluate` ruft auf, was herauskommt.** Ist das Ergebnis eine Funktion, führt Playwright sie aus. Anweisungen darum in `() => { … }` einpacken.
- **Mit der Mehrzahl prüfen:** „Getränke“ ist breiter als „Getränk“. Und bei 320 px ansehen, nicht nur messen.
- **Beträge tragen ein geschütztes Leerzeichen** vor dem €. `to_contain_text` und Knopfnamen sehen darüber hinweg, `to_have_value` nicht.
- **Bewegte Seiten mit `emulate_media(reduced_motion="reduce")` prüfen**, wo es nicht um die Bewegung geht. Ohne Grafikkarte dauert die Kamerafahrt in 3D sehr lange, und keine Messung dort
  sagt etwas über die Bildrate am Handy.
- **Zwei Handys sind zwei Browser-Kontexte;** verglichen wird der Speicher Zeile für Zeile (`tabellen`), nicht nur, was zu sehen ist.
- **Zwei Handys nie mit derselben gestellten Uhrzeit starten:** Wo die zuletzt geänderte Fassung gilt, entscheidet sonst das Tempo des Rechners.
- **Was nur auf GitHub rot wird, lokal auf einem Kern wiederholen** (`taskset -c 0 pytest -n 2`). Ein wackliger Test kann auf einen echten Fehler zeigen; so fiel auf, dass sich ein Blatt gleich
  wieder schließen konnte.
- **Nach Änderungen am Bild der Startseite vor dem Hochladen mit wenigen Kernen prüfen** (`taskset -c 0-3 pytest -n 4`). GitHub hat keine Grafikkarte; auf einem schnellen Rechner fällt nicht auf,
  dass die Seite dort sekundenlang stillsteht.
- **Das Teilen-Menü gibt es im Testbrowser nicht**, es ist nachgebaut (`TEILEN`) und lehnt wie das echte ab, was nicht direkt auf ein Tippen folgt.
- **Kurze Wörter nie in Verschlüsseltem suchen**, sie kommen dort durch Zufall vor. Lange nehmen und in der offenen Datei gegenprüfen.
- **Mit gestellter Uhr nie in der Seite messen:** `performance.now` steht dann still, also von außen messen.
