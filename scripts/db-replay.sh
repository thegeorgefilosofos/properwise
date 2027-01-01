#!/usr/bin/env bash
# log-guard: synthetic-db — βάση μόνο από τις μεταναστεύσεις και τα probes του
# αποθετηρίου, χωρίς σύνδεση ή μυστικό της παραγωγής. Τα σφάλματα του psql
# τυπώνονται επίτηδες (ποια μετανάστευση έσπασε) και δεν έχουν τιμή που να μην
# είναι ήδη δημόσια στο αποθετήριο (scripts/guard-backup-logs.mjs).
# ═══════════════════════════════════════════════════════════════════════════
#  ΤΡΕΧΕΙ ΟΛΕΣ ΤΙΣ ΜΕΤΑΝΑΣΤΕΥΣΕΙΣ ΣΕ ΠΡΑΓΜΑΤΙΚΟ POSTGRES
# ─────────────────────────────────────────────────────────────────────────
#  ΤΟ ΚΕΝΟ ΠΟΥ ΚΛΕΙΝΕΙ. Το αποθετήριο έχει δεκάδες φύλακες που ΔΙΑΒΑΖΟΥΝ
#  το SQL — ελέγχουν ονόματα στηλών, πολιτικές RLS, search_path, ανάποδες
#  αναφορές. Κανένας δεν το ΕΚΤΕΛΕΙ. Μια μετανάστευση με συντακτικό λάθος, με
#  στήλη που δεν υπάρχει ή με συνάρτηση που καλείται πριν οριστεί περνούσε το
#  CI ολόκληρο και έσκαγε στην παραγωγή, τη στιγμή του `db push`.
#
#  ΤΙ ΚΑΝΕΙ. Στήνει τοπική βάση, βάζει τη σκαλωσιά της πλατφόρμας (auth,
#  storage, vault, cron — όσα δίνει το Supabase και δεν υπάρχουν σε γυμνό
#  Postgres) και τρέχει ΚΑΘΕ μετανάστευση με τη σειρά. Μία αποτυχία, ένα
#  κόκκινο.
#
#  ΚΑΙ ΕΛΕΓΧΕΙ ΤΗΝ ΑΠΟΜΟΝΩΣΗ. Έγραφε εδώ, τίμια, «δεν ελέγχει συμπεριφορά RLS».
#  Πέντε φύλακες διαβάζουν τις πολιτικές ως ΚΕΙΜΕΝΟ· κανένας δεν ρωτούσε το
#  ίδιο το Postgres «βλέπει ο Α τα δεδομένα του Β;», που για SaaS πολλών
#  πελατών είναι Η ερώτηση. Το scripts/db/rls-probe.sql αλλάζει ρόλο σε
#  `authenticated`, ρωτά τη βάση σαν χρήστης και απαιτεί άρνηση σε κάθε ξένη
#  γραμμή. Χωρίς αυτό, καμία αλλαγή δικαιωμάτων δεν μπορεί να αποδειχθεί.
#
#  ΟΙ ΤΕΣΣΕΡΙΣ ΕΠΕΚΤΑΣΕΙΣ ΤΗΣ ΠΛΑΤΦΟΡΜΑΣ (pg_cron, pg_net, pg_stat_statements,
#  supabase_vault) σχολιάζονται στο τοπικό αντίγραφο: δεν υπάρχουν ως αρχεία
#  .so εδώ. Τα ΣΧΗΜΑΤΑ τους στήνονται από τη σκαλωσιά, ώστε ό,τι τα καλεί να
#  ελέγχεται κανονικά.
#
#  ΧΡΗΣΗ:  bash scripts/db-replay.sh
#  Απαιτεί: postgresql-16 εγκατεστημένο τοπικά (initdb, pg_ctl, psql).
# ═══════════════════════════════════════════════════════════════════════════
set -euo pipefail

# ── ΚΑΘΕ ΤΡΕΞΙΜΟ ΕΧΕΙ ΔΙΚΗ ΤΟΥ ΠΟΡΤΑ ΚΑΙ ΔΙΚΗ ΤΟΥ ΠΡΙΖΑ ────────────────────
# Η πόρτα ήταν καρφωμένη στο 5433 και η πρίζα του Unix στο /tmp — δηλαδή δύο
# σταθερά ονόματα, κοινά για όλα τα τρεξίματα. Ενα τρέξιμο που σκοτώθηκε
# απότομα (Ctrl-C, timeout, kill) άφηνε πίσω του ζωντανό διακομιστή· το επόμενο
# έβρισκε την πόρτα πιασμένη, έγραφε «could not start server» και σταματούσε.
# Ο φύλακας που δεν ξεκινά διαβάζεται ως φύλακας που δεν έχει τίποτα να πει.
#
# Η πρίζα ζει πλέον ΜΕΣΑ στον προσωρινό φάκελο του τρεξίματος, που σβήνει με το
# trap και το TCP κλείνει τελείως (`listen_addresses=''`): δεν υπάρχει πια
# κοινός πόρος για να συγκρουστεί κανείς. Δύο αντίγραφα του σεναρίου τρέχουν
# ταυτόχρονα χωρίς να ξέρουν το ένα για το άλλο.
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BIN="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)"
[ -n "$BIN" ] || { echo "✗ Δεν βρέθηκε PostgreSQL. Εγκατέστησε postgresql-16."; exit 1; }
export PATH="$BIN:$PATH"
WORK="$(mktemp -d)"
PGDATA="$WORK/pgdata"

cleanup() { "$BIN/pg_ctl" -D "$PGDATA" stop -m immediate >/dev/null 2>&1 || true; rm -rf "$WORK"; }
trap cleanup EXIT

# Ο Postgres αρνείται να τρέξει ως root, οπότε η βάση ανήκει στον χρήστη
# `postgres` όταν το σενάριο τρέχει με δικαιώματα root (CI, container).
AS=""
if [ "$(id -u)" = "0" ] && id postgres >/dev/null 2>&1; then
  AS="su postgres -s /bin/bash -c"
  chown -R postgres:postgres "$WORK"
fi
# Το `su` δεν κληρονομεί το PATH, οπότε οι διαδρομές γράφονται πλήρεις.
run_pg() { if [ -n "$AS" ]; then $AS "PATH=$BIN:\$PATH $1"; else bash -c "$1"; fi; }

run_pg "$BIN/initdb -D $PGDATA -U postgres --auth=trust" 
run_pg "$BIN/pg_ctl -D $PGDATA -o \"-k $WORK -c listen_addresses=''\" -l $PGDATA/log start" 
for _ in $(seq 1 20); do psql -h "$WORK" -U postgres -c 'select 1' >/dev/null 2>&1 && break; sleep 1; done

PSQL="psql -h $WORK -U postgres -v ON_ERROR_STOP=1 -q"
$PSQL -c 'create database posdb' >/dev/null
$PSQL -d posdb -f "$ROOT/scripts/db/platform-stub.sql" >/dev/null

# Τοπικό αντίγραφο χωρίς τις επεκτάσεις της πλατφόρμας.
MIG="$WORK/mig"; mkdir -p "$MIG"
for f in "$ROOT"/supabase/migrations/*.sql; do
  sed -E 's/^([[:space:]]*)(CREATE EXTENSION[^;]*"(pg_cron|pg_net|pg_stat_statements|supabase_vault)"[^;]*;)/\1-- [db-replay] \2/I' "$f" > "$MIG/$(basename "$f")"
done

fails=0; count=0
for f in $(ls "$MIG"/*.sql | sort); do
  count=$((count + 1))
  if ! out=$($PSQL -d posdb -f "$f" 2>&1); then
    fails=$((fails + 1))
    echo "✗ $(basename "$f")"
    echo "$out" | grep -m2 -E 'ERROR|DETAIL' | sed 's/^/    /'
  fi
done

if [ "$fails" -gt 0 ]; then
  echo ""
  echo "🔴 $fails από $count μεταναστεύσεις δεν τρέχουν."
  exit 1
fi

# ── ΚΑΙ ΑΝΤΕΧΕΙ Η ΚΑΘΕΜΙΑ ΔΕΥΤΕΡΗ ΕΚΤΕΛΕΣΗ; ─────────────────────────────────
# ΤΟ ΣΦΑΛΜΑ ΠΟΥ ΤΟ ΓΕΝΝΗΣΕ. Στις 19/08/2026 το deploy σταμάτησε στη δέκατη από
# δεκαέξι μεταναστεύσεις, σε ένα `add constraint` χωρίς φύλαξη· οι έξι επόμενες
# δεν έτρεξαν ποτέ. Ο φύλακας scripts/guard-idempotent-migrations.mjs διαβάζει
# από τότε το SQL και πιάνει ΑΥΤΟ το ένα ιδίωμα. Δεν πιάνει τα άλλα δέκα:
# πολιτική που ξαναδημιουργείται, συνάρτηση που αλλάζει τύπο επιστροφής, στήλη
# που μετονομάζεται. Αυτά τα βλέπει μόνο η ίδια η PostgreSQL.
#
# ΤΙ ΚΑΝΕΙ. Η posdb είναι τώρα στην τελική της κατάσταση. Για κάθε μετανάστευση
# φτιάχνει κλώνο της και ξανατρέχει ΜΟΝΟ αυτήν. Για μια νέα μετανάστευση, που
# είναι και η τελευταία, αυτό είναι ακριβώς «τρέξε την δύο φορές στη σειρά».
#
# ΚΑΣΤΑΝΙΑ, ΟΧΙ ΜΠΑΛΩΜΑ. Δέκα ιστορικές μεταναστεύσεις σκάνε και ΠΡΕΠΕΙ να
# σκάνε· ο λόγος καθεμιάς είναι γραμμένος στο baseline. Ο έλεγχος κοιτά και τις
# δύο κατευθύνσεις: νέα που σκάει είναι χρέος, παλιά που σταμάτησε να σκάει
# σημαίνει ότι το baseline πρέπει να κατέβει.
IDEM="$ROOT/scripts/db/idempotency-baseline.txt"
[ -f "$IDEM" ] || { echo "✗ Λείπει το $IDEM"; exit 1; }
KNOWN="$(grep -vE '^[[:space:]]*(#|$)' "$IDEM" | tr -d '\r')"

newdebt=0; healed=0; rechecked=0
for f in $(ls "$MIG"/*.sql | sort); do
  n="$(basename "$f")"
  listed=0; echo "$KNOWN" | grep -qxF "$n" && listed=1
  $PSQL -c "drop database if exists probe" >/dev/null
  $PSQL -c "create database probe template posdb" >/dev/null
  if out=$($PSQL -d probe -f "$f" 2>&1); then again=ok; else again=fail; fi
  rechecked=$((rechecked + 1))
  if [ "$again" = "fail" ] && [ "$listed" = "0" ]; then
    newdebt=$((newdebt + 1))
    echo "✗ $n δεν αντέχει δεύτερη εκτέλεση"
    echo "$out" | grep -m1 'ERROR' | sed 's/^psql[^ ]* //;s/^/    /'
  elif [ "$again" = "ok" ] && [ "$listed" = "1" ]; then
    healed=$((healed + 1))
    echo "✓ $n αντέχει πλέον δεύτερη εκτέλεση"
  fi
done
$PSQL -c "drop database if exists probe" >/dev/null

if [ "$newdebt" -gt 0 ]; then
  echo ""
  if [ "$newdebt" = "1" ]; then
    echo "🔴 Μία μετανάστευση σπάει αν ξανατρέξει. Ένα «db push --include-all», ένα"
  else
    echo "🔴 $newdebt μεταναστεύσεις σπάνε αν ξανατρέξουν. Ένα «db push --include-all», ένα"
  fi
  echo "   staging που ξαναχτίζεται ή μια εκτέλεση που κόπηκε στη μέση τις ξαναπερνά"
  echo "   και ο αγωγός σταματά εκεί: όσες ακολουθούν δεν τρέχουν ποτέ. Φύλαξε τις"
  echo "   εντολές (drop … if exists, create or replace, if not exists)."
  exit 1
fi
if [ "$healed" -gt 0 ]; then
  echo ""
  if [ "$healed" = "1" ]; then
    echo "🔴 Μία μετανάστευση του scripts/db/idempotency-baseline.txt δεν σκάει πια."
  else
    echo "🔴 $healed μεταναστεύσεις του scripts/db/idempotency-baseline.txt δεν σκάνε πια."
  fi
  echo "   Σβήσε τες από εκεί, μαζί με τον λόγο τους. Η καστάνια μόνο σφίγγει."
  exit 1
fi

# ── ΤΟ ΟΡΙΟ ΤΟΥ ΔΕΥΤΕΡΟΥ ΑΚΙΝΗΤΟΥ, ΠΡΩΤΟ ────────────────────────────────────
# Το δεύτερο ακίνητο θέλει συνδρομή και στη δοκιμή, για νέους λογαριασμούς (20261230200000).
if ! spout=$($PSQL -d posdb -f "$ROOT/scripts/db/second-property-probe.sql" 2>&1); then
  echo "🔴 Το όριο του δεύτερου ακινήτου δεν είναι αυτό που λένε οι Όροι:"
  echo "$spout" | grep -m3 -E 'ERROR|ΔΕΥΤΕΡΟ|ΑΝΟΙΧΤΗ ΠΟΡΤΑ' | sed 's/^/    /'
  exit 1
fi
eprobes=$(echo "$spout" | grep -c 'probe:' || true)

# ── ΚΑΙ ΜΕΤΑ Ο ΚΑΝΟΝΑΣ ΣΒΗΝΕΙ, ΜΟΝΟ ΣΤΗ ΒΑΣΗ ΤΗΣ ΔΟΚΙΜΗΣ (01/01/2027) ─────────
# Τα σενάρια από εδώ και κάτω ελέγχουν άλλα πράγματα (ποιος βλέπει τι, επιστολές,
# διορθώσεις) και φτιάχνουν λογαριασμούς της στιγμής με δύο και τρία ακίνητα. Από
# την 1/1/2027 ένας τέτοιος λογαριασμός έχει σωστά ένα: το σενάριο των φωτογραφιών
# κοκκίνισε την Πρωτοχρονιά με σωστή βάση. Ο κανόνας μόλις ελέγχθηκε όπως τον
# αφήνει η μετανάστευση, με την πραγματική ημερομηνία του· καμία μετανάστευση δεν
# αλλάζει.
$PSQL -d posdb -c "create or replace function public.trial_one_property_from() returns timestamptz
  language sql immutable set search_path = '' as 'select timestamptz ''infinity'''" >/dev/null

# ── ΦΤΑΝΟΥΝ ΟΙ ΕΠΙΣΤΟΛΕΣ ΕΝΕΡΓΟΠΟΙΗΣΗΣ; ΛΥΝΕΤΑΙ ΤΟ ΚΛΕΙΔΩΜΑ ΤΗΣ ΟΥΡΑΣ; ───────
# Στην παραγωγή το «Πρόσθεσε το πρώτο σου ακίνητο» δεν έφτασε ποτέ σε κανέναν:
# έμπαινε μέσα στο τριήμερο του welcome και η ουρά το έκοβε για πάντα. Και το
# κλείδωμα του προγραμματισμού δεν λυνόταν, γιατί το PostgREST το έπαιρνε σε
# μία σύνδεση και το «άφηνε» σε άλλη. Το σενάριο τρέχει τις ΠΡΑΓΜΑΤΙΚΕΣ
# lifecycle_enqueue και drain_email_outbox μέρα με τη μέρα. Τρέχει σε κλώνο,
# γιατί ανοίγει τον διακόπτη emails_live και γράφει ουρά. Και ΠΡΙΝ από το
# rls-probe, που δίνει σκόπιμα GRANT σε όλους τους πίνακες: εδώ ελέγχεται ότι
# το job_leases δεν έχει κανένα δικαίωμα για ρόλο πελάτη, όπως το αφήνει η
# μετανάστευση.
$PSQL -c "drop database if exists emailprobe" >/dev/null
$PSQL -c "create database emailprobe template posdb" >/dev/null
if ! eout=$($PSQL -d emailprobe -f "$ROOT/scripts/db/email-activation-probe.sql" 2>&1); then
  echo "🔴 Οι επιστολές ενεργοποίησης ή η μίσθωση της ουράς δεν κρατούν:"
  echo "$eout" | grep -m3 -E 'ERROR' | sed 's/^/    /'
  exit 1
fi
$PSQL -c "drop database if exists emailprobe" >/dev/null
eprobes=$(( eprobes + $(echo "$eout" | grep -c 'probe:' || true) ))

# ── Ο ANON ΔΕΝ ΑΓΓΙΖΕΙ ΠΙΝΑΚΑ ΧΡΗΣΤΗ ───────────────────────────────────────
# Πριν από το rls-probe, για τον ίδιο λόγο με το email-activation-probe: εκείνο
# δίνει σκόπιμα GRANT σε όλους τους πίνακες. Εδώ ελέγχονται τα δικαιώματα όπως
# τα αφήνουν τα migrations (20261110140000).
if ! aout=$($PSQL -d posdb -f "$ROOT/scripts/db/anon-grants-probe.sql" 2>&1); then
  echo "🔴 Ο anon έχει δικαίωμα εκεί που δεν πρέπει:"
  echo "$aout" | grep -m3 -E 'ERROR|ΕΚΘΕΣΗ' | sed 's/^/    /'
  exit 1
fi
eprobes=$(( eprobes + $(echo "$aout" | grep -c 'probe:' || true) ))

# ── ΠΟΙΟΣ ΒΛΕΠΕΙ ΤΙΣ ΦΩΤΟΓΡΑΦΙΕΣ ΑΠΟΓΡΑΦΗΣ ───────────────────────────────────
# Σε κλώνο, γιατί γράφει χρήστες, οργανισμό και αντικείμενα αποθήκευσης.
$PSQL -c "drop database if exists photoprobe" >/dev/null
$PSQL -c "create database photoprobe template posdb" >/dev/null
if ! pout=$($PSQL -d photoprobe -f "$ROOT/scripts/db/inventory-photos-probe.sql" 2>&1); then
  echo "🔴 Οι φωτογραφίες απογραφής δεν φαίνονται σε όποιον πρέπει:"
  echo "$pout" | grep -m3 -E 'ERROR|ΔΙΑΡΡΟΗ' | sed 's/^/    /'
  exit 1
fi
$PSQL -c "drop database if exists photoprobe" >/dev/null
eprobes=$(( eprobes + $(echo "$pout" | grep -c 'probe:' || true) ))
# Η έρευνα ιδιοκτητών (20261206120000): πίνακας μόνο της υπηρεσίας, κωδικός
# μίας χρήσης για νέο λογαριασμό, εξήντα ημέρες δοκιμής και στη βάση. Σε
# κλώνο ΠΡΙΝ από το rls-probe, που δίνει σκόπιμα GRANT σε όλους τους πίνακες:
# εδώ ελέγχεται ότι ο πίνακας ΔΕΝ ανοίγει σε anon/authenticated.
$PSQL -c "drop database if exists surveyprobe" >/dev/null
$PSQL -c "create database surveyprobe template posdb" >/dev/null
if ! svout=$($PSQL -d surveyprobe -f "$ROOT/scripts/db/survey-trial-probe.sql" 2>&1); then
  echo "🔴 Η δοκιμή της έρευνας ιδιοκτητών δεν κάνει όσα υπόσχεται η σελίδα:"
  echo "$svout" | grep -m3 -E 'ERROR|ΕΡΕΥΝΑ|ΑΝΟΙΧΤΗ ΠΟΡΤΑ' | sed 's/^/    /'
  exit 1
fi
$PSQL -c "drop database if exists surveyprobe" >/dev/null
eprobes=$(( eprobes + $(echo "$svout" | grep -c 'probe:' || true) ))

# ── ΟΙ ΔΙΟΡΘΩΣΕΙΣ ΦΤΑΝΟΥΝ ΣΕ ΟΣΟΥΣ ΑΦΟΡΟΥΝ, ΜΙΑ ΦΟΡΑ (20261222130000) ─────────
# Ποιος βλέπει ποια διόρθωση, ποιος παίρνει email και ότι δεύτερο δεν φεύγει.
# Σε κλώνο ΠΡΙΝ από το rls-probe: τα δικαιώματα ελέγχονται όπως τα αφήνει η μετανάστευση.
$PSQL -c "drop database if exists corrprobe" >/dev/null
$PSQL -c "create database corrprobe template posdb" >/dev/null
if ! cout=$($PSQL -d corrprobe -f "$ROOT/scripts/db/corrections-probe.sql" 2>&1); then
  echo "🔴 Οι διορθώσεις δεν φτάνουν σε όσους αφορούν, μία φορά:"
  echo "$cout" | grep -m3 -E 'ERROR|ΔΙΟΡΘΩΣΕΙΣ|ΔΙΑΡΡΟΗ|ΑΝΟΙΧΤΗ ΠΟΡΤΑ|ΔΙΠΛΟ' | sed 's/^/    /'
  exit 1
fi
$PSQL -c "drop database if exists corrprobe" >/dev/null
eprobes=$(( eprobes + $(echo "$cout" | grep -c 'probe:' || true) ))

# ── ΤΑ ΔΟΚΙΜΑΣΤΙΚΑ ΓΡΑΦΕΙΑ ΕΧΟΥΝ ΑΠΟΔΕΧΤΕΙ ΤΟΥΣ ΟΡΟΥΣ ───────────────────────
# Χωρίς αποδοχή των όρων επεξεργασίας (20261108090000) κανένα γραφείο δεν βλέπει
# πελάτη. Τα παρακάτω σενάρια ελέγχουν άλλα πράγματα, οπότε εδώ τα γραφεία και
# τα μέλη τους γεννιούνται με την τρέχουσα αποδοχή. Το firm-terms-probe τη
# βγάζει και ελέγχει την άρνηση. Μόνο στη βάση της δοκιμής· καμία μετανάστευση
# δεν το κάνει.
if $PSQL -d posdb -tAc "select to_regprocedure('private.firm_terms_version()') is not null" | grep -q t; then
  $PSQL -d posdb -c "alter table public.firms alter column terms_version set default private.firm_terms_version();
    alter table public.firm_members alter column terms_version set default private.firm_terms_version();" >/dev/null
fi

# ── ΒΛΕΠΕΙ Ο Α ΤΑ ΔΕΔΟΜΕΝΑ ΤΟΥ Β; ───────────────────────────────────────────
# Ο μόνος έλεγχος του αποθετηρίου που ρωτά το ίδιο το Postgres. Κάθε αποτυχία
# μέσα στο αρχείο σηκώνει exception, οπότε το ON_ERROR_STOP το κάνει κόκκινο.
if ! out=$($PSQL -d posdb -f "$ROOT/scripts/db/rls-probe.sql" 2>&1); then
  echo "🔴 Η απομόνωση δεδομένων ΔΕΝ κρατά:"
  echo "$out" | grep -m3 -E 'ERROR|ΔΙΑΡΡΟΗ|ΕΚΘΕΣΗ' | sed 's/^/    /'
  exit 1
fi
probes=$(( $(echo "$out" | grep -c 'probe:' || true) + eprobes ))

# ── ΤΑ ΛΟΓΙΣΤΙΚΑ ΓΡΑΦΕΙΑ: ΚΑΝΕΝΑ ΔΕΝ ΒΛΕΠΕΙ ΤΑ ΤΟΥ ΑΛΛΟΥ ───────────────────
# Στην ίδια βάση, μετά το rls-probe: διαβάζει ήδη το `probe.uid`.
if ! fpout=$($PSQL -d posdb -f "$ROOT/scripts/db/firm-probe.sql" 2>&1); then
  echo "🔴 Τα λογιστικά γραφεία δεν κρατούν όσα υπόσχονται:"
  echo "$fpout" | grep -m3 -E 'ERROR|ΔΙΑΡΡΟΗ|ΑΠΩΛΕΙΑ|ΠΑΡΑΒΙΑΣΗ|ΚΛΕΙΔΩΜΑ' | sed 's/^/    /'
  exit 1
fi
probes=$((probes + $(echo "$fpout" | grep -c 'probe:' || true)))
if ! fwout=$($PSQL -d posdb -f "$ROOT/scripts/db/firm-write-probe.sql" 2>&1); then
  echo "🔴 Τα επίπεδα εγγραφής των γραφείων δεν κρατούν:"
  echo "$fwout" | grep -m3 -E 'ERROR|ΔΙΑΡΡΟΗ|ΠΑΡΑΒΙΑΣΗ|ΠΙΝΑΚΑΣ|STORAGE' | sed 's/^/    /'
  exit 1
fi
probes=$((probes + $(echo "$fwout" | grep -c 'probe:' || true)))
# Ο ανεξάρτητος έλεγχος των γραφείων (04/11/2026): πρόσωπο, όχι token·
# ημερολόγιο χωρίς στοιχεία τρίτων· ιστορικό που μένει· δεύτερο βήμα.
if ! fsout=$($PSQL -d posdb -f "$ROOT/scripts/db/firm-security-probe.sql" 2>&1); then
  echo "🔴 Τα γραφεία δεν περνούν τον έλεγχο ασφάλειας:"
  echo "$fsout" | grep -m3 -E 'ERROR|ΔΙΑΡΡΟΗ|ΑΠΩΛΕΙΑ|ΑΝΟΙΧΤΗ ΠΟΡΤΑ' | sed 's/^/    /'
  exit 1
fi
probes=$((probes + $(echo "$fsout" | grep -c 'probe:' || true)))
# Πόσο κρατιούνται τα δύο ημερολόγια των γραφείων (20261105090000).
if ! frout=$($PSQL -d posdb -f "$ROOT/scripts/db/firm-retention-probe.sql" 2>&1); then
  echo "🔴 Τα ημερολόγια των γραφείων δεν κρατούν το όριο διατήρησης:"
  echo "$frout" | grep -m3 -E 'ERROR|ΔΙΑΤΗΡΗΣΗ|ΑΝΟΙΧΤΗ ΠΟΡΤΑ' | sed 's/^/    /'
  exit 1
fi
probes=$((probes + $(echo "$frout" | grep -c 'probe:' || true)))
# Η κλήρωση αξιολόγησης όπως οι Όροι (20261116173000): αποδοχή με «άνω των 18»,
# πίστωση με την αποδοχή, νέα κλήρωση στον ίδιο μήνα μετά τις 14 ημέρες.
if ! kpout=$($PSQL -d posdb -f "$ROOT/scripts/db/feedback-prize-probe.sql" 2>&1); then
  echo "🔴 Η κλήρωση αξιολόγησης δεν κάνει όσα γράφουν οι Όροι:"
  echo "$kpout" | grep -m3 -E 'ERROR|ΚΛΗΡΩΣΗ|ΑΝΟΙΧΤΗ ΠΟΡΤΑ' | sed 's/^/    /'
  exit 1
fi
probes=$((probes + $(echo "$kpout" | grep -c 'probe:' || true)))
# Πόσο κρατιούνται οι πίνακες καταγραφής (20261116172000).
if ! lrout=$($PSQL -d posdb -f "$ROOT/scripts/db/logs-retention-probe.sql" 2>&1); then
  echo "🔴 Το καθάρισμα των πινάκων καταγραφής δεν κρατά τα όρια:"
  echo "$lrout" | grep -m3 -E 'ERROR|ΔΙΑΤΗΡΗΣΗ|ΑΝΟΙΧΤΗ ΠΟΡΤΑ' | sed 's/^/    /'
  exit 1
fi
probes=$((probes + $(echo "$lrout" | grep -c 'probe:' || true)))
# Το χωνί της αξίας: πρώτο Ε2 μία φορά, λογαριασμοί ανά σκαλί, κλειστό στον
# περιηγητή (20261214120000). Μετά το rls-probe (διαβάζει το `probe.uid`).
if ! peout=$($PSQL -d posdb -f "$ROOT/scripts/db/product-events-once-probe.sql" 2>&1); then
  echo "🔴 Τα πρώτα σκαλιά δεν γράφονται μία φορά ή το χωνί δεν τα μετρά:"
  echo "$peout" | grep -m3 -E 'ERROR|ΔΙΠΛΟΤΥΠΟ|ΑΠΩΛΕΙΑ|ΧΩΝΙ|ΑΝΟΙΧΤΗ ΠΟΡΤΑ' | sed 's/^/    /'
  exit 1
fi
probes=$((probes + $(echo "$peout" | grep -c 'probe:' || true)))
# Το άνοιγμα του συνδέσμου λογιστή: καταγραφή, όριο, RLS (20261211100000).
# Μετά το rls-probe (διαβάζει το `probe.uid`), σε συναλλαγή που αναιρείται.
if ! alout=$($PSQL -d posdb -f "$ROOT/scripts/db/accountant-link-log-probe.sql" 2>&1); then
  echo "🔴 Το άνοιγμα του συνδέσμου λογιστή δεν καταγράφεται ή δεν έχει όριο:"
  echo "$alout" | grep -m3 -E 'ERROR|ΚΑΤΑΓΡΑΦΗ|ΟΡΙΟ|ΔΙΑΡΡΟΗ|ΠΑΡΑΒΙΑΣΗ|ΓΚΠΔ|ΔΙΑΤΗΡΗΣΗ|ΑΝΟΙΧΤΗ ΠΟΡΤΑ' | sed 's/^/    /'
  exit 1
fi
probes=$((probes + $(echo "$alout" | grep -c 'probe:' || true)))
# Ο μήνας για φίλο που πληρώνει μετρά πληρωμένη συνδρομή, όχι διακόπτη (20261217120000).
# Μετά το rls-probe (διαβάζει το `probe.uid`), σε συναλλαγή που αναιρείται.
if ! rpout=$($PSQL -d posdb -f "$ROOT/scripts/db/referral-pro-probe.sql" 2>&1); then
  echo "🔴 Ο μήνας «φίλος που πληρώνει» δεν μετρά τη συνδρομή:"
  echo "$rpout" | grep -m3 -E 'ERROR|ΦΙΛΟΣ ΠΟΥ ΠΛΗΡΩΝΕΙ' | sed 's/^/    /'
  exit 1
fi
probes=$((probes + $(echo "$rpout" | grep -c 'probe:' || true)))
# Οι μετρήσεις του διαχειριστή μέσα στην εφαρμογή: μόνο app_admins με δεύτερο
# βήμα, μόνο πλήθη (20261221120000). Μετά το rls-probe (διαβάζει το `probe.uid`
# και το `request.jwt.claims`), σε συναλλαγή που αναιρείται.
if ! maout=$($PSQL -d posdb -f "$ROOT/scripts/db/metrics-admin-probe.sql" 2>&1); then
  echo "🔴 Οι μετρήσεις του διαχειριστή δεν κρατούν την πόρτα ή τα πλήθη:"
  echo "$maout" | grep -m3 -E 'ERROR|ΑΝΟΙΧΤΗ ΠΟΡΤΑ|ΕΛΛΕΙΨΗ|ΕΒΔΟΜΑΔΕΣ|ΧΩΝΙ|ΠΡΟΣΚΛΗΣΕΙΣ|ΠΑΚΕΤΑ|ΔΙΑΡΡΟΗ' | sed 's/^/    /'
  exit 1
fi
probes=$((probes + $(echo "$maout" | grep -c 'probe:' || true)))
if ! dlout=$($PSQL -d posdb -f "$ROOT/scripts/db/demo-logistis-probe.sql" 2>&1); then
  echo "🔴 Το scripts/db/demo-logistis.sql δεν τρέχει πάνω στο σχήμα:"
  echo "$dlout" | grep -m3 -E 'ERROR|DEMO' | sed 's/^/    /'
  exit 1
fi
probes=$((probes + $(echo "$dlout" | grep -c 'probe:' || true)))
# Χωρίς αποδοχή των όρων επεξεργασίας, κανένας πελάτης (20261108090000).
if ! ftout=$($PSQL -d posdb -f "$ROOT/scripts/db/firm-terms-probe.sql" 2>&1); then
  echo "🔴 Γραφείο χωρίς αποδοχή των όρων βλέπει πελάτες:"
  echo "$ftout" | grep -m3 -E 'ERROR|ΑΝΟΙΧΤΗ ΠΟΡΤΑ' | sed 's/^/    /'
  exit 1
fi
probes=$((probes + $(echo "$ftout" | grep -c 'probe:' || true)))
# Ο λογιστής δεν πληρώνει (20261221170000): δωρεάν προσκλήσεις για γραφείο με
# ΑΦΜ και όρους, όρια, ανταμοιβή με 10 ενεργούς πελάτες. Μετά το rls-probe.
if ! ffout=$($PSQL -d posdb -f "$ROOT/scripts/db/firm-free-probe.sql" 2>&1); then
  echo "🔴 Το δωρεάν γραφείο ή η ανταμοιβή του δεν κάνουν όσα υπόσχονται:"
  echo "$ffout" | grep -m3 -E 'ERROR|ΑΝΟΙΧΤΗ ΠΟΡΤΑ|ΑΠΩΛΕΙΑ|ΟΡΙΟ|ΑΝΤΑΜΟΙΒΗ|ΔΙΑΡΡΟΗ' | sed 's/^/    /'
  exit 1
fi
probes=$((probes + $(echo "$ffout" | grep -c 'probe:' || true)))
# Το ενοίκιο του μήνα βγαίνει χωρίς να ανοίξει κανείς οθόνη (20261230235000).
if ! riout=$($PSQL -d posdb -f "$ROOT/scripts/db/rent-instalments-probe.sql" 2>&1); then
  echo "🔴 Οι δόσεις ενοικίου δεν βγαίνουν όπως λέει η οθόνη:"
  echo "$riout" | grep -m3 -E 'ERROR|ΔΟΣΕΙΣ|ΑΝΟΙΧΤΗ ΠΟΡΤΑ' | sed 's/^/    /'
  exit 1
fi
probes=$((probes + $(echo "$riout" | grep -c 'probe:' || true)))
# Ο πελάτης που γράφτηκε από τον σύνδεσμο του γραφείου (20261230220000).
if ! frefout=$($PSQL -d posdb -f "$ROOT/scripts/db/firm-referral-probe.sql" 2>&1); then
  echo "🔴 Η πρόσκληση του γραφείου δεν κάνει όσα υπόσχεται:"
  echo "$frefout" | grep -m3 -E 'ERROR|ΑΝΟΙΧΤΗ ΠΟΡΤΑ|ΔΙΑΡΡΟΗ|ΠΡΟΣΚΛΗΣΗ ΓΡΑΦΕΙΟΥ' | sed 's/^/    /'
  exit 1
fi
probes=$((probes + $(echo "$frefout" | grep -c 'probe:' || true)))
# Τι βλέπει ο λογιστής για τον πελάτη του (20261230237000).
if ! fcvout=$($PSQL -d posdb -f "$ROOT/scripts/db/firm-client-view-probe.sql" 2>&1); then
  echo "🔴 Ο λογιστής δεν βλέπει τον πελάτη του όπως πρέπει:"
  echo "$fcvout" | grep -m3 -E 'ERROR|ΑΝΟΙΧΤΗ ΠΟΡΤΑ|ΔΙΑΡΡΟΗ|ΟΨΗ ΠΕΛΑΤΗ' | sed 's/^/    /'
  exit 1
fi
probes=$((probes + $(echo "$fcvout" | grep -c 'probe:' || true)))
# myDATA μέσω λογιστή (20261123100000): δύο λογιστές, δύο πελάτες, ένας ξένος.
# Μετά το rls-probe (διαβάζει το `probe.uid`), σε συναλλαγή που αναιρείται.
if ! mdout=$($PSQL -d posdb -f "$ROOT/scripts/db/mydata-probe.sql" 2>&1); then
  echo "🔴 Η σύνδεση myDATA δεν κρατά όσα υπόσχεται:"
  echo "$mdout" | grep -m3 -E 'ERROR|ΔΙΑΡΡΟΗ|ΑΝΟΙΧΤΗ ΠΟΡΤΑ|ΠΑΡΑΒΙΑΣΗ|ΚΛΕΙΔΙ|ΓΚΠΔ|ΑΚΡΙΒΕΙΑ' | sed 's/^/    /'
  exit 1
fi
probes=$((probes + $(echo "$mdout" | grep -c 'probe:' || true)))
# Ενοίκιο μέσω τράπεζας (20261208110000): IBAN είσπραξης και αντιστοιχίσεις
# μόνο του ιδιοκτήτη, δικαιούχος στην πύλη μόνο για τον δικό του IBAN.
if ! rbout=$($PSQL -d posdb -f "$ROOT/scripts/db/rent-bank-probe.sql" 2>&1); then
  echo "🔴 Το ενοίκιο μέσω τράπεζας δεν κρατά την απομόνωση:"
  echo "$rbout" | grep -m3 -E 'ERROR|ΔΙΑΡΡΟΗ|ΓΚΠΔ' | sed 's/^/    /'
  exit 1
fi
probes=$((probes + $(echo "$rbout" | grep -c 'probe:' || true)))
# Πύλη ενοικιαστή, φάση 2 (20261211160000): λάθος, ανακλημένο ή ληγμένο κουπόνι
# τίποτα, ο Α δεν βλέπει τον Β, έγγραφο χωρίς κοινοποίηση αόρατο, επικοινωνία
# μόνο με ρητό άνοιγμα, φωτογραφίες του παλιού κουπονιού στον ιδιοκτήτη (F1).
if ! p2out=$($PSQL -d posdb -f "$ROOT/scripts/db/portal-phase2-probe.sql" 2>&1); then
  echo "🔴 Η πύλη ενοικιαστή δεν κρατά την απομόνωση:"
  echo "$p2out" | grep -m3 -E 'ERROR|ΔΙΑΡΡΟΗ|ΑΝΟΙΧΤΗ ΠΟΡΤΑ|ΓΚΠΔ|F1' | sed 's/^/    /'
  exit 1
fi
probes=$((probes + $(echo "$p2out" | grep -c 'probe:' || true)))
# myDATA από τον ίδιο τον ιδιοκτήτη (20261207100000), στην ίδια βάση.
if ! msout=$($PSQL -d posdb -f "$ROOT/scripts/db/mydata-self-probe.sql" 2>&1); then
  echo "🔴 Η σύνδεση myDATA του ίδιου δεν κρατά όσα υπόσχεται:"
  echo "$msout" | grep -m3 -E 'ERROR|ΔΙΑΡΡΟΗ|ΑΝΟΙΧΤΗ ΠΟΡΤΑ|ΠΑΡΑΒΙΑΣΗ|ΚΛΕΙΔΙ|ΓΚΠΔ|ΑΠΩΛΕΙΑ|ΣΥΝΔΕΣΗ|ΑΝΤΛΗΣΗ|ΑΠΟΣΥΝΔΕΣΗ' | sed 's/^/    /'
  exit 1
fi
probes=$((probes + $(echo "$msout" | grep -c 'probe:' || true)))
# Η καθημερινή αυτόματη άντληση myDATA (απόφαση ιδιοκτήτη 11/12/2026): ποιος
# επιλέγεται, νέα αποδοχή, μίσθωση «auto», αρχείο εκτελέσεων και υγεία.
if ! maout=$($PSQL -d posdb -f "$ROOT/scripts/db/mydata-auto-probe.sql" 2>&1); then
  echo "🔴 Η αυτόματη άντληση myDATA δεν κρατά όσα υπόσχεται:"
  echo "$maout" | grep -m3 -E 'ERROR|ΑΝΟΙΧΤΗ ΠΟΡΤΑ|ΕΠΙΛΟΓΗ|ΣΥΝΑΙΝΕΣΗ|ΛΟΓΙΣΤΗΣ|ΚΛΕΙΔΙ|ΑΡΧΗ|ΑΡΧΕΙΟ|ΟΘΟΝΗ|ΚΟΥΜΠΙ|ΥΓΕΙΑ' | sed 's/^/    /'
  exit 1
fi
probes=$((probes + $(echo "$maout" | grep -c 'probe:' || true)))
# Το όριο του «Ελέγχου σύνδεσης» myDATA (20261208100000): 5 την ώρα, 3 ονόματα το
# εικοσιτετράωρο, ανά χρήστη, μόνο ρόλος υπηρεσίας, καθαρισμός στις 48 ώρες.
if ! mgout=$($PSQL -d posdb -f "$ROOT/scripts/db/mydata-test-gate-probe.sql" 2>&1); then
  echo "🔴 Το όριο του ελέγχου σύνδεσης myDATA δεν κρατά όσα υπόσχεται:"
  echo "$mgout" | grep -m3 -E 'ERROR|ΟΡΙΟ|ΟΝΟΜΑΤΑ|ΚΑΘΑΡΙΣΜΑ|ΜΟΡΦΗ|ΔΙΑΡΡΟΗ|ΑΝΟΙΧΤΗ ΠΟΡΤΑ|RLS' | sed 's/^/    /'
  exit 1
fi
probes=$((probes + $(echo "$mgout" | grep -c 'probe:' || true)))
# Η αναίρεση του ιδιοκτήτη: σήμερα και χθες, με τη μέρα της Αθήνας (20261109100000).
if ! fuout=$($PSQL -d posdb -f "$ROOT/scripts/db/owner-undo-day-probe.sql" 2>&1); then
  echo "🔴 Η αναίρεση του ιδιοκτήτη δεν κρατά το σήμερα και το χθες της Αθήνας:"
  echo "$fuout" | grep -m3 -E 'ERROR|ΩΡΑ UTC|ΠΑΡΑΘΥΡΟ|ΑΡΧΕΙΟ|ΠΑΡΑΒΙΑΣΗ|ΗΜΕΡΟΜΗΝΙΑ' | sed 's/^/    /'
  exit 1
fi
probes=$((probes + $(echo "$fuout" | grep -c 'probe:' || true)))
# Σειρά διάθεσης και υποστήριξη, όπως τις λένε οι Όροι (20261110134000).
if ! eaout=$($PSQL -d posdb -f "$ROOT/scripts/db/early-access-probe.sql" 2>&1); then
  echo "🔴 Η σειρά διάθεσης της εφαρμογής κινητού δεν κρατά:"
  echo "$eaout" | grep -m3 -E 'ERROR|ΣΕΙΡΑ|ΔΙΠΛΗ|ΧΑΜΕΝΗ|ΣΗΜΕΙΩΣΗ|ΑΤΕΛΕΙΩΤΗ|ΜΟΝΙΜΗ|ΠΑΡΑΒΙΑΣΗ|ΥΠΟΣΤΗΡΙΞΗ|ΚΛΕΙΔΩΜΑ|ΠΡΟΩΘΗΣΗ' | sed 's/^/    /'
  exit 1
fi
probes=$((probes + $(echo "$eaout" | grep -c 'probe:' || true)))
# Η ίδια μετάβαση πάνω σε βάση με το πρώτο της σχέδιο (το staging, 10/11/2026).
if ! euout=$($PSQL -d posdb -f "$ROOT/scripts/db/early-access-upgrade-probe.sql" 2>&1); then
  echo "🔴 Η μετάβαση 20261110134000 δεν εφαρμόζεται πάνω από το πρώτο της σχέδιο:"
  echo "$euout" | grep -m3 -E 'ERROR|ΑΝΑΒΑΘΜΙΣΗ' | sed 's/^/    /'
  exit 1
fi
probes=$((probes + $(echo "$euout" | grep -c 'probe:' || true)))

# ── ΔΕΧΕΤΑΙ Η ΒΑΣΗ ΤΙΣ ΓΡΑΜΜΕΣ ΟΠΩΣ ΤΙΣ ΧΤΙΖΕΙ Η ΕΦΑΡΜΟΓΗ; ─────────────────────
# Το rls-probe γράφει γραμμές με το χέρι. Οι γραμμές της εφαρμογής όμως τις
# χτίζει το lib/data· από εκεί ήρθαν τα null σε NOT NULL που έφτασαν στην
# παραγωγή (#423, PROPERWISE-9). Το scripts/db/write-flows.ts καλεί τις
# πραγματικές συναρτήσεις εγγραφής με πελάτη που καταγράφει και τυπώνει το
# αντίστοιχο SQL· εδώ τρέχει ως `authenticated`, σε κλώνο, γιατί γράφει.
WF="$WORK/write-flows.sql"
if ! (cd "$ROOT" && npx --no-install tsx scripts/db/write-flows.ts > "$WF"); then
  echo "🔴 Οι ροές εγγραφής δεν παράχθηκαν (scripts/db/write-flows.ts)."
  exit 1
fi
$PSQL -c "drop database if exists writeprobe" >/dev/null
$PSQL -c "create database writeprobe template posdb" >/dev/null
if ! wout=$($PSQL -d writeprobe -f "$WF" 2>&1); then
  echo "🔴 Μια εγγραφή της εφαρμογής δεν περνά στη βάση, ή περνά εκεί που δεν πρέπει:"
  echo "$wout" | grep -m3 -E 'ERROR|ΡΟΗ|ΔΙΑΡΡΟΗ' | sed 's/^/    /'
  exit 1
fi
$PSQL -c "drop database if exists writeprobe" >/dev/null
wflows=$(echo "$wout" | grep -c 'write-flow:' || true)

# ── ΤΙ ΜΠΟΡΕΙ ΝΑ ΚΑΛΕΣΕΙ ΚΑΠΟΙΟΣ ΧΩΡΙΣ ΛΟΓΑΡΙΑΣΜΟ ──────────────────────────
# Κάθε SECURITY DEFINER παρακάμπτει την RLS. Όσες φτάνουν στον ανώνυμο πρέπει
# να είναι ονομαστικά γραμμένες, με τον λόγο τους.
if ! sout=$($PSQL -d posdb -f "$ROOT/scripts/db/anon-surface.sql" 2>&1); then
  echo "🔴 Η δημόσια επιφάνεια της βάσης άλλαξε:"
  echo "$sout" | grep -m6 -E 'ERROR|ΝΕΑ|ΓΡΑΜΜΕΣ|SECURITY' | sed 's/^/    /'
  exit 1
fi
probes=$((probes + $(echo "$sout" | grep -c 'probe:' || true)))

# ── ΤΑ ΔΙΑΚΡΙΤΙΚΑ «ΠΛΗΡΩΣΑ» ΔΕΝ ΦΤΑΝΟΥΝ ΣΤΟΝ ΠΕΡΙΗΓΗΤΗ ─────────────────────
# Μόνο ο service role: ο χρήστης ούτε τα βλέπει ούτε τα γράφει (scripts/db/pay-token-probe.sql).
if ! pout=$($PSQL -d posdb -f "$ROOT/scripts/db/pay-token-probe.sql" 2>&1); then
  echo "🔴 Τα διακριτικά «Πλήρωσα» δεν είναι κλειστά όπως ορίζει η μετανάστευσή τους:"
  echo "$pout" | grep -m3 -E 'ERROR|ΔΙΑΡΡΟΗ|ΣΧΗΜΑ' | sed 's/^/    /'
  exit 1
fi
probes=$((probes + $(echo "$pout" | grep -c 'probe:' || true)))

# ── ΠΕΑ: ΕΚΔΟΣΗ ΟΧΙ ΜΕΤΑ ΤΗ ΛΗΞΗ ΚΑΙ Η ΜΕΤΑΦΟΡΑ ΑΠΟ ΤΟ ΗΜΕΡΟΛΟΓΙΟ ────────────
# Ξανατρέχει τη μεταφορά πάνω σε δεδομένα δοκιμής (scripts/db/pea-probe.sql).
if ! peaout=$(cd "$ROOT" && $PSQL -d posdb -f "$ROOT/scripts/db/pea-probe.sql" 2>&1); then
  echo "🔴 Οι στήλες ΠΕΑ ή η μεταφορά της λήξης δεν κάνουν ό,τι λένε:"
  echo "$peaout" | grep -m3 -E 'ERROR|ΣΧΗΜΑ|ΜΕΤΑΦΟΡΑ' | sed 's/^/    /'
  exit 1
fi
probes=$((probes + $(echo "$peaout" | grep -c 'probe:' || true)))

# ── ΟΙ ΣΤΗΛΕΣ ΤΟΥ ΔΙΑΚΟΜΙΣΤΗ ΔΕΝ ΓΡΑΦΟΝΤΑΙ ΑΠΟ ΤΟΝ ΠΕΛΑΤΗ ──────────────────
# Επιβεβαίωση email υπενθυμίσεων, κύκλος χρέωσης, προθεσμία διαγραφής, θέση
# στην ομάδα, αίτημα και σύνδεση λογιστή: ο `authenticated` τα στέλνει και η
# βάση τα αγνοεί· η νόμιμη ροή (συναρτήσεις, service_role) γράφει
# (scripts/db/server-columns-probe.sql).
if ! cout=$($PSQL -d posdb -f "$ROOT/scripts/db/server-columns-probe.sql" 2>&1); then
  echo "🔴 Ο πελάτης γράφει στήλη που ανήκει στον διακομιστή, ή η νόμιμη ροή δεν γράφει πια:"
  echo "$cout" | grep -m3 -E 'ERROR|ΔΙΑΡΡΟΗ|ΡΟΗ' | sed 's/^/    /'
  exit 1
fi
probes=$((probes + $(echo "$cout" | grep -c 'probe:' || true)))

# ── Η ΑΠΟΤΥΧΗΜΕΝΗ ΠΛΗΡΩΜΗ ΕΧΕΙ ΟΡΙΟ ΚΑΙ Η ΕΠΙΣΤΡΟΦΗ ΚΛΕΙΝΕΙ ΤΗΝ ΠΡΟΣΒΑΣΗ ──────
# Οι στήλες χάρης και ανάκλησης (20261112190000) δεν γράφονται από τον πελάτη
# και η `user_plan_rank` κρίνει τη χάρη χωρίς να περιμένει γεγονός
# (scripts/db/billing-grace-probe.sql, έλεγχος ετοιμότητας πληρωμών 12/11/2026).
if ! gout=$($PSQL -d posdb -f "$ROOT/scripts/db/billing-grace-probe.sql" 2>&1); then
  echo "🔴 Η χάρη της αποτυχημένης πληρωμής ή οι στήλες της δεν κρατούν:"
  echo "$gout" | grep -m3 -E 'ERROR|ΔΙΑΡΡΟΗ|ΡΟΗ|ΧΑΡΗ|ΣΧΗΜΑ' | sed 's/^/    /'
  exit 1
fi
probes=$((probes + $(echo "$gout" | grep -c 'probe:' || true)))

# ── ΞΕΡΕΙ Η ΥΓΕΙΑ ΤΗΣ ΤΡΟΦΟΔΟΣΙΑΣ ΤΙ ΔΕΝ ΗΡΘΕ; ──────────────────────────────
# Η `market_feed_health()` έλεγε «εντάξει, 8 από 8» στις 18/10/2026 πάνω σε
# γραμμή χωρίς δύο σειρές του καταλόγου. Το scripts/db/market-feed-probe.sql τη
# ρωτά πάνω σε γραμμές με το σχήμα της παραγωγής, μέσα σε συναλλαγή που
# ακυρώνεται: τα επόμενα βήματα βρίσκουν τη βάση όπως ήταν.
if ! fout=$($PSQL -d posdb -f "$ROOT/scripts/db/market-feed-probe.sql" 2>&1); then
  echo "🔴 Η υγεία της τροφοδοσίας επιτοκίων δεν κρίνει όπως ορίζει η μετανάστευσή της:"
  echo "$fout" | grep -m3 -E 'ERROR|market_feed_health' | sed 's/^/    /'
  exit 1
fi
feeds=$(echo "$fout" | grep -c 'market-feed:' || true)

# ── ΤΡΕΧΕΙ ΑΚΟΜΗ ΤΟ ΣΕΝΑΡΙΟ ΤΟΥ STAGING; ────────────────────────────────────
# Το scripts/db/staging-demo.sql γεμίζει λογαριασμό δοκιμών με μια ολόκληρη
# χρονιά. Γράφτηκε μία φορά και θα σάπιζε στην πρώτη μετονομασία στήλης — όπως
# σάπισε ήδη ένα λεκτικό που υποσχόταν αρχεία που δεν υπήρχαν. Εδώ τρέχει σε
# κάθε έλεγχο, οπότε δεν μπορεί να αποκλίνει από το σχήμα σιωπηλά.
$PSQL -d posdb -c "insert into auth.users(id,email) values (gen_random_uuid(),'demo@properwise.gr')" >/dev/null
if ! out=$($PSQL -d posdb -f "$ROOT/scripts/db/staging-demo.sql" 2>&1); then
  echo "🔴 Το σενάριο του staging δεν τρέχει πια πάνω στο σχήμα:"
  echo "$out" | grep -m3 -E 'ERROR|DETAIL' | sed 's/^/    /'
  exit 1
fi

# ── ΣΥΜΦΩΝΕΙ Η ΒΑΣΗ ΜΕ ΤΗΝ ΕΦΑΡΜΟΓΗ; ────────────────────────────────────────
# Τα νούμερα του Προγράμματος Πρόσκλησης ζουν σε ΔΥΟ σημεία: στο
# lib/referral/referral.ts και μέσα στην `claim_referral_bonus` και την
# `private.referral_settle`. Έχουν ήδη αποκλίνει μία φορά — η οθόνη υποσχόταν
# έναν μήνα και η βάση έδινε δύο. Ο στόχος όγκου του μήνα έφυγε (20261217120000)·
# η ανταμοιβή του ιδιοκτήτη περιμένει PAID_FRIEND_HOLD_DAYS ημέρες από την πληρωμή.
TS_VOL=$(node -e "const w=+require('fs').readFileSync('$ROOT/lib/legal/withdrawalLabels.ts','utf8').match(/WITHDRAWAL_DAYS\s*=\s*(\d+)/)[1];const r=+require('fs').readFileSync('$ROOT/lib/referral/referral.ts','utf8').match(/REFUND_SETTLE_DAYS = (\d+)/)[1];console.log(w+r)")
TS_PRO=$(grep -oE 'PRO_PAID_TARGET = [0-9]+'     "$ROOT/lib/referral/referral.ts" | grep -oE '[0-9]+')
SRC=$(psql -h "$WORK" -U postgres -d posdb -X -A -t \
  -c "select prosrc from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='claim_referral_bonus'" \
  | grep -vE "^\s*--")
DB_VOL=$(psql -h "$WORK" -U postgres -d posdb -X -A -t \
  -c "select prosrc from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='private' and p.proname='referral_settle'" \
  | grep -oE "v_hold_days +int := [0-9]+" | grep -oE '[0-9]+$' || true)
DB_PRO=$(echo "$SRC" | grep -oE "'pro_paid'     then v_target := [0-9]+" | grep -oE '[0-9]+$' || true)

# Το ίδιο για τις ημέρες της δοκιμής: ζούσαν χειρόγραφες ως `interval '30
# days'` μέσα στο σώμα της `user_plan_rank`, όπου δεν τις βλέπει κανείς. Μια
# απόκλιση εκεί σημαίνει ότι η οθόνη μετρά αλλιώς από τη βάση — και η βάση
# είναι που κόβει το «Προσθήκη ακινήτου».
# Αγκυρωμένο στην αρχή της γραμμής: το `SURVEY_TRIAL_DAYS` (20261206120000)
# ταιριάζει κι αυτό στο σκέτο «TRIAL_DAYS = ».
TS_TRIAL=$(grep -oE '^export const TRIAL_DAYS = [0-9]+' "$ROOT/lib/billing/plans.ts" | grep -oE '[0-9]+')
DB_TRIAL=$(psql -h "$WORK" -U postgres -d posdb -X -A -t -c "select public.trial_days()" | tr -d '[:space:]')

# ΚΑΙ Η ΔΟΚΙΜΗ ΤΗΣ ΕΡΕΥΝΑΣ (20261206120000): η σελίδα λέει `SURVEY_TRIAL_DAYS`
# και «λήγει σε `SURVEY_CODE_DAYS` ημέρες»· η βάση δίνει και κόβει με τις δικές της.
TS_STRIAL=$(grep -oE '^export const SURVEY_TRIAL_DAYS = [0-9]+' "$ROOT/lib/billing/plans.ts" | grep -oE '[0-9]+')
DB_STRIAL=$(psql -h "$WORK" -U postgres -d posdb -X -A -t -c "select public.survey_trial_days()" | tr -d '[:space:]')
TS_SCODE=$(grep -oE '^export const SURVEY_CODE_DAYS = [0-9]+' "$ROOT/lib/erevna/code.ts" | grep -oE '[0-9]+')
DB_SCODE=$(psql -h "$WORK" -U postgres -d posdb -X -A -t -c "select public.survey_code_days()" | tr -d '[:space:]')

# ΚΑΙ ΟΙ ΗΜΕΡΕΣ ΧΑΡΗΣ ΤΗΣ ΑΠΟΤΥΧΗΜΕΝΗΣ ΠΛΗΡΩΜΗΣ (20261112190000). Η οθόνη λέει
# «ως τις …» με το `PAST_DUE_GRACE_DAYS`· η βάση κόβει με την
# `past_due_grace_days()`. Μια απόκλιση σημαίνει ότι η κάρτα υπόσχεται άλλη μέρα
# από αυτήν που κλείνει το πακέτο.
TS_GRACE=$(grep -oE 'PAST_DUE_GRACE_DAYS = [0-9]+' "$ROOT/lib/billing/subscription.ts" | grep -oE '[0-9]+')
DB_GRACE=$(psql -h "$WORK" -U postgres -d posdb -X -A -t -c "select public.past_due_grace_days()" | tr -d '[:space:]')


# ΚΑΙ Η ΣΕΙΡΑ ΤΩΝ ΠΑΚΕΤΩΝ. Το `public.plan_rank` κρίνει τι βλέπει ο χρήστης μέσα
# στη βάση (όρια ακινήτων, κλειδωμένες καρτέλες)· το `PLAN_ORDER` κρίνει τα ίδια
# στην οθόνη. Ενα πακέτο που θα μπει αύριο σε ΕΝΑ από τα δύο —ή θα μπει σε άλλη
# θέση— δεν βγάζει κανένα σφάλμα: βγάζει οθόνη που υπόσχεται και βάση που κόβει.
TS_RANKS=$(grep -oE "PLAN_ORDER: PlanId\[\] = \[[^]]*\]" "$ROOT/lib/billing/plans.ts" \
  | grep -oE "'[a-z]+'" | tr -d "'" | awk '{printf "%s:%d ", $0, NR-1}' | sed 's/ $//')
TS_PLANS=$(grep -oE "PLAN_ORDER: PlanId\[\] = \[[^]]*\]" "$ROOT/lib/billing/plans.ts" \
  | grep -oE "'[a-z]+'" | paste -sd, -)
DB_RANKS=$(psql -h "$WORK" -U postgres -d posdb -X -A -t -c \
  "select string_agg(p || ':' || public.plan_rank(p), ' ' order by i) from unnest(array[$TS_PLANS]) with ordinality t(p, i)" \
  | sed 's/^ *//;s/ *$//')

# ΚΑΙ ΟΙ ΤΙΜΕΣ. Το `charge_upcoming` ανακοινώνει ΠΟΣΟ θα φύγει από την κάρτα και
# το ποσό το γράφει η βάση: το κείμενο του email τρέχει σε συνάρτηση άκρης, που
# δεν βλέπει το lib/billing/plans.ts. Μια αύξηση τιμής σε ΕΝΑ από τα δύο σημεία
# δεν βγάζει κανένα σφάλμα — βγάζει email που ανακοινώνει λάθος χρέωση.
TS_PRICES=$(node -e "
const s = require('fs').readFileSync('$ROOT/lib/billing/plans.ts', 'utf8');
const out = [];
for (const m of s.matchAll(/id: '([a-z]+)',.*?priceMonthly: ([0-9.]+), priceAnnual: ([0-9.]+)/g))
  out.push(m[1] + ':' + Number(m[2]).toFixed(2) + ':' + Number(m[3]).toFixed(2));
console.log(out.join(' '));
")
DB_PRICES=$(psql -h "$WORK" -U postgres -d posdb -X -A -t -c \
  "select string_agg(p || ':' || to_char(public.plan_price(p, 'monthly'), 'FM990.00') || ':' || to_char(public.plan_price(p, 'annual'), 'FM990.00'), ' ' order by i) from unnest(array[$TS_PLANS]) with ordinality t(p, i)" \
  | sed 's/^ *//;s/ *$//')

drift=0
[ "$TS_VOL" = "$DB_VOL" ] || { echo "✗ ημέρες αναμονής του μήνα φίλου: εφαρμογή $TS_VOL, βάση ${DB_VOL:-—}"; drift=1; }
[ "$TS_PRO" = "$DB_PRO" ] || { echo "✗ στόχος συνδρομητών: εφαρμογή $TS_PRO, βάση ${DB_PRO:-—}"; drift=1; }
[ "$TS_TRIAL" = "$DB_TRIAL" ] || { echo "✗ ημέρες δοκιμής: εφαρμογή $TS_TRIAL, βάση ${DB_TRIAL:-—}"; drift=1; }
[ "$TS_STRIAL" = "$DB_STRIAL" ] || { echo "✗ ημέρες δοκιμής της έρευνας: εφαρμογή ${TS_STRIAL:-—}, βάση ${DB_STRIAL:-—}"; drift=1; }
[ "$TS_SCODE" = "$DB_SCODE" ] || { echo "✗ ημέρες ισχύος του κωδικού της έρευνας: εφαρμογή ${TS_SCODE:-—}, βάση ${DB_SCODE:-—}"; drift=1; }
[ "$TS_GRACE" = "$DB_GRACE" ] || { echo "✗ ημέρες χάρης αποτυχημένης πληρωμής: εφαρμογή ${TS_GRACE:-—}, βάση ${DB_GRACE:-—}"; drift=1; }
[ "$TS_RANKS" = "$DB_RANKS" ] || { echo "✗ σειρά πακέτων: εφαρμογή «$TS_RANKS», βάση «${DB_RANKS:-—}»"; drift=1; }
[ "$TS_PRICES" = "$DB_PRICES" ] || { echo "✗ τιμές πακέτων: εφαρμογή «$TS_PRICES», βάση «${DB_PRICES:-—}»"; drift=1; }
[ "$drift" = "0" ] || { echo ""; echo "🔴 Η βάση δίνει άλλα από αυτά που γράφει η οθόνη."; exit 1; }

echo "✅ $count μεταναστεύσεις τρέχουν σε πραγματικό Postgres, $probes έλεγχοι απομόνωσης"
echo "   κρατούν, οι $rechecked αντέχουν δεύτερη εκτέλεση όσο υπόσχεται το baseline,"
echo "   $wflows εγγραφές της εφαρμογής (lib/data) περνούν ή κόβονται όπως πρέπει,"
echo "   η υγεία της τροφοδοσίας επιτοκίων κρίνει σωστά $feeds σενάρια,"
echo "   το σενάριο του staging γεμίζει λογαριασμό και οι στόχοι του"
echo "   Προγράμματος Πρόσκλησης συμφωνούν με το"
echo "   lib/referral/referral.ts ($TS_VOL, $TS_PRO) και η δοκιμή είναι $TS_TRIAL"
echo "   ημέρες και στα δύο, η χάρη της αποτυχημένης πληρωμής $TS_GRACE ημέρες"
echo "   και στα δύο, η σειρά των πακέτων είναι «$TS_RANKS»"
echo "   και οι τιμές συμφωνούν: «$TS_PRICES»."
