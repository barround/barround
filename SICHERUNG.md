# Sicherung – wo die Daten liegen

| Was | Wo auf dem Handy |
|---|---|
| Abende, Buchungen, Orte (mit Motiv, Blickrichtung und der auf rund 10 km gerundeten Lage), Karten | IndexedDB `bar-tracker` |
| Budget, Gewicht, Geschlecht, Farbe, Bewegung, Vibration, eine angefangene Runde, Namen der gefundenen Sternbilder | localStorage `bar-tracker.*` |
| Stand der letzten Sicherung und ihr Passwort, Kennung und Zeitpunkt von Gelöschtem | localStorage `bar-tracker.sicherung`, `bar-tracker.geloescht` |
| Die App selbst | Zwischenspeicher des Service Workers `bar-tracker-<Fassung>` |

Alles liegt unverschlüsselt im Browser und hängt an der Adresse, unter der die App geöffnet wurde. **Eine zweite Kopie gibt es nur als Sicherungsdatei.**

## Speichern

Mehr → Meine Daten → „Sicherung speichern“, auch nach jedem Abend über „Sichern“. Beim ersten Mal wählt man mit oder ohne Passwort, danach ist es ein Tipp.

- **„Weitergeben“** öffnet das Teilen-Menü (Cloud, Mail, Messenger). **„Auf diesem Handy ablegen“** legt sie zu den Downloads; geht das Handy verloren, ist sie mit weg.
- **Darin steht** alles aus den ersten beiden Zeilen der Tabelle, außer einer angefangenen Runde. Nicht darin: das Passwort und was man gelöscht hat.
- **Das Passwort** steht lesbar unter Meine Daten. Ist es dort weg und vergessen, öffnet die Datei niemand mehr.
- **iPhone:** „Weitergeben“ → „In Dateien sichern“ und immer denselben Ordner nehmen, am besten in iCloud Drive. „Auf diesem Handy ablegen“ legt sie zu allen anderen Downloads.
- **Roter Punkt** an „Mehr“ und „Meine Daten“: Die letzte Sicherung ist über 30 Tage alt, und seitdem hat sich etwas geändert.
- **Alte Dateien** löscht man selbst, dort wo sie liegen (Dateien-App, Cloud). Die App kommt an sie nicht heran.
- Ob eine Datei wirklich angekommen ist, erfährt die App nicht. Ab und zu nachsehen.

## Einlesen

„Sicherung einlesen“ auf der ersten Seite oder unter Meine Daten. Die App zeigt erst, was kommt; bis „Übernehmen“ ändert sich nichts, und ein Abbruch lässt alles, wie es war.

- **Leeres Handy:** alles kommt herein, auch Budget und Gewicht. Läuft in der Datei ein Abend, geht er weiter.
- **Volles Handy:** nur ergänzen. Ist derselbe Abend anders, gilt die zuletzt geänderte Fassung. Budget und Gewicht bleiben. Zwei Orte mit demselben Namen werden einer.
- **Gelöschtes** kommt nur mit dem Schalter „Gelöschtes zurückholen“ wieder.

## Löschen

- **Einzelnes** löscht man, wo es steht. Vom Handy ist es sofort weg, in älteren Sicherungsdateien steht es weiter.
- **Alles** löscht Mehr → Meine Daten → „Alles löschen“. Übrig bleibt nur die App selbst, ohne Daten. Sicherungsdateien löscht die App nicht.

## Karten

Karten lassen sich einzeln als Datei weitergeben oder ablegen (Mehr → Orte und Karten → Ort → „Karte weitergeben“, auf Wunsch mit allen Fassungen) und wieder einlesen
(„Karte aus Datei“). Abende stehen nicht darin.

## Aufbau der Datei

JSON als Text, `format` `bar-tracker-sicherung`, `fassung` 1. Mit Passwort: Schlüssel aus PBKDF2-SHA-256 mit 600.000 Runden, Inhalt mit AES-256-GCM, Salz und Startwert je
Datei neu; lesbar bleiben nur Format, Fassung und Zeitpunkt. Geprüft wird jede Zeile, bevor sie ins Gerät kommt (`web/src/lib/kern/sicherung.ts`).
