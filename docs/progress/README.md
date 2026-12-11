# Πρόοδος PROPERWISE: δεδομένα της σελίδας

Η σελίδα «Πρόοδος» (https://claude.ai/artifact/VqbiU9cksXa2ZaqrQwRe5e) διαβάζει πέντε
αρχεία δεδομένων. Τα παράγει το `scripts/progress/gen.mjs` από τα αρχεία αυτού του φακέλου
και από το `gh api` (PR και έλεγχοι CI).

| Αρχείο | Τι κρατά |
| --- | --- |
| `reviews-src.json` | Βαθμοί σχεδίασης, όπως τους έδωσαν οι αξιολογητές |
| `screens-src.json` | Οθόνη και PR που την αλλάζει |
| `pairs-src.json` | Ζεύγη εικόνων ΠΡΙΝ/ΜΕΤΑ (κλειδί, τίτλος, PR) |
| `assets.json` | Όνομα εικόνας -> `{ url, width, height }` για ό,τι έχει ήδη ανέβει |

Οι έξοδοι γράφονται στο `.progress-out/`, που δεν μπαίνει στο git.

## Ανανέωση μετά από κάθε συγχώνευση

1. **Αξιολογήσεις.** Νέα γραμμή στο `reviews-src.json` μπαίνει μόνο με βαθμό που έδωσε
   πραγματικά ο αξιολογητής στην αναφορά του (`at` = ώρα της αναφοράς σε UTC, `pr`, `head`,
   `score`, `verdict`, `kind`). Χωρίς αναφορά δεν μπαίνει γραμμή. Νέα οθόνη ή νέο ζεύγος
   ΠΡΙΝ/ΜΕΤΑ μπαίνει στο `screens-src.json` ή στο `pairs-src.json`.
2. **Παραγωγή.** `npm run progress:gen`. Αν υπάρχουν νέες εικόνες που δεν έχουν ανέβει, δίνονται
   ως ορίσματα με ενιαίο όνομα `<key>-<1440|390>-<light|dark>-<prin|meta>.png`:
   `npm run progress:gen -- /διαδρομή/tenant-390-dark-meta.png` ή
   `npm run progress:gen -- tenant-390-dark-meta.png=/διαδρομή/στιγμιότυπο.png`.
   Αντιγράφονται στο `.progress-out/img/` και οι διαστάσεις τους γράφονται στο
   `.progress-out/assets-pending.json`. Το σενάριο σταματά αν λείπει εικόνα και από το
   `assets.json` και από τα ορίσματα.
3. **Ανέβασμα.** Με το εργαλείο Artifact (`asset: true`, `url`
   https://claude.ai/artifact/VqbiU9cksXa2ZaqrQwRe5e): πρώτα οι νέες εικόνες του
   `.progress-out/img/` (όσες έδειξε το `missing`). Κάθε εικόνα μπαίνει στο `assets.json` με το
   `url` (`/_blob/<id>`) του αποτελέσματος και `width`/`height` από το `assets-pending.json`.
   Μετά ξανατρέχει το `npm run progress:gen`, ώστε το `pairs.json` να έχει τις διευθύνσεις και
   το `missing` να είναι κενό. Στο τέλος ανεβαίνει κάθε `.progress-out/*.json` που άλλαξε.
4. **Σύνδεση.** Για κάθε αρχείο που ανέβηκε, ArtifactData `update` στο `datasets/<όνομα>`
   (π.χ. `datasets/prs` για το `prs.json`) με
   `{ source: { url: "/_blob/<id>" }, updated: { at: "<ώρα ISO>", by: "gen.mjs" } }`.
5. **Commit.** Στο git μπαίνουν τα αλλαγμένα `assets.json` και `*-src.json` αυτού του φακέλου,
   ποτέ το `.progress-out/`.
