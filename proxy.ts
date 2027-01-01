import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { sessionNeedsSecondStep } from "@/lib/auth/mfa";
import { loginSearch } from "@/lib/auth/continuation";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "@/lib/supabase/env";
import { resilientFetch } from "@/lib/supabase/resilientFetch";
import { LOCALE_COOKIE, LOCALE_HEADER, PER_REQUEST_PREFIX, publicPathOf, localeOfPath, isRecipientPath, recipientLocale, isAppPath, appLocale } from "@/lib/i18n/locale";
import { enPathFor, elPathFor } from "@/lib/i18n/paths";
import { isStaticPublicPath, sessionHomeInternal } from "@/lib/security/staticCsp";
import { HEAD_SCRIPTS } from "@/app/headScripts";

const isProd = process.env.NODE_ENV === "production";

// Content-Security-Policy με per-request nonce (μόνο production). Έτσι φεύγει το
// 'unsafe-inline' από το script-src: κάθε inline script (και του Next και το δικό
// μας theme-init) εμπιστεύεται μόνο μέσω του nonce + 'strict-dynamic'. Σε
// development δεν στέλνουμε CSP (το Next dev χρειάζεται eval/ws/blob).
// Cloudflare Turnstile (έλεγχος κατά των bots στις φόρμες του λογαριασμού,
// app/useCaptcha.tsx). Μπαίνει ΜΟΝΟ όταν υπάρχει κλειδί: χωρίς αυτό η πολιτική
// μένει ακριβώς η ίδια. Στο script-src η διεύθυνση είναι για τους παλιούς
// περιηγητές· οι νέοι, με το 'strict-dynamic', εμπιστεύονται το σενάριο επειδή
// το προσθέτει ήδη εμπιστευμένος κώδικας. Το πλαίσιο του ελέγχου είναι iframe.
const TURNSTILE_ORIGIN = (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? '').trim()
  ? " https://challenges.cloudflare.com" : "";

// ═══════════════════════════════════════════════════════════════════════════
// ΔΥΟ ΠΟΛΙΤΙΚΕΣ ΓΙΑ ΤΑ ΣΕΝΑΡΙΑ, ΜΙΑ ΓΙΑ ΟΛΑ ΤΑ ΑΛΛΑ (26/12/2026)
// ─────────────────────────────────────────────────────────────────────────
// ΤΙ ΕΣΠΑΓΕ. Το nonce ανά αίτημα έμπαινε σε ΚΑΘΕ σελίδα. Nonce σημαίνει
// απόδοση ανά αίτημα: η αρχική, οι οδηγοί και οι υπολογιστές δεν έμεναν ποτέ
// στο CDN και κάθε επίσκεψη έτρεχε συνάρτηση (όριο Active CPU εξαντλημένο).
//
// ΟΙ ΣΕΛΙΔΕΣ ΜΕ ΣΤΟΙΧΕΙΑ ΧΡΗΣΤΗ ΚΡΑΤΟΥΝ ΤΟ NONCE, όπως ήταν: πίνακας, σύνδεση,
// εγγραφή, ταμείο, σελίδες με διακριτικό, κάθε σελίδα εκτός του καταλόγου
// lib/security/staticCsp.ts. Η μόνη προσθήκη είναι οι κατακερματισμοί των
// σεναρίων του <head> (app/headScripts.ts): η ρίζα δεν διαβάζει πια το αίτημα
// για να τα σημαδέψει με το nonce, οπότε ο περιηγητής τα αναγνωρίζει από το
// ίδιο τους το κείμενο. Κατακερματισμός και nonce είναι ισοδύναμη εμπιστοσύνη:
// κανένα άλλο ενσωματωμένο σενάριο δεν περνά.
//
// ΟΙ ΣΤΑΤΙΚΕΣ ΔΗΜΟΣΙΕΣ ΣΕΛΙΔΕΣ ΠΑΙΡΝΟΥΝ `'self' 'unsafe-inline'`. Μια
// προαποδομένη σελίδα του App Router κουβαλά ενσωματωμένα σενάρια του Next με
// το περιεχόμενό της (`self.__next_f.push(...)`), διαφορετικά σε κάθε σελίδα
// και σε κάθε αναγέννηση: ούτε nonce χωρά (δεν υπάρχει αίτημα) ούτε σταθερός
// κατάλογος κατακερματισμών. Είναι η πολιτική «Without Nonces» του οδηγού CSP
// του Next. Εξωτερικά σενάρια μόνο από το δικό μας origin, όπως πριν. Τι
// χάνεται: σε αυτές τις σελίδες ένα ενσωματωμένο σενάριο που θα κατάφερνε να
// γραφτεί στο HTML δεν θα κοβόταν από την CSP. Ολες οι άλλες οδηγίες μένουν
// ίδιες και στις δύο.
// ═══════════════════════════════════════════════════════════════════════════
const STATIC_SCRIPT_SRC = "script-src 'self' 'unsafe-inline'";

/** Οι κατακερματισμοί των σεναρίων του <head>, μία φορά ανά εκκίνηση (Web Crypto: edge και node). */
let headHashes: Promise<string> | null = null;
function headScriptHashes(): Promise<string> {
  return (headHashes ??= Promise.all(HEAD_SCRIPTS.map(async (code) => {
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(code));
    let bin = "";
    for (const b of new Uint8Array(digest)) bin += String.fromCharCode(b);
    return `'sha256-${btoa(bin)}'`;
  })).then((h) => h.join(" ")));
}

const nonceScriptSrc = (nonce: string, hashes: string): string =>
  `script-src 'self' 'nonce-${nonce}' ${hashes} 'strict-dynamic'${TURNSTILE_ORIGIN}`;

function buildCsp(scriptSrc: string): string {
  return [
    "default-src 'self'",
    scriptSrc,
    "style-src 'self' 'unsafe-inline'",
    // ΠΡΟΣΟΧΗ — αυτό ΔΕΝ καλύπτει τα εκτυπώσιμα έγγραφα. Οι γεννήτριες αναφορών
    // ανοίγουν `window.open('')` και γράφουν HTML σε έγγραφο `about:blank`: δεν
    // υπάρχει HTTP απόκριση, άρα δεν υπάρχει CSP header να εφαρμοστεί. Ακριβώς
    // γι' αυτό τέσσερις αναφορές φόρτωναν επί μήνες γραμματοσειρές από τη Google
    // ενώ αυτή η γραμμή έλεγε 'self' — και η IP του χρήστη έφευγε σε κάθε PDF.
    // Η άμυνα εκεί είναι ο κώδικας, όχι η κεφαλίδα: lib/print/fonts.ts.
    "font-src 'self' data:",
    "img-src 'self' data: blob: https:",
    // pwnedpasswords: έλεγχος διαρρευσάντων κωδικών με k-anonymity. Φεύγουν
    // ΜΟΝΟ πέντε δεκαεξαδικά ψηφία του SHA-1 — ποτέ ο κωδικός, ποτέ ο πλήρης
    // κατακερματισμός. ΧΩΡΙΣ αυτή τη γραμμή η κλήση μπλοκάρεται μόνο στην
    // ΠΑΡΑΓΩΓΗ (η CSP μπαίνει μόνο εκεί), ο έλεγχος αποτυγχάνει ανοιχτά όπως
    // σχεδιάστηκε και το χαρακτηριστικό δεν δουλεύει ποτέ χωρίς να το πει
    // κανείς — ενώ τοπικά δουλεύει μια χαρά.
    //
    // Sentry: η αναφορά σφαλμάτων (lib/observability/report.ts) στέλνει με σκέτο
    // fetch στο `*.ingest.sentry.io`. ΧΩΡΙΣ αυτή τη γραμμή, η αναφορά
    // μπλοκάρεται ΜΟΝΟ στην παραγωγή — δηλαδή ακριβώς εκεί που τη χρειάζεσαι —
    // και ο ίδιος ο reporter καταπίνει το σφάλμα («ο reporter δεν επιτρέπεται να
    // σπάσει τον καλούντα»). Θα φαινόταν ρυθμισμένος και δεν θα έφτανε ποτέ ούτε
    // ένα σφάλμα. Ίδια οικογένεια σιωπηλής αποτυχίας με το pwnedpasswords.
    "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.pwnedpasswords.com https://*.ingest.sentry.io https://*.ingest.de.sentry.io",
    // Η προεπισκόπηση PDF (Supabase storage) στο Αρχείο. Ο χάρτης Google του
    // ντοσιέ επαφής δεν είναι πια iframe: ανοίγει με ρητό κλικ σε νέα καρτέλα.
    `frame-src 'self' https://*.supabase.co${TURNSTILE_ORIGIN}`,
    "frame-ancestors 'none'",
    "object-src 'none'",
    // PWA: ο service worker και το manifest είναι δικά μας και μόνο δικά μας.
    // Χωρίς αυτά, το 'strict-dynamic' του script-src μπλοκάρει την καταχώριση.
    "worker-src 'self'",
    "manifest-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
    "upgrade-insecure-requests",
  ].join("; ");
}

export async function proxy(request: NextRequest) {
  // ── Η ΓΛΩΣΣΑ ΠΟΥ ΔΙΑΛΕΞΕ Ο ΕΠΙΣΚΕΠΤΗΣ ΤΟΝ ΑΚΟΛΟΥΘΕΙ ───────────────────────
  // Η γλώσσα της σελίδας βγαίνει από τη διαδρομή (/en/… αγγλικά, όλα τα άλλα
  // ελληνικά: lib/i18n/locale.ts). Οποιος όμως διάλεξε ρητά γλώσσα από τον
  // επιλογέα έχει το cookie `pw_lang` και, αν ανοίξει σύνδεσμο προς σελίδα που
  // υπάρχει και στη γλώσσα του, πηγαίνει εκεί. ΜΟΝΟ με ρητή επιλογή: χωρίς
  // cookie καμία ανακατεύθυνση, ούτε από το Accept-Language (οδηγία Google),
  // οπότε η μηχανή αναζήτησης βλέπει πάντα τη σελίδα που ζήτησε.
  const pagePath = request.nextUrl.pathname;
  // Η «ΚΟΙΝΟΠΟΙΗΣΗ» ΧΩΡΙΣ SERVICE WORKER (app/manifest.ts, share_target). Κανονικά την
  // πιάνει το public/sw.js και δεν φτάνει εδώ. Αν φτάσει, το σώμα ΔΕΝ διαβάζεται: ο
  // χρήστης γυρίζει στην εφαρμογή, που του λέει να ανεβάσει το αρχείο.
  if (pagePath === "/dashboard/share") {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "?action=share";
    return NextResponse.redirect(url, 303);
  }
  // Η ΕΣΩΤΕΡΙΚΗ ΔΙΑΔΡΟΜΗ ΤΟΥ ΧΑΡΤΗ ΔΕΝ ΕΙΝΑΙ ΣΕΛΙΔΑ (next.config.ts, rewrites):
  // όποιος τη ζητήσει απευθείας πηγαίνει στη μία διεύθυνση του χάρτη, το /xartis.
  if (pagePath === "/en/_xartis") {
    const url = request.nextUrl.clone();
    url.pathname = "/xartis";
    return NextResponse.redirect(url, 308);
  }
  // Το ίδιο για τους κόμβους θέματος και τη μεθοδολογία (app/thema/hubs.ts).
  // Και η παλιά εσωτερική διεύθυνση της έρευνας ιδιοκτητών (ως τις 26/12/2026
  // την απέδιδε ο διανομέας του /en· τώρα ο δεύτερος, app/ana).
  if (pagePath === "/en/_erevna") {
    const url = request.nextUrl.clone();
    url.pathname = "/erevna";
    return NextResponse.redirect(url, 308);
  }
  // Και η σύγκριση με το Excel και το myAADE (app/sygkrisi-excel-myaade/view.tsx).
  if (pagePath === "/en/_sygkrisi-excel-myaade") {
    const url = request.nextUrl.clone();
    url.pathname = "/sygkrisi-excel-myaade";
    return NextResponse.redirect(url, 308);
  }
  // Και το «Τι νέο» (app/nea/view.tsx).
  if (pagePath === "/en/_nea") {
    const url = request.nextUrl.clone();
    url.pathname = "/nea";
    return NextResponse.redirect(url, 308);
  }
  // Και οι οδηγοί που ζουν στον ίδιο διανομέα (app/odigos/exoteriko.ts).
  if (pagePath.startsWith("/en/_odigos/")) {
    const url = request.nextUrl.clone();
    url.pathname = pagePath.replace("/en/_odigos/", "/odigos/");
    return NextResponse.redirect(url, 308);
  }
  // Και το «Για τον Τύπο» (app/typos/view.tsx).
  if (pagePath === "/en/_typos") {
    const url = request.nextUrl.clone();
    url.pathname = "/typos";
    return NextResponse.redirect(url, 308);
  }
  // Και ο έλεγχος «Δικαιούμαι το Σπίτι μου ΙΙΙ;» (app/spiti-mou-3/view.tsx).
  if (pagePath === "/en/_spiti-mou-3") {
    const url = request.nextUrl.clone();
    url.pathname = "/spiti-mou-3";
    return NextResponse.redirect(url, 308);
  }
  if (pagePath === "/en/_methodologia" || pagePath.startsWith("/en/_thema/")) {
    const url = request.nextUrl.clone();
    url.pathname = pagePath === "/en/_methodologia" ? "/methodologia" : pagePath.replace("/en/_thema/", "/thema/");
    return NextResponse.redirect(url, 308);
  }
  // Και ο δεύτερος διανομέας, των σελίδων ανά αίτημα (app/ana/[[...slug]]/page.tsx).
  if (pagePath === PER_REQUEST_PREFIX || pagePath.startsWith(PER_REQUEST_PREFIX + "/")) {
    const url = request.nextUrl.clone();
    url.pathname = publicPathOf(pagePath);
    return NextResponse.redirect(url, 308);
  }
  const chosen = request.cookies.get(LOCALE_COOKIE)?.value;
  // Οι σελίδες παραλήπτη (πύλη ενοικιαστή, «Πλήρωσα», επαλήθευση…) κρατούν
  // τη διεύθυνσή τους και παίρνουν τη γλώσσα από τον επισκέπτη
  // (lib/i18n/locale.ts). Δεν έχουν ζεύγος, οπότε καμία ανακατεύθυνση.
  // Η εφαρμογή (/dashboard) κρατά κι αυτή τη διεύθυνσή της και παίρνει τη
  // γλώσσα ΜΟΝΟ από τη ρητή επιλογή του χρήστη (lib/i18n/locale.ts, appLocale).
  const pageLocale = isRecipientPath(pagePath)
    ? recipientLocale(chosen, request.headers.get("accept-language"))
    : isAppPath(pagePath) ? appLocale(chosen) : localeOfPath(pagePath);
  if (request.method === "GET" && (chosen === "en" || chosen === "el") && chosen !== pageLocale) {
    const target = chosen === "en" ? enPathFor(pagePath) : elPathFor(pagePath);
    if (target) {
      const url = request.nextUrl.clone();
      url.pathname = target;
      return NextResponse.redirect(url);
    }
  }

  // Νonce με Web Crypto (δουλεύει σε edge & node runtime, χωρίς Buffer).
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  const nonce = btoa(bin);
  // Στατική δημόσια σελίδα ή σελίδα ανά αίτημα (nonce): η ίδια απόφαση που
  // κρίνει και την προαπόδοση (lib/security/staticCsp.ts). Ο,τι δεν είναι στον
  // στατικό κατάλογο παίρνει nonce. Το ίδιο η διεύθυνση που δεν υπάρχει.
  //
  // Η ΑΡΧΙΚΗ ΕΧΕΙ ΔΥΟ ΕΚΔΟΧΕΣ. Ο ανώνυμος παίρνει την προαποδομένη· όποιος
  // κουβαλά cookie συνεδρίας παίρνει, στην ίδια διεύθυνση, την εκδοχή που
  // ρωτά τη συνεδρία και αποδίδεται ανά αίτημα, με nonce (lib/security/staticCsp.ts).
  const hasAuthCookie = request.cookies
    .getAll()
    .some((c) => c.name.startsWith("sb-"));
  const sessionHome = hasAuthCookie && request.method === "GET" ? sessionHomeInternal(pagePath) : undefined;
  const staticPage = !sessionHome && isStaticPublicPath(pagePath);
  const csp = !isProd ? ""
    : buildCsp(staticPage ? STATIC_SCRIPT_SRC : nonceScriptSrc(nonce, await headScriptHashes()));

  // Περνάμε το nonce + το CSP στα request headers ώστε το Next να «περάσει» το
  // nonce στα δικά του inline scripts κατά το render.
  const requestHeaders = new Headers(request.headers);
  // Οι σελίδες που αποδίδονται ανά αίτημα διαβάζουν από εδώ τη γλώσσα τους
  // (lib/i18n/serverLocale.ts, components/DocLang.tsx). Η κεφαλίδα ΓΡΑΦΕΤΑΙ
  // ΠΑΝΤΑ, ώστε να μην την ορίζει ο επισκέπτης στέλνοντάς τη μόνος του. Η
  // πρόταση «View in English» δεν περνά πια από εδώ: την κρίνει ο περιηγητής
  // (app/headScripts.ts), ώστε η σελίδα να μην εξαρτάται από το αίτημα.
  requestHeaders.set(LOCALE_HEADER, pageLocale);
  // ΤΟ NONCE ΜΟΝΟ ΣΤΙΣ ΣΕΛΙΔΕΣ ΑΝΑ ΑΙΤΗΜΑ. Σε στατική σελίδα δεν υπάρχει
  // απόδοση να το γράψει· και αν η σελίδα αναγεννηθεί με αφορμή αυτό το
  // αίτημα, δεν πρέπει να βρει nonce να ψήσει μέσα στο αποθηκευμένο HTML.
  if (isProd && !staticPage) {
    requestHeaders.set("x-nonce", nonce);
    requestHeaders.set("Content-Security-Policy", csp);
  } else {
    // Ούτε ο επισκέπτης το ορίζει στέλνοντάς το μόνος του.
    requestHeaders.delete("x-nonce");
    requestHeaders.delete("Content-Security-Policy");
  }

  const pass = () => {
    if (!sessionHome) return NextResponse.next({ request: { headers: requestHeaders } });
    const url = request.nextUrl.clone();
    url.pathname = sessionHome;
    return NextResponse.rewrite(url, { request: { headers: requestHeaders } });
  };
  let supabaseResponse = pass();

  // Άγγιξε το Supabase auth ΜΟΝΟ αν το αίτημα κουβαλά auth cookie (sb-*). Χωρίς
  // cookie ο χρήστης είναι σίγουρα ασύνδετος, οπότε γλιτώνουμε ένα round-trip στο
  // auth σε κάθε ανώνυμη επίσκεψη (π.χ. στη landing). Η λογική redirect μένει ίδια.
  let user = null;
  // ── ΤΟ ΔΕΥΤΕΡΟ ΒΗΜΑ ΠΟΥ ΧΡΩΣΤΑΕΙ Η ΣΥΝΕΔΡΙΑ ─────────────────────────────
  // ΓΙΑΤΙ ΔΕΝ ΑΡΚΕΙ Η ΟΘΟΝΗ ΣΥΝΔΕΣΗΣ. Εκεί ο έλεγχος ζει σε κώδικα που τρέχει
  // στον περιηγητή: όποιος κρατά τον κλεμμένο κωδικό μπορεί να καλέσει το
  // `signInWithPassword` με curl, να πάρει γνήσιο διακριτικό «aal1» και να το
  // στήσει ως cookie χωρίς να δει ποτέ τη σελίδα. Η πόρτα που δεν
  // προσπερνιέται είναι εδώ.
  let needsSecondStep = false;
  if (hasAuthCookie) {
    const supabase = createServerClient(
      SUPABASE_URL,
      SUPABASE_ANON_KEY,
      {
        // Το getUser() πιο κάτω είναι GET /auth/v1/user. Σε νεκρή σύνδεση
        // keep-alive (UND_ERR_SOCKET, 21–27/10/2026) ξαναδοκιμάζεται μία φορά,
        // αντί να δει ο συνδεδεμένος χρήστης τη σελίδα σαν ασύνδετος.
        global: { fetch: resilientFetch },
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) =>
              request.cookies.set(name, value)
            );
            supabaseResponse = pass();
            cookiesToSet.forEach(({ name, value, options }) =>
              supabaseResponse.cookies.set(name, value, options)
            );
          },
        },
      }
    );
    user = (await supabase.auth.getUser()).data.user;
    if (user) {
      // ΔΥΟ ΠΗΓΕΣ ΠΟΥ ΔΕΝ ΓΡΑΦΕΙ Ο ΕΠΙΣΚΕΠΤΗΣ. Οι παράγοντες έρχονται από το
      // `getUser()`, δηλαδή από τον διακομιστή ταυτότητας· το επίπεδο από το
      // ΥΠΟΓΕΓΡΑΜΜΕΝΟ διακριτικό, που το `getUser()` μόλις δέχτηκε. Το
      // `getSession()` εδώ δεν είναι κλήση δικτύου: διαβάζει το cookie.
      const { data: sessionData } = await supabase.auth.getSession();
      needsSecondStep = sessionNeedsSecondStep(
        sessionData.session?.access_token,
        user.factors,
      );
    }
  }

  const { pathname } = request.nextUrl;
  // Δημόσιες σελίδες — προσβάσιμες ΧΩΡΙΣ σύνδεση (landing + νομικά + auth).
  // Το /privacy & /terms ΠΡΕΠΕΙ να είναι δημόσια (απαίτηση GDPR).
  // Το /trust («Ποιοι είμαστε») είναι σελίδα εμπιστοσύνης: πρέπει να διαβάζεται
  // ΠΡΙΝ ο χρήστης αποφασίσει να εγγραφεί, άρα δημόσια. Το /offline είναι η
  // στατική σελίδα του service worker όταν δεν υπάρχει δίκτυο.
  // Το /ypologismos-forou-enoikion είναι δωρεάν εργαλείο χωρίς εγγραφή: αν
  // ζητούσε σύνδεση, θα ακύρωνε ολόκληρο τον λόγο ύπαρξής του — απαντά σε
  // ερώτηση που ο ιδιοκτήτης κάνει ΠΡΙΝ μας ξέρει.
  const PUBLIC = new Set([
    "/", "/login", "/signup", "/privacy", "/terms", "/trust", "/offline",
    // ΚΑΙ ΤΑ ΕΡΓΑΛΕΙΑ. Το «Βραχυχρόνια ή μακροχρόνια;»
    // προστέθηκε στον ιστότοπο και ΞΕΧΑΣΤΗΚΕ από αυτόν τον κατάλογο: ζητούσε
    // σύνδεση, ενώ είναι συνδεδεμένο από το υποσέλιδο κάθε σελίδας και από τα
    // άλλα δύο εργαλεία. Κανένα σφάλμα πουθενά — απλώς μια σελίδα που υπάρχει
    // για να απαντά ΠΡΙΝ μας ξέρει κανείς και δεν απαντούσε σε κανέναν.
    "/ypologismos-forou-enoikion", "/ypologismos-enfia", "/vraxyxronia-i-makroxronia",
    "/kathari-apodosi", "/ypologismos-stegastikou-daneiou",
    // Τα έξοδα αγοράς ακινήτου: έβδομο δωρεάν εργαλείο, ίδιος κανόνας.
    "/exoda-agoras-akinitou",
    // Η σύγκριση τιμολογίων ρεύματος: έκτο δωρεάν εργαλείο, ίδιος κανόνας.
    "/sygkrisi-timologion-revmatos",
    // Η αναπροσαρμογή ενοικίου: έβδομο δωρεάν εργαλείο, ίδιος κανόνας.
    "/anaprosarmogi-enoikiou",
    // Η έκπτωση φόρου ανακαίνισης (29.10.2026): δωρεάν εργαλείο, ίδιος κανόνας.
    "/ypologismos-ekptosis-anakainisis",
    // Ο οδηγός συμπλήρωσης του Ε2 (29.10.2026): δωρεάν εργαλείο, ίδιος κανόνας.
    "/symplirosi-e2",
    // Η περιγραφή του site για τα εργαλεία AI (lib/seo/llms.ts). Το matcher
    // την προσπερνά ήδη· εδώ δηλώνεται για τον φύλακα των δημόσιων διαδρομών.
    "/llms.txt",
    // Το πλήρες κείμενο για τα εργαλεία AI (lib/seo/llmsFull.ts), στατικό στο public/.
    "/llms-full.txt",
    // Τα αρχεία για όσους ξέρουν πού να κοιτάξουν (16/11/2026): η ομάδα και τα
    // εργαλεία (public/humans.txt) και ο χάρτης ιστότοπου για τον άνθρωπο. Το
    // matcher προσπερνά το humans.txt και τη ροή των οδηγών (/odigos/feed.xml).
    "/humans.txt", "/xartis",
    // Πώς βγαίνουν οι αριθμοί (17/11/2026): η μεθοδολογία με το μητρώο ισχύος,
    // αποδομένη από τον διανομέα του /en όπως ο χάρτης (next.config.ts).
    "/methodologia",
    // Η έρευνα ιδιοκτητών: δημόσια, χωρίς σύνδεση (app/erevna/view.tsx).
    "/erevna",
    // Η σύγκριση με το Excel και το myAADE (14/12/2026): σελίδα για αναζήτηση,
    // από τον διανομέα του /en όπως η μεθοδολογία (next.config.ts).
    "/sygkrisi-excel-myaade",
    // «Τι νέο» (21/12/2026): οι αλλαγές του προϊόντος, από τον διανομέα του /en.
    "/nea",
    // «Για τον Τύπο» (22/12/2026): τα στοιχεία της οντότητας, από τον διανομέα του /en.
    "/typos",
    // «Δικαιούμαι το Σπίτι μου ΙΙΙ;» (23/12/2026): ο έλεγχος κριτηρίων των αναρτήσεων,
    // από τον διανομέα του /en, χωρίς σύνδεση όπως οι υπολογιστές.
    "/spiti-mou-3",
    // ΟΔΗΓΟΣ-ΠΥΛΩΝΑΣ. Δωρεάν περιεχόμενο που εξηγεί τη φορολογία ενοικίων 2026
    // και δένει με τον υπολογιστή· απαντά ΠΡΙΝ την εγγραφή, όπως τα εργαλεία.
    // Οι ίδιοι οι οδηγοί περνούν με πρόθεμα, πιο κάτω.
    "/odigos",
    // Ο ΚΟΜΒΟΣ ΤΩΝ ΕΡΓΑΛΕΙΩΝ (27.10.2026): μαζεύει τους δωρεάν υπολογιστές ανά
    // θέμα και είναι ο μεσαίος κρίκος της διαδρομής τους, άρα δημόσιος όπως αυτοί.
    "/ergaleia",
    // ΟΙ ΠΡΟΘΕΣΜΙΕΣ ΤΟΥ ΙΔΙΟΚΤΗΤΗ (29.10.2026): δημόσιο περιεχόμενο από το
    // φορολογικό ημερολόγιο, ο κόμβος εδώ και κάθε μήνας με πρόθεμα πιο κάτω.
    "/prothesmies",
    // ΚΑΙ ΤΑ ΠΑΚΕΤΑ. Η σελίδα φτιάχτηκε για να απαντά «τι περιλαμβάνει κάθε
    // πακέτο» ΠΡΙΝ την εγγραφή, μπήκε στον χάρτη του ιστότοπου με δικό της
    // σχόλιο ότι δεν ζει πίσω από τη σύνδεση — και ζούσε: γύριζε 307 προς το
    // /login, δηλαδή λέγαμε στη μηχανή αναζήτησης να ευρετηριάσει μια φόρμα
    // εισόδου. Ο φύλακας κοίταζε μόνο τους συνδέσμους του δημόσιου κελύφους
    // και η σελίδα δεν είναι συνδεδεμένη από εκεί· πλέον κοιτά και τον χάρτη.
    "/paketa",
    // Η ΣΕΛΙΔΑ ΓΙΑ ΛΟΓΙΣΤΕΣ. Περιγράφει την πύλη και τον φάκελο σε όποιον δεν
    // έχει ακόμη λογαριασμό· μπαίνει στον χάρτη, άρα ανοίγει χωρίς σύνδεση.
    "/logistes",
    // Η ΥΠΑΝΑΧΩΡΗΣΗ ΑΝΟΙΓΕΙ ΧΩΡΙΣ ΣΥΝΔΕΣΗ. Το άρθ. 11α της Οδηγίας 2011/83/ΕΕ
    // (Οδηγία (ΕΕ) 2023/2673· άρθ. 3ζα ν. 2251/1994) θέλει τη λειτουργία
    // διαθέσιμη σε όλη την προθεσμία· όποιος έχασε την πρόσβαση στον
    // λογαριασμό του έχει το ίδιο δικαίωμα (lib/legal/withdrawal.ts).
    "/ypanaxorisi",
    // ΤΟ /reset-password ΕΛΕΙΠΕ ΚΑΙ Η ΕΠΑΝΑΦΟΡΑ ΚΩΔΙΚΟΥ ΗΤΑΝ ΝΕΚΡΗ.
    // Η σελίδα είναι συνδεδεμένη από το «Ξέχασες τον κωδικό;» της εισόδου και
    // ο σύνδεσμος του email γυρίζει ΕΚΕΙ. Και στις δύο περιπτώσεις ο χρήστης
    // δεν έχει cookie συνεδρίας — αυτός είναι όλος ο λόγος που βρίσκεται εκεί —
    // οπότε ο έλεγχος τον έστελνε πίσω στο /login. Ο μόνος δρόμος επαναφοράς
    // γινόταν η υποστήριξη, δηλαδή ακριβώς η επιφάνεια που εκμεταλλεύεται η
    // κοινωνική μηχανική.
    "/reset-password",
    // ── Η ΕΠΙΣΤΡΟΦΗ ΑΠΟ ΤΟ EMAIL ΕΠΙΒΕΒΑΙΩΣΗΣ ────────────────────────────
    // Ιδιος κανόνας με το /reset-password και για τον ίδιο ακριβώς λόγο: ο
    // σύνδεσμος φτάνει ΠΡΙΝ υπάρξει συνεδρία — η διαδρομή είναι εκείνη που τη
    // γεννά, ανταλλάσσοντας το διακριτικό. Χωρίς αυτή τη γραμμή ο νέος
    // χρήστης ανακατευθυνόταν στη σύνδεση κρατώντας το διακριτικό στη
    // διεύθυνση, δηλαδή κατέληγε σε φόρμα εισόδου αντί για την εφαρμογή του.
    "/auth/callback",
    // ── ΤΟ ΤΑΜΕΙΟ ΕΞΗΓΕΙ ΜΟΝΟ ΤΟΥ ΤΗΝ ΑΝΩΝΥΜΗ ΕΠΙΣΚΕΨΗ ──────────────────
    // Η σελίδα έχει δική της κατάσταση «χωρίς συνεδρία», με το πακέτο στον
    // σύνδεσμο σύνδεσης, αλλά δεν έφτανε ποτέ εκεί: το 307 προς /login
    // προλάβαινε και η φόρμα εισόδου δεν έλεγε ότι το πακέτο κρατήθηκε. Η
    // σελίδα ζητά τη συνεδρία μόνη της πριν αγγίξει οτιδήποτε και ο σύνδεσμος
    // του εμπόρου βγαίνει από το /api/billing/checkout, που τη ζητά κι αυτό.
    "/tameio",
    // Η ΣΥΝΤΟΜΗ ΔΙΕΥΘΥΝΣΗ ΤΗΣ ΕΠΑΛΗΘΕΥΣΗΣ. Το «/verify/<κωδικός>» ήταν ήδη
    // δημόσιο· το σκέτο «/verify», που πληκτρολογεί όποιος έχει μόνο το χαρτί,
    // έστελνε στη σύνδεση. Εκεί ζει πλέον η φόρμα του κωδικού.
    "/verify",
    // Η ΑΓΓΛΙΚΗ ΒΙΤΡΙΝΑ (lib/i18n/paths.ts): αρχική, τιμές, εργαλεία, οδηγοί,
    // είσοδος, εγγραφή, νομικά. Ολα δημόσια, όπως τα ελληνικά τους ζεύγη· οι
    // υπόλοιπες σελίδες περνούν με πρόθεμα, πιο κάτω.
    "/en",
  ]);
  // Σελίδες με capability-token (/portal, /accountant, /checkin, /verify) είναι
  // δημόσιες by-design — η πρόσβαση ελέγχεται από το ίδιο το token, όχι από login.
  const isPublic = PUBLIC.has(pathname)
    || pathname.startsWith("/portal/") || pathname.startsWith("/accountant/")
    || pathname.startsWith("/checkin/") || pathname.startsWith("/verify/")
    || pathname.startsWith("/unsubscribe/")
    // Το «Πλήρωσα» των υπενθυμίσεων: το διακριτικό είναι το κλειδί, όχι η συνεδρία.
    || pathname.startsWith("/plirosa/")
    // Η αποδοχή του δώρου της κλήρωσης αξιολόγησης: το διακριτικό είναι το κλειδί.
    || pathname.startsWith("/doro/")
    // Η πρόσκληση του λογιστή προς τον πελάτη του (app/logistis/[code]): ο
    // πελάτης δεν έχει ακόμη λογαριασμό· η σελίδα στέλνει στην εγγραφή.
    || pathname.startsWith("/logistis/")
    // ── ΚΑΘΕ ΟΔΗΓΟΣ ΕΙΝΑΙ ΔΗΜΟΣΙΟΣ, ΟΧΙ ΜΟΝΟ ΟΣΟΙ ΘΥΜΗΘΗΚΑΜΕ ─────────────────
    // Οι πέντε οδηγοί του δεύτερου κύματος (27.09.2026) μπήκαν στον κατάλογο
    // και στον χάρτη του ιστότοπου και γύριζαν 307 προς το /login: ο κατάλογος
    // PUBLIC από πάνω τους ήξερε ονομαστικά μόνο τους πρώτους τέσσερις. Το ίδιο
    // σφάλμα είχε ήδη γίνει με το /paketa και με τη βραχυχρόνια. Οι οδηγοί είναι
    // εξ ορισμού δημόσιο περιεχόμενο· ο κανόνας γίνεται πρόθεμα.
    || pathname.startsWith("/odigos/")
    || pathname.startsWith("/prothesmies/")
    // Οι κόμβοι θέματος (17/11/2026, app/thema/hubs.ts): δημόσιοι όπως οι οδηγοί που μαζεύουν.
    || pathname.startsWith("/thema/")
    || pathname.startsWith("/en/")
    // Ο δεύτερος διανομέας (app/ana/[[...slug]]/page.tsx): οι σελίδες του είναι
    // οι δημόσιες φόρμες του /en, η έρευνα και η αρχική. Η διεύθυνση δεν
    // φτάνει ποτέ ως εδώ (ανακατευθύνεται πιο πάνω)· δηλώνεται για τον φύλακα
    // των δημόσιων διαδρομών.
    || pathname.startsWith("/ana/")
    // Η διπλή συναίνεση της διεύθυνσης υπενθυμίσεων φτάνει σε ΤΡΙΤΟ πρόσωπο που
    // δεν έχει λογαριασμό. Χωρίς αυτή τη γραμμή ο σύνδεσμος επιβεβαίωσης
    // γυρνούσε σε οθόνη εισόδου και ο έλεγχος που μπήκε για να προστατεύει
    // εκείνον τον τρίτο δεν λειτουργούσε ποτέ.
    || pathname.startsWith("/epivevaiosi-email/")
    // ── Η ΣΥΝΔΡΟΜΗ ΗΜΕΡΟΛΟΓΙΟΥ ─────────────────────────────────────────
    // Ο πελάτης εδώ δεν είναι περιηγητής με cookie: είναι το Google Calendar ή
    // το Ημερολόγιο του iPhone, που ζητά τη διεύθυνση κάθε λίγες ώρες χωρίς
    // άνθρωπο μπροστά. Μια ανακατεύθυνση σε φόρμα εισόδου θα του έδινε HTML
    // αντί για ημερολόγιο και μετά από λίγες αποτυχίες σβήνει τη συνδρομή
    // μόνος του — δηλαδή η λειτουργία θα «δούλευε» και θα έπαυε σιωπηλά.
    || pathname.startsWith("/imerologio/")
    // ── ΤΑ ΑΙΤΗΜΑΤΑ ΔΙΕΠΑΦΗΣ ΑΠΑΝΤΟΥΝ ΜΟΝΑ ΤΟΥΣ ─────────────────────────
    // Το /api/** ΔΕΝ κρίνεται από cookie εδώ, για δύο λόγους.
    //
    // Ο ΠΡΩΤΟΣ ΕΙΝΑΙ ΤΟ WEBHOOK ΤΟΥ ΕΜΠΟΡΟΥ. Φτάνει από άλλον διακομιστή,
    // χωρίς καμία συνεδρία και έπαιρνε 307 προς μια σελίδα εισόδου: κάθε
    // πληρωμή θα καταγραφόταν ως αποτυχία στον πίνακα του εμπόρου και
    // καμία συνδρομή δεν θα ενεργοποιούνταν ποτέ. Ο έλεγχός του δεν είναι
    // cookie — είναι η υπογραφή του σώματος και τη διαβάζει η ίδια η διαδρομή.
    //
    // Ο ΔΕΥΤΕΡΟΣ ΕΙΝΑΙ ΟΤΙ ΜΙΑ ΑΝΑΚΑΤΕΥΘΥΝΣΗ ΣΕ HTML ΔΕΝ ΕΙΝΑΙ ΑΠΑΝΤΗΣΗ ΣΕ
    // ΑΙΤΗΜΑ ΠΟΥ ΠΕΡΙΜΕΝΕΙ JSON. Το σωστό «δεν έχεις δικαίωμα» είναι 401 και
    // το λέει η διαδρομή που ξέρει τι ζητήθηκε. Κάθε μία ζητά τη συνεδρία μόνη
    // της· ο φύλακας scripts/guard-api-auth.mjs δεν αφήνει καμία να ξεχαστεί.
    || pathname.startsWith("/api/");

  // ── Η ΣΥΝΔΕΣΗ ΖΗΤΙΕΤΑΙ ΜΟΝΟ ΕΚΕΙ ΠΟΥ ΥΠΑΡΧΕΙ ΚΑΤΙ ΝΑ ΠΡΟΣΤΑΤΕΥΘΕΙ ──────────
  // Ηταν «ό,τι δεν είναι δημόσιο, πάει στη σύνδεση», δηλαδή και ό,τι ΔΕΝ
  // ΥΠΑΡΧΕΙ: μια διεύθυνση με ορθογραφικό λάθος έβγαζε στον ανώνυμο επισκέπτη
  // φόρμα εισόδου αντί για «η σελίδα δεν βρέθηκε» (28.09.2026, το βράδυ πριν
  // την πρώτη μαζική επισκεψιμότητα, με έγκριση ιδιοκτήτη). Η μόνη σελίδα που
  // ζητά συνεδρία είναι ο πίνακας· όλες οι άλλες του app/ είναι δημόσιες ή
  // κρίνονται από το διακριτικό τους.
  //
  // ΝΕΑ ΙΔΙΩΤΙΚΗ ΣΕΛΙΔΑ ΜΠΑΙΝΕΙ ΕΔΩ. Ο φύλακας scripts/guard-public-routes.mjs
  // κόβει κάθε σελίδα του app/ που δεν είναι ούτε δημόσια, ούτε με διακριτικό,
  // ούτε σε αυτόν τον κατάλογο: χωρίς αυτόν, μια νέα ιδιωτική σελίδα θα άνοιγε
  // σιωπηλά χωρίς σύνδεση. Τα δεδομένα θα τα φύλαγε ακόμη το RLS, η σελίδα όχι.
  const PRIVATE_PREFIXES = ["/dashboard"];
  const isPrivate = PRIVATE_PREFIXES.some(p => pathname === p || pathname.startsWith(p + "/"));

  // ── Η ΣΥΝΔΕΣΗ ΜΑΘΑΙΝΕΙ ΠΟΙΑ ΣΕΛΙΔΑ ΖΗΤΗΘΗΚΕ ─────────────────────────────
  // Αλλαζε μόνο η διαδρομή: η σελίδα που ζητήθηκε χανόταν και μετά τη σύνδεση
  // ο χρήστης έβλεπε τον σκέτο πίνακα. Τώρα πηγαίνει ως «next», με τους
  // ελέγχους του lib/auth/continuation.ts και χωρίς κανένα διακριτικό.
  if (!user && !isPublic && isPrivate) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = loginSearch(pathname, request.nextUrl.search);
    return NextResponse.redirect(url);
  }

  // ── Η ΜΙΣΗ ΣΥΝΕΔΡΙΑ ΔΕΝ ΑΝΟΙΓΕΙ ΣΕΛΙΔΑ ────────────────────────────────
  // Χρήστης με επαληθευμένη συσκευή και διακριτικό «aal1» γυρίζει στη σύνδεση,
  // όπου η ίδια οθόνη ζητά τον εξαψήφιο κωδικό. Το /login είναι στο PUBLIC,
  // οπότε δεν γεννιέται βρόχος.
  //
  // ΤΙ ΔΕΝ ΚΑΛΥΠΤΕΙ ΑΥΤΗ Η ΓΡΑΜΜΗ ΚΑΙ ΠΟΙΟΣ ΤΟ ΚΑΛΥΠΤΕΙ:
  //   · το /api/** μένει έξω (είναι μέσα στο isPublic). Κάθε διαδρομή με
  //     συνεδρία ζητά μόνη της το δεύτερο βήμα (lib/auth/secondStep.ts) και ο
  //     scripts/guard-api-auth.mjs δεν αφήνει καμία να το ξεχάσει·
  //   · το ίδιο διακριτικό μιλά κατευθείαν στο PostgREST του παρόχου. Εκεί
  //     κρίνει η βάση: restrictive πολιτική σε κάθε πίνακα δεδομένων χρήστη
  //     και πύλη μέσα στις SECURITY DEFINER (20261003120000).
  //
  // ΚΑΙ Ο ΧΩΡΟΣ ΤΟΥ ΛΟΓΙΣΤΗ. Είναι δημόσιος ως πρόθεμα (/accountant/), γιατί
  // ο σύνδεσμος του ιδιοκτήτη ανοίγει χωρίς λογαριασμό. Το /accountant/workspace
  // όμως δουλεύει με τη ΣΥΝΕΔΡΙΑ του λογιστή: σε μισή συνεδρία η βάση του
  // αρνείται τα πάντα και η σελίδα θα έδειχνε «δεν διαβάστηκε» αντί για τη
  // φόρμα του εξαψήφιου.
  const SECOND_STEP_TOO = ["/accountant/workspace"];
  if (needsSecondStep && (!isPublic || SECOND_STEP_TOO.includes(pathname))) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    // Μετά τον εξαψήφιο ο χρήστης γυρίζει εδώ, όχι στον πίνακα.
    url.search = loginSearch(pathname, request.nextUrl.search);
    return NextResponse.redirect(url);
  }

  // Σημείωση: ΔΕΝ ανακατευθύνουμε πλέον αυτόματα τον συνδεδεμένο χρήστη από τις
  // σελίδες σύνδεσης/εγγραφής. Οι ίδιες οι σελίδες δείχνουν ευγενικά ότι είναι ήδη
  // συνδεδεμένος και προσφέρουν «Μετάβαση στον πίνακα» ή «Αποσύνδεση» (αλλαγή λογαριασμού).

  if (isProd) supabaseResponse.headers.set("Content-Security-Policy", csp);
  return supabaseResponse;
}

export const config = {
  matcher: [
    // Το sw.js και το manifest ΠΡΕΠΕΙ να σερβίρονται χωρίς έλεγχο σύνδεσης:
    // ο browser τα ζητά και σε ανώνυμη επίσκεψη και μια ανακατεύθυνση στο
    // /login θα ακύρωνε σιωπηλά την εγκατάσταση της εφαρμογής.
    //
    // ── ΤΟ ΙΔΙΟ ΙΣΧΥΕ ΓΙΑ ΟΛΗ ΤΗΝ ΕΠΙΦΑΝΕΙΑ ΤΩΝ ΜΗΧΑΝΩΝ ΑΝΑΖΗΤΗΣΗΣ ────────
    // Τα `robots.txt`, `sitemap.xml` και `opengraph-image` είναι γραμμένα,
    // σωστά και δεν έβγαιναν ΠΟΤΕ έξω: δεν ήταν στον κατάλογο PUBLIC και δεν
    // εξαιρούνταν εδώ, οπότε κάθε ανώνυμο αίτημα —δηλαδή ΚΑΘΕ αίτημα μηχανής
    // αναζήτησης και κάθε προεπισκόπηση συνδέσμου σε μήνυμα— έπαιρνε 307 προς
    // το /login. Το Google δεν διάβασε ποτέ τον χάρτη του ιστότοπου και καμία
    // κοινοποίηση δεν έδειξε ποτέ εικόνα.
    //
    // Εξαιρούνται εδώ και όχι στο PUBLIC επίτηδες: δεν χρειάζονται ούτε
    // συνεδρία ούτε κεφαλίδες ασφαλείας — είναι στατικά αρχεία για μηχανές —
    // και έτσι δεν ξοδεύουν εκτέλεση middleware σε κάθε ανίχνευση.
    //
    // ── ΤΟ /health ΑΝΗΚΕΙ ΕΔΩ, ΟΧΙ ΣΤΟ /api/ ────────────────────────────────
    // Το liveness endpoint (app/health/route.ts) απαντά σε monitor μηχανές
    // (UptimeRobot) κάθε λίγα λεπτά με σκέτο 200. Είναι δημόσιο και ανώνυμο εξ
    // ορισμού· αν ζούσε κάτω από το `/api/` θα ήταν η μοναδική διαδρομή χωρίς
    // αυτο-έλεγχο σε έναν κατάλογο που ο guard-api-auth κρατά ερμητικά κλειστό.
    // Ζει λοιπόν δίπλα στα robots/sitemap, εκτός διαμεσολαβητή: δεν θέλει ούτε
    // συνεδρία ούτε CSP σε κάθε ping.
    //
    // ── ΤΟ ΑΡΧΕΙΟ ΕΠΑΛΗΘΕΥΣΗΣ ΤΟΥ SEARCH CONSOLE ΑΝΗΚΕΙ ΚΙ ΑΥΤΟ ΕΔΩ ──────────
    // Το Google ζητά ανώνυμα το `google<token>.html` (public/) για να αποδείξει
    // την ιδιοκτησία. Αν έπεφτε στο middleware θα έπαιρνε 307 προς /login και η
    // επαλήθευση δεν θα ολοκληρωνόταν ποτέ — ακριβώς όπως τα robots/sitemap.
    //
    // ── Η ΕΙΚΟΝΑ ΚΟΙΝΟΠΟΙΗΣΗΣ ΚΑΘΕ ΤΜΗΜΑΤΟΣ, ΟΧΙ ΜΟΝΟ ΤΗΣ ΡΙΖΑΣ ─────────────
    // Η εξαίρεση έπιανε μόνο το `/opengraph-image`, γιατί το αρνητικό βλέμμα
    // κοιτά την ΑΡΧΗ της διαδρομής. Ένα `app/<σελίδα>/opengraph-image.tsx`
    // σερβίρεται στο `/<σελίδα>/opengraph-image` και έπαιρνε 307 προς /login,
    // δηλαδή κάθε προεπισκόπηση συνδέσμου θα έμενε χωρίς εικόνα. Το
    // `(?:.*/)?` πιάνει την εικόνα σε όποιο βάθος κι αν ζει. Οι κάρτες των
    // οδηγών και των υπολογιστών βγαίνουν από το /og/<slug> (app/og/share.ts).
    //
    // ── ΚΑΙ ΤΟ /.well-known/ (RFC 8615) ─────────────────────────────────────
    // Το security.txt (RFC 9116) ζούσε στο public/ και ΔΕΝ διαβαζόταν ποτέ: κάθε
    // ανώνυμο αίτημα έπαιρνε 307 προς το /login. Ο ερευνητής που ψάχνει πού να
    // αναφέρει ευπάθεια έβρισκε φόρμα εισόδου και ο σύνδεσμος «πολιτική
    // γνωστοποίησης ευπαθειών» της σελίδας εμπιστοσύνης ήταν νεκρός. Ο φύλακας
    // guard-security-txt ελέγχει πλέον ότι η διαδρομή μένει έξω από εδώ.
    //
    // ── ΚΑΙ ΤΟ ΚΛΕΙΔΙ ΤΟΥ IndexNow ──────────────────────────────────────────
    // Το `/<κλειδί>.txt` (public/, INDEXNOW_KEY στο lib/core/site.ts) το ζητούν
    // ανώνυμα οι μηχανές για να επαληθεύσουν τον τομέα, όπως το αρχείο του
    // Search Console. Στατικό αρχείο για μηχανές: δεν θέλει ούτε συνεδρία ούτε
    // κεφαλίδες. Το lib/seo/indexnow.test.ts ελέγχει ότι μένει έξω από εδώ.
    "/((?!_next/static|_next/image|\\.well-known/|favicon.ico|sw\\.js|manifest\\.webmanifest|robots\\.txt|sitemap\\.xml|llms\\.txt|llms-full\\.txt|humans\\.txt|odigos/feed\\.xml|(?:.*/)?opengraph-image|og/|icon\\.svg|icons/|fonts/|google[0-9a-f]+\\.html|[0-9a-f]+\\.txt$|health$|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
