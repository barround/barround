# Einrichten

Die App besteht nur aus fertigen Dateien: kein Server, keine Datenbank. Sie braucht nur einen Ort, der sie über **https** ausliefert. Ohne https laufen weder der Start ohne
Netz noch Installation, Standort und Sicherung mit Passwort.

## Selbst hosten mit GitHub Pages

1. Dieses Repo kopieren („Fork“) und in der Kopie unter **Actions** die Abläufe einschalten.
2. **Settings → Pages:** bei „Source“ **GitHub Actions** wählen.
3. **Settings → Secrets and variables → Actions → Variables:** `VEROEFFENTLICHEN` mit dem Wert `offen` anlegen.
4. **Actions → bauen → Run workflow.** Nach ein paar Minuten liegt die App unter `https://NAME.github.io/REPO/`.

Alles andere geht genauso: `npm run build` in `web/`, dann den Inhalt von `web/dist` in einen beliebigen Ordner eines Webservers mit https legen.

- **Die Adresse danach nicht mehr wechseln.** Die Abende hängen im Browser an ihr; unter einer anderen fängt man leer an und holt sie nur mit einer Sicherungsdatei zurück.
- **Alle Seiten unter derselben Adresse teilen sich den Speicher.** Liegen dort noch andere Seiten, könnten sie die Abende lesen.
- **Wer hostet, ist für seine Seite verantwortlich**, auch für ein Impressum, falls sie eins braucht.
- **Geänderte Fassung?** Dann in `web/src/lib/name.ts` einen anderen Namen und den eigenen Quelltext eintragen (siehe [Lizenz](README.md)).

### Nur für einen festen Kreis

Statt `offen` den Wert `mit-satz` eintragen und unter **Secrets** ein Geheimnis `SATZ` anlegen, mindestens zwölf Buchstaben oder Ziffern. Die App fragt dann vor dem ersten
Start danach. Groß und klein, Leerzeichen und Satzzeichen zählen nicht. Das ist eine Schranke, kein Tresor: Wer sich auskennt, kommt daran vorbei. Ein neuer Satz gilt nur für neue
Handys; wer schon drin ist, bleibt drin.

## Aufs Handy

- **Android (Chrome):** Adresse öffnen, Menü ⋮ → „Zum Startbildschirm hinzufügen“.
- **iPhone (Safari):** Adresse öffnen, Teilen → „Zum Home-Bildschirm“, **dann erst dort** loslegen. Die App auf dem Home-Bildschirm hat einen eigenen Speicher.

## Eine Karte für alle bereitstellen

Mehr → Orte und Karten → Ort → „Karte weitergeben“ macht aus einer Karte eine Datei. Statt sie herumzuschicken, kann man sie ablegen und den Link verteilen; eingelesen wird er unter
„Karte einlesen“. Den Link nicht öffentlich zeigen: Wer ihn hat, sieht die Karte.

| Wo | Wie |
|---|---|
| Dropbox | Datei hochladen, „Link kopieren“ |
| Google | leeres Dokument anlegen, den ganzen Inhalt der Datei hineinkopieren, freigeben für „Jeder mit dem Link“ |
| GitHub Gist | „Create secret gist“, Inhalt hineinkopieren; der Kontoname steht im Link |

Dateien in Google Drive gehen nicht, Google gibt sie an andere Webseiten nicht heraus. Neue Preise kommen nicht von selbst: Jeder liest den Link noch einmal ein, eigene Änderungen bleiben dabei. Für einen eigenen
Server dessen Adresse in `web/src/lib/kern/kartenlink.ts` eintragen; er muss `Access-Control-Allow-Origin` senden.

## Am Rechner

Dafür braucht es [Node.js](https://nodejs.org) ab Fassung 24. Im Ordner `web/`:

```powershell
npm ci
npm run build
npm run zeigen
```

Dann `http://localhost:4173` öffnen. Hier geht alles, auch der Start ohne Netz. Am Handy im selben WLAN geht es mit `npm run zeigen -- --host`, aber ohne https und damit nur zum
Ansehen.

`npm run dev` lädt jede Änderung sofort nach (Port 5173, ohne Service Worker und ohne Inhaltsregeln). Vor dem Committen: [PRUEFEN.md](PRUEFEN.md).

## Eine neue Fassung herausgeben

Was sich für die Leute ändert, als neue Zeile **ganz oben** in `web/public/aenderungen.json` schreiben und nach `main` pushen. Sind alle Tests grün, geht sie hinaus. Die App lädt sie im
Hintergrund, zeigt die neuen Zeilen und wechselt erst nach dem Tippen.
