# BarRound – für Claude Code

Getränke und Ausgaben pro Abend: eine PWA aus reinen Dateien, die nach dem ersten Laden ganz ohne Netz läuft. Kein Konto, kein Server; alle Daten liegen nur auf dem Gerät.
**Rang: 1. Ausgaben und Karte, 2. Promille und Grenzen, 3. Runde.**

## Regeln für dieses Repo

- **Es ist öffentlich.** Nie hinein: Namen, Mail-Adressen, Hinweise auf Personen oder echte Orte, echte Karten, lokale Pfade, der Satz der geschlossenen Beta. Erlaubt ist Öffentliches wie
  die Wahrzeichen der Weltreise. Beispiele nutzen erfundene Orte („Zum Anker“, „Zur Laterne“) und Berlin als Lage. Gilt auch für Commit-Nachrichten.
- **Kommentare erklären, warum etwas so ist**, ohne Datum, ohne Verweis auf Planung.
- **Alles auf Deutsch:** Oberfläche, Meldungen, Kommentare, Doku, Funktions-, Variablen- und Testnamen.
- In der App **keine Erklärtexte**, außer kurzen Sicherheitshinweisen und Zustimmungsfragen. Erklärungen gehören nach Mehr → Info.
- **Die App hält, was ihre Texte versprechen** – sonst wird die App angepasst, nicht der Text (`web/src/seiten/mehr/Texte.svelte`).
- **Neue Fassungen der Pakete** kommen von Hand, zusammen mit einer Änderung und nach allen Tests. Playwright bleibt auf der Fassung, die zur Prüfumgebung passt.
- Neues für Nutzer kommt als Zeile ganz oben in `web/public/aenderungen.json`.

## Stack und Befehle

- `web/`: Svelte 5, TypeScript, Vite. Rechnungen ohne DOM in `web/src/lib/kern/`, Gerätespeicher und Aktionen in `web/src/lib/daten/`, Bausteine in `web/src/lib/ui/`, Seiten in `web/src/seiten/`.
- In `web/`: `npm run pruefen` (Typen), `npm test` (Kern), `npm run build`, `npm run zeigen`. Browser-Tests: `pytest` gegen `web/dist` ([PRUEFEN.md](PRUEFEN.md), Lehren am Ende zuerst lesen).
- Veröffentlicht wird über `.github/workflows/bauen.yml` ([EINRICHTEN.md](EINRICHTEN.md)).

## Was gilt

- **Name nur in `web/src/lib/name.ts`.** Die Kennung `bar-tracker` (Gerätespeicher, Sicherung) und `roundbook-…` (Kartendateien) wechseln nie, sonst sind Daten und Dateien nicht mehr lesbar.
- **Alle Pfade sind relativ**, die App läuft unter jeder Adresse. Die Inhaltsregeln (CSP) lassen nur die fremden Adressen aus `kern/kartenlink.ts` und `kern/netz.ts` zu; jede wird erst nach dem Antippen gefragt und steht in „Deine Daten“.
  Kartenbilder von OpenStreetMap nie vorausladen oder ablegen, Tests rufen dort nie an.
- Auf dem Gerät liegt erst etwas nach „Los geht's“. Eigenes verschwindet nur, wenn man es selbst löscht; Gelöschtes ist ganz weg.
- Updates nie still: „Neue Fassung“ erst nach Tippen.
- Geld in ganzen Cent. Ort, Preis, Liter und Alkohol stehen an der Buchung; eine Kartenänderung verändert keinen alten Abend. Ein Mischpreis wird nie geraten.
- Alkohol: 0 ist alkoholfrei, `null` ist unbekannt und macht aus der Schätzung „mindestens“.
- **Sicherungsdatei Fassung 1 bleibt immer lesbar.** Neue Felder an Abend, Buchung, Ort oder Karte gehören auch in ihre Prüfung (`kern/sicherung.ts`), sonst fallen sie beim Einlesen weg.
- Dateien (Karten, Sicherungen) sind fremde Eingabe und werden geprüft. Eine Datei löscht nie etwas.
- Lagen nur gerundet auf eine Nachkommastelle. Promille bleibt auf dem Gerät, ist nie grün und nie zum Fahren; nie anzeigen, wann man wieder nüchtern ist.
- Motive mit 3D-Modell rechnet die Startseite einmal als weiches Bild in fünf Lagen samt Tiefe und verschiebt sie beim Kippen nur (`lib/umsehen/startbild.ts`). In Ruhe wird nichts gezeichnet, beim Wischen auch nicht: Dann liegt je Ort ein Standbild (`<canvas>`) in der Reihe. Beides prüft ein Test. Ohne 3D steht das flache Bild da.
- Die Oberflächen im Startbild der fünf Motive mit 3D-Modell (`umsehen/stoffe-*.webp`) sind gerechnet, nicht fotografiert: `werkzeug/stoffe.js` ändern, dann `python werkzeug/stoffe.py`. „Umsehen“ nutzt sie nicht, dort zählt die Bildrate.
- „Umsehen“ am eigenen Ort braucht kein 3D (`umsehen/hinauf.ts`): Das Motiv steht als Bild vor dem gerechneten Himmel, rundherum Umrisse (`umrisse.ts`, reine Rechnung). Gezeichnete Motive kommen aus `ortsBild` mit `vorn`, die fünf mit 3D-Modell als Foto aus `startbild.ts`, im Voraus gerechnet, solange nichts kippt. Erst die Weltreise legt eine 3D-Fläche an. Neues Motiv: Umgebung in `RUNDUM` eintragen.
- Lichter in den Bildern nie flackernd: jeder Wechsel dauert über eine Sekunde.
- Fehlende Allergene heißen „Keine Angabe“, nie „keine“.
