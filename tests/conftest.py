"""Gemeinsames für die Tests: ein kleiner Dateiserver, der die gebaute App so ausliefert wie GitHub Pages: nur
fertige Dateien, nichts dahinter, und in einem Unterordner statt direkt unter der Adresse. Er schreibt mit, was die App bei ihm abholt."""
from __future__ import annotations

import http.server
import threading
from functools import partial
from pathlib import Path

import pytest

REPO = Path(__file__).resolve().parent.parent
WEB_DIST = REPO / "web" / "dist"
PFAD = "/kopie/app"


class Dateien(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, anfragen: list[tuple[str, str]], ersetzt: dict[str, str], **k):
        self.anfragen, self.ersetzt = anfragen, ersetzt
        super().__init__(*a, directory=str(WEB_DIST), **k)

    def do_GET(self):
        self.anfragen.append(("GET", self.path))
        if not self.path.startswith(PFAD):           # hier liegt etwas anderes als die App
            self.send_error(404)
        elif (datei := self.path.removeprefix(PFAD + "/") or "index.html") in self.ersetzt:
            inhalt = self.ersetzt[datei].encode()
            self.send_response(200)
            self.send_header("Content-Type", self.guess_type(datei))
            self.send_header("Content-Length", str(len(inhalt)))
            self.end_headers()
            self.wfile.write(inhalt)
        elif self.path == PFAD:
            self.send_response(301)
            self.send_header("Location", PFAD + "/")
            self.end_headers()
        else:
            super().do_GET()

    def translate_path(self, path):
        return super().translate_path(path.removeprefix(PFAD))

    def do_POST(self):
        self.anfragen.append(("POST", self.path))
        self.send_error(405)

    def log_message(self, *a):
        pass


class Adresse:
    """Die Adresse, von der die App kommt. `anfragen`: alles, was bei ihr ankam. `ersetzt`: Dateien, die
    sie statt der gebauten ausliefert, etwa eine neue Fassung."""

    def __init__(self):
        self.anfragen: list[tuple[str, str]] = []
        self.ersetzt: dict[str, str] = {}
        # Port 0: Das Betriebssystem sucht einen freien, zwei Tests kommen sich nie in die Quere
        self._server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), partial(Dateien, anfragen=self.anfragen, ersetzt=self.ersetzt))
        self.url = f"http://127.0.0.1:{self._server.server_address[1]}{PFAD}"
        threading.Thread(target=self._server.serve_forever, daemon=True).start()

    def stoppen(self):
        self._server.shutdown()
        self._server.server_close()


@pytest.fixture
def adresse():
    a = Adresse()
    yield a
    a.stoppen()
