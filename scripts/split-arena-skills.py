"""Split the imported Arena tests at visually checked skill boundaries.

Run with Python + pypdf after import; all original full-test PDFs stay intact.
"""
import hashlib
import json
from pathlib import Path
from pypdf import PdfReader, PdfWriter

root = Path(__file__).resolve().parent.parent
manifest_path = root / "assets/data/arena-a2.json"
data = json.loads(manifest_path.read_text(encoding="utf-8"))
# Original book pages: Lesen, Hören, Schreiben, Sprechen.
# Test 1 contains extra format guidance; later tests include related exercises.
boundaries = [
    [11, 20, 28, 31], [38, 46, 50, 51],
    [56, 66, 72, 73], [80, 90, 96, 97],
    [104, 114, 120, 121], [128, 138, 144, 145],
    [152, 162, 168, 169], [176, 186, 192, 193],
    [200, 210, 216, 217], [224, 234, 240, 241],
]
names = [("lesen", "Lesen", "Reading"), ("hoeren", "Hören", "Listening"),
         ("schreiben", "Schreiben", "Writing"), ("sprechen", "Sprechen", "Speaking")]
for test, starts in zip(data["tests"], boundaries):
    reader = PdfReader(root / test["book"]["file"])
    test["skills"] = []
    for index, (key, label, english) in enumerate(names):
        start = starts[index]
        end = starts[index + 1] - 1 if index < 3 else test["book"]["end"]
        writer = PdfWriter()
        for original_page in range(start, end + 1):
            writer.add_page(reader.pages[original_page - test["book"]["start"]])
        writer.add_metadata({"/Title": f'Arena A2 · Test {test["number"]:02} · {label}',
                             "/Subject": f"Buchseiten {start}–{end}"})
        file = root / "assets/media/arena-a2/pdf" / f'test-{test["number"]:02}-{key}.pdf'
        with file.open("wb") as stream:
            writer.write(stream)
        assert len(PdfReader(file).pages) == end - start + 1
        test["skills"].append({"key": key, "label": label, "labelEn": english,
                               "file": file.relative_to(root).as_posix(), "start": start, "end": end,
                               "bytes": file.stat().st_size, "sha256": hashlib.sha256(file.read_bytes()).hexdigest()})
manifest_path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print("Created 40 skill PDFs with verified page counts; every full test remains available.")
