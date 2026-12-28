#!/usr/bin/env python3
"""Διαβάζει το Παράρτημα Α μιας απόφασης τιμών ζώνης και γράφει JSON.

Χρήση:  python3 scripts/zones/read_prices.py apofasi.pdf 9 361 > zones.json

Τα δύο νούμερα είναι η πρώτη και η τελευταία σελίδα του πίνακα. Χρειάζεται το
pdftotext (poppler-utils). Τι κάνουμε με το αποτέλεσμα: scripts/zones/README.md.

ΠΩΣ ΔΙΑΒΑΖΕΤΑΙ. Ο πίνακας δεν έχει γραμμές, μόνο θέσεις. Κάθε στήλη ξεκινά κάτω από
την κεφαλίδα της και κάθε εγγραφή τελειώνει στη γραμμή όπου τυπώνεται ο κωδικός της.
Κελιά με δύο ή τρεις γραμμές γράφονται προς τα πάνω. Μια λέξη που δεν χωρά σε αυτόν
τον κανόνα σταματά την ανάγνωση: καλύτερα κανένας πίνακας παρά πίνακας με λάθος τιμή.
"""
import collections
import json
import re
import subprocess
import sys

COLUMNS = [
    ("region", "ΠΕΡΦΕΡΕΙΑ"), ("unit", "ΠΕΡΙΦΕΡΕΙΑΚΗ"), ("municipality", "ΔΗΜΟΣ"),
    ("municipal_unit", "ΔΗΜΟΤΙΚΗ"), ("community", "ΚΟΙΝΟΤΗΤΑ"), ("settlement", "ΟΙΚΙΣΜΟΣ"),
    ("letter", "ΖΩΝΗ"), ("kind", "ΕΙΔΟΣ"), ("entry", "ΤΥΠΟΣ"), ("price", "ΤΙΜΗ"),
]
HEADER_BOTTOM = 60  # σε στιγμές: πιο κάτω αρχίζουν οι εγγραφές


def words_by_page(pdf, first, last):
    """Οι λέξεις κάθε σελίδας ως (αριστερά, πάνω, πλάτος, κείμενο)."""
    out = subprocess.run(["pdftotext", "-tsv", "-f", first, "-l", last, pdf, "-"],
                         capture_output=True, check=True).stdout.decode()
    pages = collections.defaultdict(list)
    for line in out.split("\n")[1:]:
        f = line.split("\t")
        if len(f) > 11 and f[0] == "5":
            pages[int(f[1])].append((float(f[6]), float(f[7]), float(f[8]), f[11]))
    return pages


def read_page(page, words):
    """Οι εγγραφές μιας σελίδας."""
    starts = []
    for key, title in COLUMNS:
        found = [w for w in words if w[3] == title and w[1] < HEADER_BOTTOM]
        if not found:
            sys.exit(f"σελίδα {page}: λείπει η κεφαλίδα {title}")
        starts.append((key, min(found)[0]))
    code_edge = starts[0][1] + 1
    top = max(w[1] for w in words if w[3] == "ΖΩΝΗΣ" and w[1] < HEADER_BOTTOM and w[0] < code_edge) + 1
    codes = sorted((w[1], w[3]) for w in words
                   if w[1] > top + 1 and w[0] + w[2] < code_edge and w[3].isdigit())
    for bottom, code in codes:
        cells = {key: [] for key, _ in COLUMNS}
        for left, y, width, text in words:
            if not top < y <= bottom + 1.5 or (text == code and left + width < code_edge):
                continue
            column = next((k for k, x in reversed(starts) if left >= x - 1.5), None)
            if column is None:
                sys.exit(f"σελίδα {page}, ζώνη {code}: η λέξη «{text}» δεν ανήκει σε στήλη")
            cells[column].append((round(y), left, text))
        row = {k: " ".join(t for _, _, t in sorted(v)) for k, v in cells.items()}
        if not re.fullmatch(r"\d{1,2}\.\d{3}|\d{3}", row["price"]):
            sys.exit(f"σελίδα {page}, ζώνη {code}: τιμή «{row['price']}»")
        yield {"code": int(code), **row, "price": int(row["price"].replace(".", ""))}
        top = bottom + 1.5


def main():
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    rows = [r for page, words in sorted(words_by_page(*sys.argv[1:]).items()) for r in read_page(page, words)]
    if len({r["code"] for r in rows}) != len(rows):
        sys.exit("ο ίδιος κωδικός ζώνης εμφανίζεται δύο φορές")
    json.dump(rows, sys.stdout, ensure_ascii=False, indent=0)
    print(f"{len(rows)} ζώνες", file=sys.stderr)


if __name__ == "__main__":
    main()
