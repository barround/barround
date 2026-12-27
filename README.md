# BarRound 🍺

Getränke und Ausgaben pro Abend. Eine Web-App fürs Handy, die **nach dem ersten Laden ganz ohne Netz läuft**. Kein Konto, kein Server:
Alles, was man bucht, liegt nur auf dem eigenen Handy.

> **Beta.** Eine zweite Kopie gibt es nur, wenn man selbst eine **Sicherung** speichert. Ist das Handy ohne sie weg oder sind die Browserdaten
> gelöscht, sind die Abende weg.

Zum Ausprobieren hostet man die App selbst, am einfachsten mit einer eigenen Kopie auf GitHub Pages: [EINRICHTEN.md](EINRICHTEN.md). Das kostet nichts und
dauert ein paar Minuten.

## Was die App kann

- **Startseite:** Jeder Ort hat ein gezeichnetes Bild aus achtzehn Motiven. Sonne, Mond, Jahreszeit und Lichter folgen Datum und Uhrzeit, mit Lage auch dem Ort. Lage und Blickrichtung legt man auf einer Karte fest,
  auf Wunsch zeigt das Bild das echte Wetter.
- **Räumliche Bilder:** Fünf Motive kommen aus einem 3D-Modell und kippen mit dem Handy (abschaltbar; auf dem iPhone erst nach dem Einschalten).
- **Umsehen:** Ein Tipp auf das Bild, und der Blick geht vom Motiv hinauf in den Himmel, bei jedem der achtzehn und rundherum. Wer einen Stern antippt, findet sein Sternbild. „Weltreise“ führt zu neun Wahrzeichen in 3D.
- **Heute:** Die ganze Zeile bucht noch eins. Was man an diesem Ort oft trinkt, steht unter „Wie immer“. „Zurück“ nimmt das Letzte zurück.
- **Karte:** Suche, Kategorien, Größen und Mischungen. An einem neuen Ort liegt eine Standardkarte mit 46 Getränken ohne Preise; den Preis fragt die App beim ersten Mal.
  Ohne Ort gilt ein Preis nur für diesen Tag.
  Was fehlt, schreibt man dazu, auch Eintritt oder Essen („Kein Getränk“). Ein Tipp auf den Namen zeigt Vol.-%, Allergene und wie oft man es hier hatte.
- **Karte ändern** (Mehr → Modus → Bearbeiten): direkt auf der Karte, jede Änderung gilt sofort und lässt sich zurücknehmen. Karten lassen sich als Datei
  weitergeben und einlesen; eigene Änderungen bleiben dabei erhalten.
- **Runde:** alles aufs Tablett tippen und auf einmal buchen, Namen freiwillig, „Nochmal“ für die nächste.
- **Mehrere Orte an einem Abend:** weiterziehen, jeder Ort hat seinen eigenen Zettel und sein eigenes Trinkgeld.
- **Zahlen:** Zettel, Trinkgeld mit 10 oder 15 % gerundet, Abend beenden. Vergessene Abende enden von selbst.
- **Für andere** ausgeben oder „aufs Haus“ eintragen.
- **Budget** je Tag, Woche und Monat; auf „Heute“ steht das mit dem kleinsten Rest.
- **Promille-Schätzung**, wenn man sie einschaltet. Nur eine Schätzung, nie zum Fahren verwenden.
- **Rückblick** auf Monat und Jahr: Summe, Orte, wofür, Lieblingsgetränke, Rekorde. Dazu alle Abende, auch zum Nachtragen, Ändern und Löschen.
- **Sicherung** als Datei, mit oder ohne Passwort. Sie bringt die Abende auch auf ein neues Handy; auf einem vollen ergänzt sie nur, was fehlt.
- **Aussehen:** sechs Farben, hell und dunkel, Bewegung, Kippen und Vibration abschaltbar.

## Datenschutz in Kürze

Die App besteht nur aus fertigen Dateien. Gespeichert wird erst nach „Los geht's“, und zwar unverschlüsselt im Speicher des Browsers. Nach dem Laden sieht
sie nur bei ihrer eigenen Adresse nach, ob es eine neue Fassung gibt; Daten sendet sie nicht. Wer die App hostet, sieht dabei IP-Adressen, bei GitHub Pages ist das GitHub. Drei Ausnahmen, alle erst nach dem Antippen: eine Getränkekarte
über einen Link (Dropbox, GitHub oder Google), das Kartenbild bei der Lage (OpenStreetMap) und das echte Wetter (Open-Meteo, nur mit der gerundeten Lage). Andere Adressen lassen die Inhaltsregeln der Seite (CSP) nicht zu, Tests prüfen das bei jeder Änderung. Was man löscht, ist sofort vom Handy weg; in früher
gespeicherten Sicherungsdateien steht es weiter. Ausführlich in der App unter
**Mehr → Info → So verarbeitet die App deine Daten**.

## Einrichten und entwickeln

- [EINRICHTEN.md](EINRICHTEN.md) – selbst hosten, aufs Handy legen, am Rechner entwickeln
- [PRUEFEN.md](PRUEFEN.md) – Tests
- [AENDERUNGEN](web/public/aenderungen.json) – was sich geändert hat; die App zeigt es vor jedem Update
- [WARTUNG.md](WARTUNG.md) – wenn etwas klemmt
- [SICHERUNG.md](SICHERUNG.md) – wo die Daten liegen, Sicherung speichern und einlesen

```
web/src/lib/kern/   Rechnungen ohne Oberfläche: Karte, Zahlen, Zeit, Promille, Himmel
web/src/lib/daten/  Gerätespeicher (IndexedDB), Zustand, Aktionen, Einstellungen, Updates
web/src/lib/bild/   die gezeichneten Motive der Startseite
web/src/lib/umsehen/  3D: die räumlichen Bilder der Startseite, „Umsehen“ mit Umrissen, Sternbildern und Weltreise, nur bei Bedarf geladen
web/src/lib/ui/     Bausteine: Blatt, Zeile, Halten, Symbole …
web/src/seiten/     die Seiten, CSS jeweils im <style> der Datei; Farben und Grundformen in web/src/stil/
web/src/dienstarbeiter.js   Service Worker (der Bau setzt die Dateiliste ein)
web/skripte/        die Abfrage nach einem Satz, nur beim Veröffentlichen
web/tests/          Kern-Tests (vitest)
tests/              die gebaute App im Browser (pytest, Playwright) und die Doku
seite/              was neben der App veröffentlicht wird: die Weiterleitung nach app/
```

## Lizenz

BarRound ist freie Software unter der [GNU Affero General Public License, Version 3](LICENSE) (AGPL-3.0), ohne jede Gewähr. Wer die App verändert
und weitergibt oder anderen über das Netz anbietet, muss ihnen den eigenen Quelltext unter derselben Lizenz geben.

Zusätzlich gilt nach Abschnitt 7 der Lizenz: Geänderte Fassungen müssen als geändert erkennbar sein (7c). Rechte am Namen „BarRound“ und am
App-Symbol werden nicht eingeräumt (7e).
