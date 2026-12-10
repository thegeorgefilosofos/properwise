#!/usr/bin/env bash
# ═══════════════════════════════════════════════════════════════════════════
# ΟΙ ΒΙΒΛΙΟΘΗΚΕΣ ΚΑΙ ΟΙ ΓΡΑΜΜΑΤΟΣΕΙΡΕΣ ΤΟΥ ΠΕΡΙΗΓΗΤΗ, ΧΩΡΙΣ ΝΑ ΚΡΕΜΟΜΑΣΤΕ ΑΠΟ ΕΝΑΝ ΚΑΘΡΕΦΤΗ
# ─────────────────────────────────────────────────────────────────────────
# ΤΙ ΕΓΙΝΕ (11/11/2026, από ~14:40 UTC). Ο δρομέας του GitHub δεν έλυνε τα
# ονόματα των καθρεφτών του Ubuntu:
#
#     Temporary failure resolving 'azure.archive.ubuntu.com'
#     Temporary failure resolving 'archive.ubuntu.com'
#     Temporary failure resolving 'security.ubuntu.com'
#
# και το `playwright install --with-deps chromium` έσκαγε. Εκτέλεση
# 43054480232, job 130640146258: το βήμα κράτησε δέκα λεπτά (16:04:17 ώς
# 16:14:24) και τελείωσε με κωδικό 100. Και τα τέσσερα jobs περιηγητή
# κόκκινα, η ουρά συγχώνευσης σταματημένη (#525, #536, #537, #538, #539).
# Η επανάληψη μία ώρα μετά, ίδια.
#
# ΤΙ ΕΛΕΙΠΕ ΣΤ' ΑΛΗΘΕΙΑ. Ολες οι βιβλιοθήκες .so υπήρχαν ήδη στην εικόνα
# («already the newest version»). Ελειπαν εννέα πακέτα γραμματοσειρών:
# fonts-freefont-ttf, fonts-ipafont-gothic, fonts-tlwg-loma-otf,
# fonts-unifont, fonts-wqy-zenhei, xfonts-cyrillic, xfonts-encodings,
# xfonts-scalable, xfonts-utils. Αυτά και μόνο ζητούσαν δίκτυο.
#
# ΓΙΑΤΙ ΔΕΝ ΤΑ ΠΑΡΑΛΕΙΠΟΥΜΕ. Οι σαρώσεις διάταξης μετρούν εικονοστοιχεία. Αν
# μια εκτέλεση έχει άλλο σύνολο γραμματοσειρών από την προηγούμενη, το
# fontconfig μπορεί να διαλέξει άλλη εφεδρική γραμματοσειρά και ο ίδιος
# κώδικας να βγάλει άλλο αποτέλεσμα. Το σύνολο μένει ΑΚΡΙΒΩΣ αυτό που ορίζει
# το playwright-core· αλλάζει μόνο ο δρόμος με τον οποίο φτάνει.
#
# ΤΡΙΑ ΣΚΑΛΟΠΑΤΙΑ, ΜΕ ΤΗ ΣΕΙΡΑ:
#
#   1. Λείπει τίποτα; Το `install-deps --dry-run` του ίδιου του playwright-core
#      προσομοιώνει την εγκατάσταση. Αν δεν λείπει τίποτα, δεν αγγίζουμε apt.
#   2. Οι καθρέφτες της εικόνας, με `Acquire::Retries=5`. Μόνο αν λύνεται
#      έστω ένα όνομα τους: με νεκρό DNS κάθε αρχείο περιμένει είκοσι
#      δευτερόλεπτα ανά καθρέφτη: αυτά ήταν τα δέκα λεπτά.
#   3. Τα ΙΔΙΑ αρχεία .deb από ανεξάρτητες πηγές (άλλα ονόματα, άλλο DNS):
#      έξι καθρέφτες και τελευταίο το Launchpad. Κάθε αρχείο δοκιμάζει ΟΛΕΣ
#      τις πηγές πριν κριθεί χαμένο και το αρχείο καταγραφής λέει ποια το
#      έδωσε. ΜΕΤΡΗΜΕΝΟ (εκτέλεση 43059573394, job 130658133719): το WebKit
#      πήρε 184 από 185 αρχεία από τον kernel.org· το libsoup-3.0-common
#      3.6.6-1ubuntu0.1 του -security έδινε 404 σε όλους τους καθρέφτες,
#      γιατί είχε ήδη αντικατασταθεί και σβηστεί από το pool. Οταν λείπει
#      αρχείο, το apt ξαναδιαβάζει τον κατάλογο από τους ίδιους ανεξάρτητους
#      καθρέφτες (υπογεγραμμένο InRelease) και το πέρασμα ξανατρέχει με τις
#      τρέχουσες εκδόσεις. Κάθε αρχείο ελέγχεται με το SHA256 του υπογεγραμμένου καταλόγου
#      του apt της εικόνας, άρα ένας ξένος καθρέφτης δεν μπορεί να περάσει
#      άλλο περιεχόμενο. Ο έλεγχος γίνεται ΕΔΩ και όχι από το apt: για αρχείο
#      που βρίσκει ήδη στο /var/cache/apt/archives το apt κοιτά μόνο το μέγεθος
#      (δοκιμασμένο με τυχαία bytes σωστού μεγέθους: «Download complete»).
#      Και χωρίς `ForceHash` το `--print-uris` δίνει MD5, όχι SHA256.
#      Το apt τα εγκαθιστά μετά με `--no-download`.
#
# Τα 2 και 3 ξαναδοκιμάζονται μετά από 10, 30 και 60 δευτερόλεπτα. Στο τέλος
# το `--dry-run` ξανατρέχει και ΠΡΕΠΕΙ να πει ότι δεν λείπει τίποτα. Αλλιώς
# το βήμα κοκκινίζει: καμία σουίτα δεν τρέχει με λιγότερες γραμματοσειρές.
#
# Χρήση:  bash scripts/browser-deps.sh chromium   (ή webkit)
# ═══════════════════════════════════════════════════════════════════════════
set -euo pipefail

BROWSER="${1:?δώσε περιηγητή: chromium ή webkit}"
CLI=(node node_modules/playwright-core/cli.js)

# Ανεξάρτητοι καθρέφτες του αρχείου του Ubuntu, εκτός ubuntu.com.
MIRRORS="${BROWSER_DEPS_MIRRORS:-https://mirrors.edge.kernel.org/ubuntu https://mirrors.mit.edu/ubuntu https://mirror.us.leaseweb.net/ubuntu https://ftp.halifax.rwth-aachen.de/ubuntu https://ftp.acc.umu.se/ubuntu}"

APT=(sudo apt-get -q -o Acquire::Retries=5 -o DPkg::Lock::Timeout=120)
SUDO=sudo
[ "$(id -u)" = 0 ] && { APT=("${APT[@]:1}"); SUDO=; }

# Τα πακέτα που λείπουν, ένα ανά γραμμή· κενό αν δεν λείπει κανένα.
# Επιστρέφει 2 αν η προσομοίωση δεν απάντησε με κάτι που αναγνωρίζουμε.
missing() {
  local out
  out=$("${CLI[@]}" install-deps --dry-run "$BROWSER" 2>&1) || true
  if grep -q 'All system dependencies are installed' <<<"$out"; then return 0; fi
  if grep -q 'Missing system dependencies' <<<"$out"; then
    sed -n 's/^  \([a-z0-9][a-z0-9.+:-]*\)$/\1/p' <<<"$out"
    return 0
  fi
  echo "$out" >&2
  return 2
}

# Λύνεται έστω ένα από τα ονόματα των καθρεφτών της εικόνας;
primary_reachable() {
  local hosts h
  hosts=$( { cat /etc/apt/apt-mirrors.txt 2>/dev/null
             cat /etc/apt/sources.list /etc/apt/sources.list.d/*.list /etc/apt/sources.list.d/*.sources 2>/dev/null; } |
           grep -v '^[[:space:]]*#' | grep -oE 'https?://[^/[:space:]]+' | sed -E 's#https?://##' | grep -i ubuntu | sort -u)
  [ -z "$hosts" ] && return 0
  for h in $hosts; do
    if timeout 3 getent hosts "$h" >/dev/null 2>&1; then return 0; fi
  done
  echo "  κανένα όνομα δεν λύνεται: $(echo $hosts)"
  return 1
}

try_primary() {
  echo "▸ Καθρέφτες της εικόνας"
  primary_reachable || return 1
  timeout 120 "${APT[@]}" update || echo "  (το update απέτυχε· συνεχίζω με τους καταλόγους της εικόνας)"
  # shellcheck disable=SC2086
  timeout 180 "${APT[@]}" install -y --no-install-recommends $PKGS && return 0
  # Ενα apt που σκοτώθηκε από το timeout μπορεί να αφήσει μισοστημένα πακέτα.
  $SUDO dpkg --configure -a || true
  return 1
}

# Ενα αρχείο από μία πηγή, κρατημένο ΜΟΝΟ αν ταιριάζει το SHA256.
fetch_verified() {
  local url=$1 out=$2 hex=$3 code
  # Χωρίς --retry-all-errors: ένα 404 δεν διορθώνεται με αναμονή, πάμε αμέσως
  # στην επόμενη πηγή. Το --retry μένει για τα παροδικά (timeout, 5xx). Μόνο
  # https, ακόμη και στις ανακατευθύνσεις. Τυπώνεται ο κωδικός HTTP, ποτέ το σώμα.
  code=$(curl -sSL --proto '=https' --proto-redir '=https' --retry 2 --retry-delay 2 \
           --connect-timeout 5 --max-time 60 -w '%{http_code}' -o "$out.part" "$url" 2>/dev/null) || true
  if [ "$code" = 200 ] && echo "$hex  $out.part" | sha256sum -c --quiet - >/dev/null 2>&1; then
    mv "$out.part" "$out"
    return 0
  fi
  rm -f "$out.part"
  [ "$code" = 200 ] && code="200 με λάθος SHA256"
  echo "${code:-000}"
  return 1
}

# Ενα αρχείο, όλες οι πηγές με τη σειρά: πρώτα οι καθρέφτες, μετά το
# Launchpad, που κρατά και builds που αντικαταστάθηκαν (το +files
# ανακατευθύνει στο launchpadlibrarian.net). Γράφει ΜΟΝΟ στο δικό του
# $DEBS/<αρχείο>(.part)· στην cache του apt δεν αγγίζει τίποτα.
fetch_one() {
  local file=$1 hex=$2 path=$3 name=$4 m u host why=() code
  for m in $MIRRORS "https://launchpad.net/ubuntu/+archive/primary/+files"; do
    if [[ "$m" == *launchpad.net* ]]; then u="$m/$name"; else u="$m/$path"; fi
    host=${m#*://}; host=${host%%/*}
    if code=$(fetch_verified "$u" "$DEBS/$file" "$hex"); then
      echo "  ✓ $file ← $host"; return 0
    fi
    why+=("$host $code")
  done
  local IFS=,
  echo "  ✗ $file: καμία πηγή (${why[*]})"
  return 1
}

# Τα αρχεία που επαληθεύτηκαν μένουν εδώ από γύρο σε γύρο: ο επόμενος γύρος
# ψάχνει μόνο όσα έλειψαν, δεν ξανακατεβάζει εκατό πακέτα για ένα.
DEBS=$(mktemp -d)
trap 'rm -rf "$DEBS"' EXIT

# Ενα πέρασμα: για κάθε αρχείο που ζητά ο κατάλογος, όλες οι πηγές με τη
# σειρά. Τα ορίσματα είναι επιπλέον επιλογές του apt (ο κατάλογος που διαβάζει).
fetch_pass() {
  local uris line uri file sum todo rc=0
  # shellcheck disable=SC2086
  uris=$("${APT[@]}" "$@" -o Acquire::ForceHash=SHA256 install -y --no-install-recommends --print-uris -qq $PKGS) || return 1
  todo=$(mktemp)
  while read -r line; do
    [ -n "$line" ] || continue
    uri=$(cut -d"'" -f2 <<<"$line")
    read -r _ file _ sum <<<"$line"
    [ "${sum%%:*}" = SHA256 ] || { echo "  ✗ $file: χωρίς SHA256 («$sum»)"; rm -f "$todo"; return 1; }
    [[ "$uri" == */pool/* ]] || { echo "  ✗ $file: χωρίς διαδρομή pool ($uri)"; rm -f "$todo"; return 1; }
    [ -f "$DEBS/$file" ] && continue
    echo "$file ${sum#*:} pool/${uri#*/pool/} ${uri##*/}" >> "$todo"
  done <<<"$uris"
  if [ -s "$todo" ]; then
    echo "  $(wc -l < "$todo") αρχεία, οκτώ παράλληλα"
    # Ομάδες των οκτώ. Κάθε εργάτης περιμένεται με το δικό του PID και ο
    # κωδικός του μετρά· στην cache του apt δεν μπαίνει τίποτα πριν τελειώσουν
    # ΟΛΟΙ και πετύχουν ΟΛΟΙ.
    local pids=() pid f h p n
    while read -r f h p n; do
      fetch_one "$f" "$h" "$p" "$n" & pids+=($!)
      if [ "${#pids[@]}" -ge 8 ]; then
        for pid in "${pids[@]}"; do wait "$pid" || rc=1; done
        pids=()
      fi
    done < "$todo"
    for pid in "${pids[@]}"; do wait "$pid" || rc=1; done
  fi
  rm -f "$todo"
  [ "$rc" = 0 ] || return 1
  if compgen -G "$DEBS/*.deb" >/dev/null; then $SUDO cp "$DEBS"/*.deb /var/cache/apt/archives/; fi
  # shellcheck disable=SC2086
  "${APT[@]}" "$@" install -y --no-install-recommends --no-download $PKGS
}

# ΚΑΤΑΛΟΓΟΣ ΑΠΟ ΤΟΥΣ ΑΝΕΞΑΡΤΗΤΟΥΣ ΚΑΘΡΕΦΤΕΣ. Οι κατάλογοι της εικόνας είναι
# όσο παλιοί είναι η εικόνα. Ενα πακέτο του -security που αντικαταστάθηκε στο
# μεταξύ έχει σβηστεί από το pool και δίνει 404 παντού. Μετρημένο στην εκτέλεση
# 43062042288 (job 130667071287): το libsoup-3.0 3.6.6-1ubuntu0.1 της εικόνας
# έλειπε από κάθε καθρέφτη και από το Launchpad. Η τρέχουσα 0ubuntu0.3 ήταν
# στον kernel.org και κατέβηκε σε ένα δευτερόλεπτο, μόλις το apt διάβασε φρέσκο
# κατάλογο. Εδώ ο φρέσκος κατάλογος έρχεται από τους ίδιους ανεξάρτητους
# καθρέφτες. Τις ίδιες πηγές του Ubuntu ξαναγράφει με άλλα URIs και το ίδιο
# Signed-By, άρα το apt ελέγχει την υπογραφή του InRelease όπως πάντα.
FB=$(mktemp -d)
chmod 755 "$FB"
mkdir -p "$FB/parts"
trap 'rm -rf "$DEBS" "$FB"' EXIT
FB_OPTS=(-o Dir::Etc::SourceList=/dev/null -o "Dir::Etc::SourceParts=$FB/parts")

refresh_index() {
  local f n=0
  for m in $MIRRORS; do echo "$m"; done > "$FB/mirrors.txt"
  # Μόνο οι πηγές του ίδιου του Ubuntu (*.ubuntu.com ή η λίστα καθρεφτών του
  # δρομέα). Ενα «ubuntu» στη διαδρομή δεν αρκεί: το packages.microsoft.com
  # και το download.docker.com έχουν κι αυτά /ubuntu/.
  local re='(://[a-z0-9.-]*ubuntu\.com/|mirror\+file:/etc/apt/apt-mirrors\.txt)'
  for f in /etc/apt/sources.list.d/*.sources; do
    [ -f "$f" ] && grep -qE "^URIs:.*$re" "$f" || continue
    sed -E "/^URIs:/{\\%$re%s#^URIs:.*#URIs: mirror+file:$FB/mirrors.txt#}" "$f" > "$FB/parts/$(basename "$f")"
    n=$((n + 1))
  done
  for f in /etc/apt/sources.list /etc/apt/sources.list.d/*.list; do
    [ -f "$f" ] && grep -qE "^deb .*$re" "$f" || continue
    grep -E "^deb .*$re" "$f" |
      sed -E "s#^(deb( \[[^]]*\])?) [^ ]+#\1 mirror+file:$FB/mirrors.txt#" > "$FB/parts/$(basename "$f")"
    n=$((n + 1))
  done
  chmod 644 "$FB/mirrors.txt" "$FB"/parts/*
  [ "$n" -gt 0 ] || { echo "  ✗ καμία πηγή του Ubuntu να ξαναγραφτεί"; return 1; }
  timeout 240 "${APT[@]}" "${FB_OPTS[@]}" update
}

try_mirrors() {
  echo "▸ Ανεξάρτητες πηγές: $MIRRORS + Launchpad"
  fetch_pass && return 0
  echo "▸ Φρέσκος κατάλογος από τους ανεξάρτητους καθρέφτες"
  refresh_index || return 1
  fetch_pass "${FB_OPTS[@]}"
}

# ΑΔΕΙΟΙ ΚΑΤΑΛΟΓΟΙ ΣΤΗΝ ΕΙΚΟΝΑ. ΤΙ ΕΓΙΝΕ (10/12/2026, εκτέλεση 48534849632,
# job 149111377124, και ίδιο στο #729): η προσομοίωση του playwright-core
# έσκασε με «E: Unable to locate package fonts-unifont» και «Package
# 'fonts-freefont-ttf' has no installation candidate». Το `apt-get install -s`
# δεν βρίσκει ονόματα που δεν υπάρχουν στους τοπικούς καταλόγους, δηλαδή η
# εικόνα ήρθε χωρίς ενημερωμένα /var/lib/apt/lists. Η ερώτηση «τι λείπει» δεν
# απαντιέται χωρίς κατάλογο: ένα `apt-get update` και ξανά η ίδια ερώτηση.
if ! PKGS=$(missing); then
  echo "▸ Η προσομοίωση δεν βρήκε κατάλογο πακέτων· ανανέωση καταλόγων της εικόνας"
  if primary_reachable; then
    timeout 180 "${APT[@]}" update || echo "  (το update απέτυχε)"
  fi
  PKGS=$(missing) || { echo "::error::Το playwright-core δεν μπόρεσε να προσομοιώσει την εγκατάσταση για $BROWSER"; exit 1; }
fi
if [ -z "$PKGS" ]; then
  echo "✓ Ολες οι εξαρτήσεις του $BROWSER υπάρχουν ήδη στην εικόνα· κανένα apt."
else
  echo "Λείπουν $(wc -w <<<"$PKGS") πακέτα για $BROWSER:" $PKGS
  got=
  for wait in 0 10 30 60; do
    if [ "$wait" != 0 ]; then echo "… ξανά σε ${wait}΄΄"; sleep "$wait"; fi
    if try_primary; then got=1; break; fi
    echo "::warning::Οι καθρέφτες της εικόνας δεν έδωσαν τα πακέτα· δοκιμάζω ανεξάρτητες πηγές"
    if try_mirrors; then got=1; break; fi
  done
  [ -n "$got" ] || { echo "::error::Οι εξαρτήσεις του $BROWSER δεν εγκαταστάθηκαν από καμία πηγή μετά από τέσσερις γύρους"; exit 1; }
fi

# Πακέτο που το καλύπτει ήδη άλλο εγκατεστημένο πακέτο, με το ίδιο όνομα ή
# μέσω «Provides». ΤΙ ΕΓΙΝΕ (23/11/2026, εκτέλεση 45087386418): η νέα εικόνα
# του δρομέα έφερε το GStreamer 1.28, όπου το libgstreamer1.0-0 είναι εικονικό
# πακέτο με άλλο πραγματικό όνομα. Το apt το εγκατέστησε μέσω του παρόχου του,
# αλλά η προσομοίωση του playwright-core ρωτά το dpkg με το παλιό όνομα και το
# έβλεπε ακόμη «λείπει». Η βιβλιοθήκη υπήρχε· το όνομα όχι.
provided() {
  dpkg-query -W -f='${db:Status-Abbrev}|${Package}|${Provides}\n' 2>/dev/null |
    awk -F'|' -v want="$1" '$1 ~ /^ii/ {
      if ($2 == want) { found=1; exit }
      n = split($3, pv, /, */)
      for (i = 1; i <= n; i++) { sub(/ .*/, "", pv[i]); if (pv[i] == want) { found=1; exit } }
    } END { exit found ? 0 : 1 }'
}

# Η ΑΠΟΔΕΙΞΗ: ξανά η ίδια ερώτηση και πρέπει να απαντά «τίποτα δεν λείπει».
# Ό,τι μένει ελέγχεται μία φορά ακόμη στο dpkg, μέσω «Provides».
#
# Εναλλακτικός πάροχος. ΤΙ ΕΓΙΝΕ (08/12/2026, εκτέλεση 48159807338): η νέα
# εικόνα του δρομέα έχει τον δίαυλο συστήματος από το dbus-daemon, ενώ η
# προσομοίωση του playwright-core ζητά ΚΑΙ το dbus-broker, τον άλλο πάροχο του
# ίδιου εικονικού πακέτου. Τα δύο αποκλείουν το ένα το άλλο· η βιβλιοθήκη
# υπήρχε. Ενα πακέτο μετρά ως καλυμμένο όταν κάτι που δηλώνει στο «Provides»
# το δίνει ήδη εγκατεστημένο πακέτο.
alt_provided() {
  local v
  for v in $(apt-cache show --no-all-versions "$1" 2>/dev/null | sed -n 's/^Provides: //p' | tr ',' '\n' | sed -E 's/^ +//; s/ .*//'); do
    if provided "$v"; then echo "  ✓ $1: το «$v» το δίνει ήδη εγκατεστημένος πάροχος"; return 0; fi
  done
  return 1
}

LEFT=$(missing) || exit 1
STILL=
for p in $LEFT; do
  if provided "$p"; then echo "  ✓ $p: το καλύπτει εγκατεστημένος πάροχος"
  elif alt_provided "$p"; then :
  else STILL="$STILL $p"; fi
done
LEFT=$(echo $STILL)
if [ -n "$LEFT" ]; then
  echo "::error::Μετά την εγκατάσταση λείπουν ακόμη:" $LEFT
  exit 1
fi

# Η ελληνική κάλυψη, που κρίνεται στις σαρώσεις διάταξης.
if [ -z "$(fc-list :lang=el family)" ]; then
  echo "::error::Καμία γραμματοσειρά του συστήματος δεν καλύπτει ελληνικά"
  exit 1
fi
echo "✓ Ολες οι εξαρτήσεις του $BROWSER στη θέση τους· ελληνικά: $(fc-match 'sans-serif:lang=el' family)"
