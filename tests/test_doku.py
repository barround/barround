"""Die Anleitungen zeigen nicht ins Leere, und im Bestand steht nichts, was nicht öffentlich sein soll."""
import re
import subprocess

from conftest import REPO


def test_verweise_in_der_doku_fuehren_irgendwohin():
    dateien = list(REPO.glob("*.md"))
    assert len(dateien) > 4
    fehlt = [f"{d.name}: {ziel}" for d in dateien for ziel in set(re.findall(r"\]\(([\w./-]+)\)", d.read_text(encoding="utf-8")))
             if not (d.parent / ziel).exists()]
    assert fehlt == []


def test_keine_mailadressen_schluessel_und_lokalen_pfade():
    """Namen und Orte kann ein Test nicht erkennen, darauf achtet, wer etwas ändert (CLAUDE.md)."""
    git = subprocess.run(["git", "ls-files", "--cached", "--others", "--exclude-standard"], cwd=REPO, capture_output=True, text=True)
    dateien = [REPO / z for z in git.stdout.splitlines() if z != "LICENSE" and not z.endswith((".png", ".webp", "package-lock.json"))]
    assert len(dateien) > 100
    muster = re.compile(r"[\w.+-]+@[\w-]+\.(?:de|com|net|org|app)\b|BEGIN [A-Z ]*PRIVATE KEY|gh[pousr]_\w{20}|[A-Z]:[\\/]Users|/mnt/[a-z]/|/home/\w")
    assert muster.search("mail an jemand@example.org")
    gefunden = [f"{d.name}: {m.group()}" for d in dateien if d.exists() and d != REPO / "tests" / "test_doku.py"
                and (m := muster.search(d.read_text(encoding="utf-8")))]
    assert gefunden == []
