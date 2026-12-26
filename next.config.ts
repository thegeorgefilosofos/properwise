import type { NextConfig } from "next";
import { SUPABASE_URL } from "./lib/supabase/env";
import { perRequestRewrites } from "./lib/security/staticCsp";
import { ogFrameHash } from "./lib/core/ogFrameHash";

// ── Εκτός ευρετηρίου ─────────────────────────────────────────────────────────
// Το robots.txt τις αφήνει ανοιχτές ώστε η μηχανή να ΔΕΙ αυτή την κεφαλίδα.
const NOINDEX_PATHS = [
  "/portal/:path*", "/checkin/:path*", "/accountant/:path*", "/unsubscribe/:path*",
  "/plirosa/:path*", "/verify/:path*", "/verify", "/epivevaiosi-email/:path*",
  "/reset-password", "/en/reset-password", "/imerologio/:path*", "/tameio/:path*", "/tameio",
  "/doro/:path*",
];

// ── Security headers ─────────────────────────────────────────────────────────
// Το Content-Security-Policy ορίζεται πλέον στο proxy.ts (middleware) με
// per-request nonce, ώστε να φύγει το 'unsafe-inline' από το script-src. Εδώ
// μένουν οι υπόλοιπες κεφαλίδες. Σε development παραλείπουμε το HSTS (σπάει το
// http://localhost)· η CSP ούτως ή άλλως δεν στέλνεται σε dev από το middleware.
const isDev = process.env.NODE_ENV !== "production";

const securityHeaders = [
  ...(isDev ? [] : [
    { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  ]),
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // ── ΤΟ ΠΑΡΑΘΥΡΟ ΔΕΝ ΔΙΝΕΙ ΛΑΒΗ ΣΕ ΞΕΝΟ ORIGIN ─────────────────────────────
  // Cross-Origin-Opener-Policy απομονώνει το browsing context: ένα ξένο
  // αναδυόμενο παράθυρο δεν αποκτά αναφορά `window.opener` στη σελίδα μας, που
  // κλείνει μια οικογένεια διαρροών μεταξύ origin (XS-Leaks, tabnabbing).
  //
  // ΓΙΑΤΙ `same-origin-allow-popups` ΚΑΙ ΟΧΙ `same-origin`. Η σύνδεση με Google
  // (Supabase signInWithOAuth) είναι ροή ΑΝΑΚΑΤΕΥΘΥΝΣΗΣ, όχι popup — το
  // `same-origin` δεν θα την έσπαγε. Αλλά το `allow-popups` είναι το ασφαλές
  // ενδιάμεσο: κρατά την απομόνωση για ό,τι ΜΑΣ ανοίγει ξένο, χωρίς να κόψει
  // κανένα παράθυρο που ανοίγουμε ΕΜΕΙΣ. Η τιμή που συνιστά η ίδια η Google για
  // ιστότοπους με OAuth.
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  // Κάμερα (σάρωση) & μικρόφωνο (φωνή) επιτρέπονται μόνο στο ίδιο origin· η γεωθέση κλειστή.
  // Το `browsing-topics` έφυγε (22/12/2026): ο νέος Chromium δεν το αναγνωρίζει
  // και τύπωνε σφάλμα σε κάθε σελίδα (app/permissionsPolicy.test.ts).
  { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=()" },
];

const nextConfig: NextConfig = {
  // ── ΧΩΡΙΣ CDN ΜΠΡΟΣΤΑ, ΚΑΜΙΑ `stale-while-revalidate` ΣΤΟΝ ΠΕΡΙΗΓΗΤΗ (26/12/2026) ──
  // Οι δημόσιες σελίδες προαποδίδονται και ο Next τις στέλνει με
  // `s-maxage=…, stale-while-revalidate=…`, οδηγία για CDN. Η Vercel την
  // καταναλώνει στο δίκτυό της και δεν τη δίνει στον περιηγητή. Ο σκέτος
  // `next start` (CI, τοπικά) τη δίνει αυτούσια: το Chromium σερβίρει τότε
  // μπαγιάτικη προφόρτωση και ανοίγει ανανέωση παρασκηνίου που δεν κλείνει,
  // και το `networkidle` των σαρώσεων έληγε στα 30″ (e2e-same-number,
  // e2e-golden-tools). Εκτός Vercel το `expireTime` μηδενίζεται, οπότε ο Next
  // δεν γράφει καθόλου `stale-while-revalidate`. Στη Vercel (VERCEL=1 στο
  // χτίσιμο) μένει η προεπιλογή.
  ...(process.env.VERCEL ? {} : { expireTime: 0 }),
  // ── ΚΑΜΙΑ ΚΕΦΑΛΙΔΑ ΠΟΥ ΛΕΕΙ ΜΕ ΤΙ ΕΙΝΑΙ ΧΤΙΣΜΕΝΟΣ Ο ΙΣΤΟΤΟΠΟΣ ───────────────
  // Η παραγωγή έστελνε `x-powered-by: Next.js` σε κάθε απάντηση (έλεγχος
  // 19/10/2026). Δεν βοηθά κανέναν επισκέπτη και δίνει στον σαρωτή ευπαθειών
  // το πρώτο του βήμα χωρίς κόπο.
  poweredByHeader: false,
  // ── ΠΟΙΑ ΕΚΔΟΣΗ ΒΛΕΠΕΙ Ο ΧΡΗΣΤΗΣ ───────────────────────────────────────────
  // Χωρίς αυτό, μια αναφορά σφάλματος δεν λέει ΠΟΤΕ αν το πρόβλημα υπάρχει
  // ακόμη ή αν ο χρήστης κοιτά παλιά έκδοση. Χάθηκαν δύο γύροι διόρθωσης
  // ακριβώς εκεί: το σφάλμα είχε ήδη λυθεί και το preview σέρβιρε το προηγούμενο
  // build. Επτά χαρακτήρες commit στην οθόνη σφάλματος κλείνουν το ερώτημα.
  env: {
    NEXT_PUBLIC_BUILD_SHA:
      (process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.GIT_COMMIT_SHA ?? "").slice(0, 7) || "dev",
    // ΠΑΝΤΑ ΣΤΑΘΕΡΑ ΑΚΟΜΗ ΚΑΙ ΧΩΡΙΣ ΚΛΕΙΔΙ. Μεταβλητή NEXT_PUBLIC_ που δεν υπάρχει
    // ΔΕΝ αντικαθίσταται: μένει `process.env.X` στον κώδικα του περιηγητή, η
    // συνθήκη του app/useCaptcha.tsx δεν διπλώνεται και ο έλεγχος κατά των bots
    // έμπαινε στο /signup χωρίς να κάνει τίποτα (+1,7 KB, 11/11/2026). Με κενό
    // κείμενο ο minifier τον πετά.
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "").trim(),
    // Ο ΔΙΑΚΟΠΤΗΣ ΤΗΣ ΧΡΕΩΣΗΣ ΑΝΑ ΑΚΙΝΗΤΟ (lib/billing/pricing.ts). Η ΙΔΙΑ τιμή
    // στον διακομιστή (αποστολή στον μετρητή του εμπόρου) και στον περιηγητή
    // (τιμές στις οθόνες): χωρίς αυτή τη γραμμή ο περιηγητής θα έλεγε βασική
    // τιμή ενώ ο διακομιστής θα ανέφερε ακίνητα προς χρέωση. Κενή = κλειστός.
    CREEM_USAGE_LIVE: (process.env.CREEM_USAGE_LIVE ?? "").trim(),
    // Η ΕΚΔΟΣΗ ΤΟΥ ΣΧΕΔΙΟΥ ΤΩΝ ΚΑΡΤΩΝ ΚΟΙΝΟΠΟΙΗΣΗΣ (app/og/version.ts). Αποτύπωμα
    // των αρχείων που ζωγραφίζουν τις κάρτες· μπαίνει στο `?v=` του og:image,
    // ώστε το WhatsApp και τα άλλα να ξαναφέρνουν την εικόνα όταν αλλάζει.
    OG_FRAME_HASH: ogFrameHash(),
  },
  // ══ ΤΟ 83% ΚΑΘΕ ΣΥΝΑΡΤΗΣΗΣ ΗΤΑΝ ΜΙΑ ΒΙΒΛΙΟΘΗΚΗ ΠΟΥ ΔΕΝ ΚΑΛΕΙΤΑΙ ΠΟΤΕ ═══════
  //
  // ΜΕΤΡΗΜΕΝΟ, ΑΝΑ ΑΡΧΕΙΟ. Το ίχνος της `/privacy` —σελίδα νομικού κειμένου—
  // ζύγιζε 34,4 MB σε 239 αρχεία:
  //
  //     18,63 MB  @img/sharp-libvips-linux-x64   54%
  //      9,15 MB  @img/sharp-wasm32              27%
  //      4,52 MB  ο χρόνος εκτέλεσης του Next    13%
  //      0,78 MB  Ο ΔΙΚΟΣ ΜΑΣ ΚΩΔΙΚΑΣ             2%
  //
  // Το `sharp` είναι ο βελτιστοποιητής εικόνας του `next/image`. Το Next το
  // ιχνηλατεί σε ΚΑΘΕ συνάρτηση, γιατί το API βελτιστοποίησης ζει στον ίδιο
  // χρόνο εκτέλεσης — ανεξάρτητα από το αν το καλεί κανείς.
  //
  // ΔΕΝ ΤΟ ΚΑΛΕΙ ΚΑΝΕΙΣ. Το `next/image` δεν χρησιμοποιείται πουθενά στην
  // εφαρμογή — κι αυτό είναι ΑΠΟΦΑΣΗ, γραμμένη σε δύο σημεία: στο
  // `components/Theme.tsx` (εικόνες χρόνου εκτέλεσης από `data:` κι από το
  // Storage, που το `next/image` δεν μπορεί να επεξεργαστεί) κι στο
  // `app/PwaProvider.tsx` (ο χρόνος εκτέλεσής του έμπαινε στο κρίσιμο μονοπάτι
  // κάθε σελίδας). Οι δεκαπέντε εικόνες του `public/` σερβίρονται ως στατικά
  // αρχεία από το CDN, χωρίς να περάσουν ποτέ από βελτιστοποιητή.
  //
  // ΤΙ ΑΛΛΑΖΕΙ ΓΙΑ ΤΟΝ ΧΡΗΣΤΗ: τίποτα. Καμία εικόνα δεν περνά σήμερα από το
  // `/_next/image`, άρα καμία δεν αλλάζει διαδρομή, μέγεθος ή ποιότητα.
  //
  // ΤΟ `unoptimized` ΜΟΝΟ ΤΟΥ ΔΕΝ ΑΡΚΕΙ — ΜΕΤΡΗΘΗΚΕ. Δηλώνει ότι δεν υπάρχει
  // βελτιστοποίηση εικόνας, αλλά ο ιχνηλάτης του Next συμπεριλαμβάνει το
  // `sharp` ούτως ή άλλως: 910 → 870 MB, μείωση 4%. Ο αποκλεισμός πρέπει να
  // γραφτεί ρητά, από κάτω. Η δήλωση μένει γιατί είναι ΑΛΗΘΗΣ κι είναι αυτή
  // που κάνει τον αποκλεισμό ασφαλή: χωρίς αυτήν, ένα μελλοντικό `next/image`
  // θα ζητούσε βιβλιοθήκη που δεν θα υπήρχε στο πακέτο.
  images: { unoptimized: true },
  // Ο,τι δεν καλείται, δεν ταξιδεύει. Το `@img/**` είναι οι δυαδικοί του sharp
  // (libvips, wasm, ο εγγενής x64) κι το `sharp/**` ο περιτυλιγμένος κώδικας.
  outputFileTracingExcludes: {
    // Το react.development.js (49 KB) ανέβαινε σε ΚΑΘΕ συνάρτηση, 70 φορές: 3,4 MB
    // ανά ανάπτυξη. Το node_modules/react/index.js το φορτώνει μόνο όταν
    // NODE_ENV !== 'production'· στο Vercel είναι πάντα production.
    //
    // ΚΑΙ ΤΟ jsonwebtoken ΤΟΥ NEXT (121 KB × 70 = 8,5 MB ανά ανάπτυξη, 20/10/2026).
    // Το φορτώνει ΜΟΝΟ το try-get-preview-data, για το cookie της λειτουργίας
    // προεπισκόπησης (draft mode) και μόνο όταν το cookie φέρει το μυστικό
    // previewModeId του χτισίματος. Η εφαρμογή δεν καλεί πουθενά `draftMode()`
    // ούτε `setPreviewData` (grep σε app/ και lib/). Και αν φτάσει ποτέ εκεί, η
    // κλήση ζει μέσα σε try/catch που σβήνει το cookie και συνεχίζει χωρίς
    // προεπισκόπηση (app-page-turbo.runtime.prod.js), οπότε η έλλειψη του αρθρώματος
    // δεν ρίχνει σελίδα. Η εξοικονόμηση κάλυψε τις δύο νέες συναρτήσεις της
    // υπαναχώρησης (/ypanaxorisi, /api/withdrawal), περίπου 4,8 MB.
    // Από το Next 16.4.4 το try-get-preview-data φορτώνει το fast-jwt στη θέση
    // του jsonwebtoken (ίδια χρήση, ίδιο try/catch). Η εξαίρεση ακολουθεί το νέο
    // όνομα: 131.737 bytes × 83 = 10,9 MB ανά ανάπτυξη (16/11/2026, 16.4.5:
    // 200,0 → 189,0 MB).
    //
    // ΚΑΙ ΟΙ ΔΥΟ ΑΔΕΙΕΣ ΤΟΥ @vercel/og (2 × 16.725 bytes, 05/11/2026). Τα LICENSE
    // του og και του satori ανέβαιναν μαζί με τις συναρτήσεις των εικόνων
    // κοινοποίησης· κείμενο που δεν διαβάζει κανείς κατά την εκτέλεση (το og
    // φορτώνει μόνο .js, .wasm και γραμματοσειρές). Η εξοικονόμηση κάλυψε την
    // αλλαγή στα κομμάτια του πελάτη από τη διόρθωση της αναπροσαρμογής (#484).
    //
    // ΚΑΙ ΤΟ ws ΤΟΥ NEXT (46.035 bytes × 83 = 3,8 MB ανά ανάπτυξη, 16/11/2026,
    // μέτρηση σε χτίσιμο του main b71286c: 192,7 → 188,9 MB). Το φορτώνει ΜΟΝΟ
    // το next/dist/server/node-environment-baseline.js, μέσα σε getter του
    // `globalThis.WebSocket` που ορίζεται μόνο όταν ο Node ΔΕΝ έχει δικό του
    // WebSocket. Ο Node 22 το έχει ενσωματωμένο (.nvmrc, CI: 22) και ο κώδικας
    // του διακομιστή δεν ανοίγει ποτέ WebSocket (το realtime ζει στον περιηγητή).
    // Αν το έργο γυρίσει ποτέ σε Node κάτω από 22, η εξαίρεση φεύγει.
    //
    // ΚΑΙ ΤΟ hash.js ΤΟΥ NEXT (8.590 bytes × 85 = 0,73 MB ανά ανάπτυξη, 16/11/2026).
    // Από όσα ανεβαίνουν, ΜΟΝΟ το next/dist/server/lib/route-cache-key.js το
    // ζητά, μέσα στον κλάδο `NEXT_RUNTIME === 'edge'`· στον Node το ίδιο
    // κλειδί βγαίνει από το `createHash` του `crypto`. Οι runtime του next
    // κουβαλούν δικό τους, ενσωματωμένο shared/lib/hash.js. Καμία διαδρομή δεν
    // τρέχει σε edge (grep `runtime` σε app/).
    //
    // ΚΑΙ ΤΟ index.edge.js ΤΟΥ @vercel/og (738.910 bytes, μόνο στο /og/[slug]).
    // Το next/og διαλέγει `NEXT_RUNTIME === 'edge' ? index.edge.js : index.node.js`
    // και το χτίσιμο λύνει τη συνθήκη: το κομμάτι του /og φορτώνει μόνο το
    // index.node.js, το index.edge.js δεν το ονομάζει κανένα αρχείο που τρέχει
    // (μόνο ένα .map). Οι δύο μαζί κάλυψαν τις δύο νέες συναρτήσεις της κλήρωσης
    // (/doro/[token], /api/doro): 190,4 → 188,9 MB στο χτίσιμο του CI (Turbopack).
    //
    // ΚΑΙ ΤΟ @opentelemetry/api ΤΟΥ node_modules (29/11/2026). Ηρθε ως εξάρτηση του
    // @anthropic-ai/sdk, που το καλούν ΜΟΝΟ τα scripts/research/** (#635), όχι
    // συνάρτηση της εφαρμογής. Το next το παίρνει όμως σε ΚΑΘΕ συνάρτηση, γιατί
    // το server/lib/trace/tracer.js και το instrumentation-node-extensions.js
    // δοκιμάζουν πρώτα `require('@opentelemetry/api')` και, αν λείπει, πέφτουν στο
    // ενσωματωμένο next/dist/compiled/@opentelemetry/api (μέσα σε try/catch,
    // ίδια API, ήδη στο ίχνος). Το instrumentation.ts δεν γράφει παροχέα OTel.
    // 5,91 MB ανά ανάπτυξη· κάλυψαν τη νέα συνάρτηση /dashboard/paroxoi (Γ1).
    // Αν μπει ποτέ δικός μας παροχέας OTel, η εξαίρεση φεύγει.
    // ΚΑΙ ΤΟ pdfmake ΣΤΗΝ ΠΥΛΗ ΕΝΟΙΚΙΑΣΤΗ (11/12/2026, 1,7 MB). Η απόδειξη πληρωμής
    // φτιάχνεται στον περιηγητή, με `import()` μέσα στο πάτημα του κουμπιού
    // (app/portal/[token]/PortalRecords.tsx). Το Turbopack γράφει όμως και κομμάτι
    // SSR για τη δυναμική εισαγωγή και το ίχνος της σελίδας το ανέβαζε. Στον
    // διακομιστή η εισαγωγή δεν εκτελείται ποτέ: το κομμάτι φορτώνεται μόνο όταν
    // τρέξει το `import()`, δηλαδή μόνο σε πάτημα, που γίνεται στον περιηγητή.
    '/portal/*': ['.next/server/chunks/ssr/*pdfmake*'],
    // ΚΑΙ ΤΑ ΑΓΓΛΙΚΑ ΛΕΞΙΚΑ ΤΟΥ ΠΙΝΑΚΑ (15/12/2026, 2,42 MB ανά ανάπτυξη: 29 κομμάτια
    // × 6 συναρτήσεις, /dashboard, /dashboard/paroxoi, /accountant/*, /signup, /en).
    // Κάθε `lib/i18n/en/app/*` φτάνει ΜΟΝΟ από τα `import()` του `LOADERS` στο
    // lib/i18n/appEn.tsx, ίδια περίπτωση με το pdfmake πιο πάνω: το Turbopack γράφει
    // κομμάτι SSR για τη δυναμική εισαγωγή κι το ίχνος το ανέβαζε. Στον διακομιστή
    // οι φορτωτές δεν τρέχουν ποτέ: το `loadAppEn` καλείται μόνο από `useEffect`
    // (`useAppEn`) κι από το `withAppEn` όταν `document.documentElement.lang ===
    // 'en'`, που στον διακομιστή είναι πάντα ψευδές (δεν υπάρχει `document`).
    // Στατική εισαγωγή λεξικού φτάνει μόνο σε διαδρομές API (Νόα, εβδομαδιαία
    // σύνοψη), που χτίζονται στο chunks/ κι όχι στο chunks/ssr/. Το φυλάει το
    // lib/i18n/appEnTrace.test.ts: στατική εισαγωγή που φτάνει σε σελίδα θα έβαζε
    // το κομμάτι στη φόρτωσή της κι η εξαίρεση θα την έριχνε.
    '**/*': ['node_modules/@img/**', 'node_modules/sharp/**', 'node_modules/react/cjs/react.development.js', 'node_modules/next/dist/compiled/fast-jwt/**', 'node_modules/next/dist/compiled/@vercel/og/**/LICENSE', 'node_modules/next/dist/compiled/ws/**', 'node_modules/next/dist/compiled/hash.js/**', 'node_modules/next/dist/compiled/@vercel/og/index.edge.js', 'node_modules/@opentelemetry/api/**', '.next/server/chunks/ssr/lib_i18n_en_app_*'],
  },
  // ── ΟΙ ΔΙΕΥΘΥΝΣΕΙΣ ΠΟΥ ΠΛΗΚΤΡΟΛΟΓΕΙ Ο ΚΟΣΜΟΣ ─────────────────────────────
  // Τα αγγλικά ονόματα που δοκιμάζει όποιος ψάχνει τιμές, εργαλεία ή cookies.
  // Χωρίς αυτά έβγαιναν «δεν βρέθηκε» (πριν τις 28.09.2026: φόρμα εισόδου).
  // Μόνιμες (301), απόφαση ιδιοκτήτη: οι μηχανές αναζήτησης μεταφέρουν τη
  // διεύθυνση στη σελίδα που υπάρχει. Δεν υπάρχει σελίδα-κατάλογος εργαλείων,
  // οπότε το /calculators πάει στον πιο ζητούμενο υπολογιστή, που συνδέεται με
  // τους άλλους τρεις. Το cookies δείχνει την ενότητα του Απορρήτου με το
  // `anchorOf` του τίτλου της (app/legal-shell.tsx).
  // ── Ο ΧΑΡΤΗΣ ΙΣΤΟΤΟΠΟΥ ΧΩΡΙΣ ΔΙΚΗ ΤΟΥ ΣΥΝΑΡΤΗΣΗ (16/11/2026) ─────────────────
  // Το /xartis αποδίδεται από τον υπάρχοντα διανομέα του /en (app/xartis/view.tsx,
  // `XARTIS_INTERNAL` στο app/siteCatalog.ts). Η διεύθυνση στον περιηγητή μένει
  // /xartis και ο διαμεσολαβητής τρέχει πάνω της: γλώσσα, nonce, canonical.
  async rewrites() {
    return [
      { source: "/xartis", destination: "/en/_xartis" },
      // ΟΙ ΚΟΜΒΟΙ ΘΕΜΑΤΟΣ ΚΑΙ Η ΜΕΘΟΔΟΛΟΓΙΑ (17/11/2026), με τον ίδιο τρόπο:
      // τέσσερις σελίδες, καμία νέα συνάρτηση (`HUB_INTERNAL`, `METHOD_INTERNAL`
      // στο app/thema/hubs.ts). Slug που δεν είναι στον κατάλογο δίνει 404.
      { source: "/thema/:slug", destination: "/en/_thema/:slug" },
      { source: "/methodologia", destination: "/en/_methodologia" },
      // ΟΙ ΣΕΛΙΔΕΣ ΑΝΑ ΑΙΤΗΜΑ ΤΟΥ ΔΕΥΤΕΡΟΥ ΔΙΑΝΟΜΕΑ (26/12/2026): η έρευνα, οι
      // αγγλικές φόρμες λογαριασμού και η αγγλική υπαναχώρηση. Ο διανομέας του
      // /en προαποδίδει και δεν μπορεί να αποδώσει ανά αίτημα· αυτές κρατούν το
      // nonce τους (lib/security/staticCsp.ts, app/ana/[[...slug]]/page.tsx).
      ...perRequestRewrites(),
      // Η ΣΥΓΚΡΙΣΗ ΜΕ ΤΟ EXCEL ΚΑΙ ΤΟ myAADE (14/12/2026): ίδιος διανομέας, καμία νέα
      // συνάρτηση (`SYGKRISI_INTERNAL` στο app/siteCatalogCore.ts).
      { source: "/sygkrisi-excel-myaade", destination: "/en/_sygkrisi-excel-myaade" },
      // «Τι νέο» (21/12/2026), με τον ίδιο τρόπο: καμία νέα συνάρτηση
      // (`NEA_INTERNAL` στο app/nea/path.ts).
      { source: "/nea", destination: "/en/_nea" },
      // ΟΙ ΟΔΗΓΟΙ ΧΩΡΙΣ ΔΙΚΗ ΤΟΥΣ ΣΥΝΑΡΤΗΣΗ (22/12/2026): `GUIDE_INTERNAL` στο
      // app/odigos/GuideDoc.tsx. Οι επανεγγραφές του πίνακα τρέχουν μετά το σύστημα
      // αρχείων, οπότε οδηγός με δικό του page.tsx απαντά πρώτος. Slug που δεν
      // είναι στον διανομέα δίνει 404.
      { source: "/odigos/:slug", destination: "/en/_odigos/:slug" },
      // «Για τον Τύπο» (22/12/2026), με τον ίδιο τρόπο (`TYPOS_INTERNAL` στο app/typos/path.ts).
      { source: "/typos", destination: "/en/_typos" },
      // «Δικαιούμαι το Σπίτι μου ΙΙΙ;» (23/12/2026), με τον ίδιο τρόπο: η διεύθυνση
      // των αναρτήσεων, με δική της κάρτα (`SPITI3_INTERNAL` στο app/spiti-mou-3/path.ts).
      { source: "/spiti-mou-3", destination: "/en/_spiti-mou-3" },
      // Η ΕΠΙΒΕΒΑΙΩΣΗ ΤΗΣ ΝΟΑΣ (10/12/2026): η ίδια συνάρτηση με το /api/anthropic,
      // καμία νέα (app/api/anthropic/confirm.ts). Μία ακόμη θα ζύγιζε 1,95 MB.
      { source: "/api/noa/confirm", destination: "/api/anthropic?noa=confirm" },
      // Ο ΔΙΑΚΟΜΙΣΤΗΣ MCP (21/12/2026): τρέχει ως Supabase Edge Function
      // (supabase/functions/mcp) γιατί ως διαδρομή εδώ ζύγιζε 2,44 MB και το
      // σύνολο θα περνούσε το όριο (lib/mcp/http.ts). Το Vercel απλώς προωθεί·
      // η διεύθυνση που δίνεται στον Claude και στο ChatGPT μένει δική μας.
      ...(SUPABASE_URL ? [{ source: "/api/mcp", destination: `${SUPABASE_URL}/functions/v1/mcp` }] : []),
    ];
  },
  async redirects() {
    return [
      // Ο κόμβος των εργαλείων υπάρχει από 27/10/2026 (/ergaleia): η αγγλική
      // λέξη οδηγεί σε όλους τους υπολογισμούς, όχι μόνο στον φόρο ενοικίων.
      { source: "/calculators", destination: "/ergaleia", statusCode: 301 },
      { source: "/pricing", destination: "/paketa", statusCode: 301 },
      { source: "/cookies", destination: "/privacy#cookies-kai-synafeis-technologies", statusCode: 301 },
      // ΚΑΙ ΤΑ ΕΛΛΗΝΙΚΑ ΣΥΝΤΟΜΑ (12.10.2026). Ο έλεγχος αγοράς της ημέρας
      // δοκίμασε πέντε διευθύνσεις που μοιάζουν φυσικές και πήρε «δεν βρέθηκε»
      // σε όλες. Δεν υπήρξαν ποτέ ως σελίδες· οδηγούν στον υπολογιστή του θέματος.
      { source: "/revma", destination: "/sygkrisi-timologion-revmatos", statusCode: 301 },
      { source: "/energeia", destination: "/sygkrisi-timologion-revmatos", statusCode: 301 },
      { source: "/odigos/timologia-revmatos", destination: "/sygkrisi-timologion-revmatos", statusCode: 301 },
      { source: "/stegastiko", destination: "/ypologismos-stegastikou-daneiou", statusCode: 301 },
      { source: "/ypologismos-daneiou", destination: "/ypologismos-stegastikou-daneiou", statusCode: 301 },
      // Ο κόμβος είναι ενικός· ο πληθυντικός είναι αυτό που πληκτρολογεί κανείς.
      { source: "/odigoi", destination: "/odigos", statusCode: 301 },
      // ΣΥΝΤΟΜΗ ΔΙΕΥΘΥΝΣΗ ΓΙΑ ΤΑ SOCIAL (19.10.2026), χωρίς ψηφία ώστε να χωρά σε
      // λεζάντα (guard-post-numbers). Προσωρινή (307): δείχνει πάντα τον οδηγό του
      // τρέχοντος «Σπίτι μου» και θα αλλάξει προορισμό με το επόμενο πρόγραμμα.
      { source: "/spiti-mou", destination: "/odigos/spiti-mou-3-ti-allazei", permanent: false },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Ιδιωτικές σελίδες με token ή στοιχεία χρήστη: noindex ως κεφαλίδα, ώστε
      // να ισχύει και για τις διαδρομές χωρίς HTML (ροή ημερολογίου, αρχεία).
      ...NOINDEX_PATHS.map((source) => ({
        source,
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      })),
      // Ο service worker ΔΕΝ επιτρέπεται να αποθηκευτεί. Αν ο browser κρατήσει
      // παλιό sw.js, κρατά και τη στρατηγική cache που μπορεί να σερβίρει
      // ασύμβατα αρχεία build. Είναι το μοναδικό αρχείο όπου η μηδενική
      // αποθήκευση είναι απαίτηση ορθότητας και όχι προτίμηση.
      {
        source: "/sw.js",
        headers: [{ key: "Cache-Control", value: "public, max-age=0, must-revalidate" }],
      },
    ];
  },
};

export default nextConfig;
