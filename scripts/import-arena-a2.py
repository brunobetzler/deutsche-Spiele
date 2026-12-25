"""Import the supplied Arena A2 library without changing its scans or audio quality.

Usage: python scripts/import-arena-a2.py "D:/Arena A2"
Requires pypdf. Generated files are served locally by the static website.
"""
import hashlib
import json
import re
import shutil
import sys
import subprocess
from pathlib import Path
from pypdf import PdfReader, PdfWriter

root = Path(__file__).resolve().parent.parent
source = Path(sys.argv[1])
target = root / "assets/media/arena-a2"
(target / "audio").mkdir(parents=True, exist_ok=True)
(target / "pdf").mkdir(exist_ok=True)
book = PdfReader(source / "ArenaA2-Test_Buch.pdf")
assert len(book.pages) == 256

def record(file):
    return {"file": file.relative_to(root).as_posix(), "bytes": file.stat().st_size,
            "sha256": hashlib.sha256(file.read_bytes()).hexdigest()}

def section(name, start, end):
    output = target / "pdf" / (name + ".pdf")
    writer = PdfWriter()
    for index in range(start - 1, end):
        writer.add_page(book.pages[index])
    writer.add_metadata({"/Title": "Arena A2 · " + name, "/Subject": f"Originalseiten {start}–{end}"})
    with output.open("wb") as stream:
        writer.write(stream)
    return {**record(output), "start": start, "end": end}

documents = {}
for key, original, name, pages in [
    ("solutions", "ArenaA2-Loesungsschluessel_V2.pdf", "loesungen.pdf", 16),
    ("transcripts", "ArenaA2-Transkriptionen.pdf", "transkriptionen.pdf", 30),
]:
    output = target / "pdf" / name
    shutil.copyfile(source / original, output)
    assert len(PdfReader(output).pages) == pages
    documents[key] = {**record(output), "pages": pages, "originalName": original}
documents["introduction"] = section("einleitung", 1, 8)
documents["appendix"] = section("anhang", 247, 256)

tracks = []
for file in sorted((source / "ArenaA2-Hören").glob("*.mp3")):
    match = re.search(r"Arena A2 - (\d+) -", file.name)
    assert match, file.name
    number = int(match[1])
    test = re.search(r"Test(\d+)", file.name)
    part = re.search(r"Teil(4a|4b|1|2|3)", file.name)
    output = target / "audio" / f"track-{number:03}.mp3"
    shutil.copyfile(file, output)
    tracks.append({**record(output), "number": number, "test": int(test[1]) if test else 0,
                   "part": part[1] if part else "intro", "originalName": file.name})
tracks.sort(key=lambda item: item["number"])
assert [track["number"] for track in tracks] == list(range(131))
starts = [9, 37, 55, 79, 103, 127, 151, 175, 199, 223, 247]
key_pages = [2, 2, 2, 4, 6, 8, 9, 11, 13, 15]
transcript_pages = [2, 5, 8, 11, 14, 16, 19, 22, 25, 28]
tests = []
for index in range(10):
    number = index + 1
    audio = [track for track in tracks if track["test"] == number]
    assert len(audio) == 13
    tests.append({"number": number, "book": section(f"test-{number:02}", starts[index], starts[index + 1] - 1),
                  "solutionsPage": key_pages[index], "transcriptsPage": transcript_pages[index], "tracks": audio})
manifest = {"title": "Arena A2", "edition": "Goethe-Zertifikat A2 · Fit in Deutsch",
            "documents": documents, "introTrack": tracks[0], "tests": tests}
manifest_path = root / "assets/data/arena-a2.json"
manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print("Imported all 256 book pages, both companion PDFs and 131 unchanged MP3 tracks.")
subprocess.run([sys.executable, str(root / "scripts/split-arena-skills.py")], check=True)
