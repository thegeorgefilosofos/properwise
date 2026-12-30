// ═══════════════════════════════════════════════════════════════════════════
// Ο ΚΑΤΑΛΟΓΟΣ ΤΩΝ ΜΕΤΑΛΛΑΞΕΩΝ: ΤΟ ΣΦΑΛΜΑ ΚΑΘΕ ΦΥΛΑΚΑ, ΓΡΑΜΜΕΝΟ ΜΙΑ ΦΟΡΑ
// ─────────────────────────────────────────────────────────────────────────
// Κάθε εγγραφή εισάγει ΑΚΡΙΒΩΣ το σφάλμα για το οποίο γράφτηκε ο φύλακας. Ο
// πάγκος (`scripts/verify-guards.mjs`) την εφαρμόζει, τρέχει τον φύλακα και
// απαιτεί κόκκινο· μετά την ξηλώνει.
//
// ΤΡΕΙΣ ΜΟΡΦΕΣ:
//   { add: 'διαδρομή', content: '…' }   νέο αρχείο με την παράβαση μέσα
//   { file: 'διαδρομή', from: '…', to: '…' }   στοχευμένη αλλαγή σε υπαρκτό
//   { remove: 'διαδρομή' }              σβήσιμο αρχείου που ο φύλακας απαιτεί
//
// Πίνακας από εγγραφές σημαίνει «δοκίμασε με τη σειρά ώσπου να κοκκινίσει»:
// χρήσιμο όπου η παράβαση μπορεί να ζήσει σε δύο διαφορετικά σημεία.
//
// ΓΙΑΤΙ ΝΕΟ ΑΡΧΕΙΟ ΟΠΟΥ ΓΙΝΕΤΑΙ. Μια αλλαγή σε υπαρκτό αρχείο κινδυνεύει να
// μείνει πίσω αν ο πάγκος διακοπεί βίαια. Ένα νέο αρχείο απλώς σβήνεται και
// αν μείνει, το `git status` του πάγκου το φωνάζει αμέσως.
// ═══════════════════════════════════════════════════════════════════════════

/** Σκελετός component οθόνης, για φύλακες που σαρώνουν .tsx. */
const tsx = (body) => `export default function MutationProbe() {\n  return (\n${body}\n  )\n}\n`

/** Ροή-δόλωμα για τον φύλακα των logs: ένα βήμα με το σενάριο `body`. */
const MUT_WF = '.github/workflows/__mut_backup_logs__.yml'
const wfRun = (body) => `name: m\non: workflow_dispatch\njobs:\n  m:\n    runs-on: ubuntu-latest\n    steps:\n      - run: |\n${body.split('\n').map(l => `          ${l}`).join('\n')}\n`

export const MUTATIONS = {
  // Συντελεστής ΕΝΦΙΑ που αλλάζει χωρίς δήλωση διόρθωσης (22/12/2026): η πρόταση
  // «το διορθώνουμε και σε ειδοποιούμε» θα γινόταν ψέμα χωρίς γραμμή στο
  // public.corrections. Και μια δήλωση «διόρθωση» που δείχνει σε μετάβαση χωρίς τη γραμμή.
  'corrections-log': { every: [
    { file: 'lib/billing/enfia.ts', from: 'export const ENFIA_AUX_COEF = 0.10', to: 'export const ENFIA_AUX_COEF = 0.12' },
    { file: 'lib/legal/correctionsLedger.json', from: '"values": "9b01b6adbbdc21a1",\n      "because": "correction",\n      "migration": "20261227150000_oi_diorthoseis_enfia_kai_e9_xoris_email.sql"', to: '"values": "9b01b6adbbdc21a1",\n      "because": "correction",\n      "migration": "20261225160000_i_trofodosia_tis_ekt_xanadokimazei.sql"' },
  ] },
  // Ψηφία φόρου γραμμένα με το χέρι στη γνώση της Νόας (10/12/2026).
  'persona-tax-digits': { file: 'app/dashboard/components/assistantPersona.ts', from: 'Ισχύει τεκμαρτή έκπτωση χωρίς παραστατικά·', to: 'Ισχύει τεκμαρτή έκπτωση 5% έως 12.000€ χωρίς παραστατικά·' },
  // Η κλίμακα ενοικίων με το χέρι στην οδηγία της Νόας, όπως ήταν ως τις 10/12/2026.
  // Και οι δύο γραφές που ξέφευγαν (αξιολόγηση #745): «ως» και τα αγγλικά «up to €12,000».
  'rental-brackets-prose': { every: [
    { file: 'app/dashboard/components/assistantPersona.ts',
      from: '(άρθρο 40): ${bracketsSentence(RENTAL_TAX_BRACKETS_2026)} (εισοδήματα από ${FIRST_YEAR_NEW_BRACKETS}).',
      to: '(άρθρο 40): 15% έως 12.000€, 25% από 12.000–24.000, 35% από 24.000–36.000, 45% άνω των 36.000.' },
    { add: 'lib/assistant/__mut_brackets_os__.ts', content: "export const scale = 'Φόρος 15% ως 12.000€ και 25% ως 24.000€'\n" },
    { add: 'lib/i18n/en/__mut_brackets_en__.ts', content: "export const scale = 'Tax is 15% up to €12,000 and 25% up to €24,000'\n" },
  ] },
  // Η Νόα έγραφε στη φωνή χωρίς πάτημα (έλεγχος 10/12/2026): η ενέργεια μετά την
  // εκφώνηση, νέα αυτόματη κλήση σε effect, και η δαπάνη στη λίστα του «χωρίς πάτημα».
  'noa-tap': { every: [
    { file: 'app/dashboard/components/assistant/useAssistantChat.ts', from: '          if (!isReach && runsWithoutTap(action)) runAction(action, true);\n', to: '          if (action && !isReach) runAction(action, true);\n' },
    { add: 'app/dashboard/components/assistant/__mut_noa_tap__.ts', content: "export const auto = (runAction: (a: unknown, k?: boolean) => void, a: unknown) => { setTimeout(() => runAction(a, true), 0) }\n" },
    { file: 'app/dashboard/components/assistant/model.ts', from: "new Set<Action['type']>(['go', 'scan', 'reach'])", to: "new Set<Action['type']>(['go', 'scan', 'reach', 'expense'])" },
  ] },
  // Στο τηλέφωνο η Νόα δεν αιωρείται (απόφαση 11/12/2026). Πέντε σφάλματα, το καθένα με τη δική του απόδειξη:
  // το πλωτό κουμπί ξανά στο τηλέφωνο, άλλο όριο τηλεφώνου, λωρίδα 64 πίσω στο
  // CSS, φαρδύτερη άδεια ζώνη στο e2e και η Νόα έξω από το «Μενού».
  'noa-phone': { every: [
    { file: 'app/dashboard/components/PropertyAssistant.tsx', from: '{!open && !overlayOpen && !phoneNav && (', to: '{!open && !overlayOpen && (' },
    { file: 'components/usePhoneNav.ts', from: "const QUERY = '(max-width: 768px)';", to: "const QUERY = '(max-width: 600px)';" },
    { file: 'app/globals.css', from: '  :root:has(.bottom-nav) .app-content { padding-bottom: 24px; }\n', to: '  :root:has(.bottom-nav) .app-content { padding-bottom: 24px; }\n  :root:has(.bottom-nav):has(.pa-fab-wrap) .app-main { padding-bottom: calc(var(--nav-h) + env(safe-area-inset-bottom, 0px) + 64px); }\n' },
    { file: 'scripts/e2e-noa-cover.mjs', from: 'r.gap > 1)', to: 'r.gap > 65)' },
    { file: 'app/dashboard/page.tsx', from: 'onClick={()=>{ setSidebarOpen(false); askAssistant(); }}', to: 'onClick={()=>{ setSidebarOpen(false); }}' },
  ] },
  // Το `.limit(2000)` του προγραμματιστή της ουράς, ξαναφερμένο: ο διακομιστής το κόβει στις 1.000.
  // Το κλειδί του λογιστή σε log: ακριβώς το σφάλμα του guard-mydata-key.
  // Ε2 (24/11/2026), Ε2β (7/12/2026): κάθε κανόνας χωριστά. Το κλειδί σε log, σε αποθήκευση του
  // φυλλομετρητή, σε κλήση της βάσης· συνάρτηση που το φυλάει ή cron που αντλεί
  // χωρίς τον λογιστή, ζωντανά στο τέλος των μεταναστεύσεων.
  'mydata-key': { every: [
    { file: 'supabase/functions/mydata-sync/index.ts', from: "  const next = afterRun(r, source)\n", to: "  const next = afterRun(r, source)\n  console.log('mydata creds', creds.key)\n" },
    { add: 'lib/mydata/__mut_storage__.ts', content: "export const keep = (k: string) => window.sessionStorage.setItem('mydata', k)\n" },
    { add: 'lib/mydata/__mut_rpc__.ts', content: "export const save = (db: any, key: string) => db.rpc('mydata_save', { p_key: key })\n" },
    { add: 'supabase/migrations/29991231235959_mut_mydata_key.sql', content: "create or replace function public.mydata_key_store(p_accountant uuid, p_user_id text, p_key text)\nreturns void language sql as $$ select 1 $$;\n" },
    { add: 'supabase/migrations/29991231235958_mut_mydata_cron.sql', content: "select cron.schedule('mydata-sync-nightly', '17 1 * * *', format($cron$ select net.http_post(url := %L) $cron$, 'https://x/functions/v1/mydata-sync'));\n" },
    // Απόφαση ιδιοκτήτη 11/12/2026: ΕΝΑΣ προγραμματισμένος δρόμος. Ο,τι άλλο κοκκινίζει:
    // cron που αντλεί για λογιστή, δεύτερη «auto», cron που διαβάζει κλειδιά,
    // επιλογή που πιάνει άδεια μέσω λογιστή ή χωρίς νέα αποδοχή, κλειδί για άλλον.
    { add: 'supabase/migrations/29991231235950_mut_mydata_cron_sync.sql', content: "select cron.schedule('mydata-sync-hourly', '7 * * * *', format($cron$ select net.http_post(url := %L, body := '{\"action\":\"sync\"}'::jsonb) $cron$, 'https://x/functions/v1/mydata-sync'));\n" },
    { add: 'supabase/migrations/29991231235949_mut_mydata_cron_twice.sql', content: "select cron.schedule('mydata-auto-twice', '33 14 * * *', format($cron$ select net.http_post(url := %L, body := '{\"action\":\"auto\"}'::jsonb) $cron$, 'https://x/functions/v1/mydata-sync'));\n" },
    { add: 'supabase/migrations/29991231235948_mut_mydata_cron_keys.sql', content: "select cron.schedule('mydata-key-peek', '9 3 * * *', $cron$ select public.mydata_key_get(user_id) from private.mydata_keys $cron$);\n" },
    { add: 'supabase/migrations/29991231235947_mut_mydata_pick_all.sql', content: "create or replace function public.mydata_auto_pick()\nreturns uuid language plpgsql security definer set search_path = '' as $$\ndeclare v uuid;\nbegin\n  select c.client_id into v from public.mydata_consents c where c.revoked_at is null limit 1;\n  return v;\nend $$;\nrevoke all on function public.mydata_auto_pick() from public, anon, authenticated;\ngrant execute on function public.mydata_auto_pick() to service_role;\n" },
    { file: 'supabase/functions/mydata-sync/index.ts', from: '        creds: (picked) => storedCreds(picked),\n', to: '        creds: () => storedCreds(String(body.clientId)),\n' },
    // Αξιολόγηση 11/12/2026: το όνομα `picked` δεν αποδεικνύει τίποτα· η τιμή έρχεται από το σώμα.
    { file: 'supabase/functions/mydata-sync/index.ts', from: '        creds: (picked) => storedCreds(picked),\n', to: '        creds: () => { const picked = String(body.clientId); return storedCreds(picked) },\n' },
    { file: 'supabase/functions/mydata-sync/index.ts', from: '        creds: (picked) => storedCreds(picked),\n', to: '        creds: () => { const me = String(body.clientId); return storedCreds(me) },\n' },
    // Ε2β (7/12/2026): το κλειδί μόνο στο Vault, μόνο από τον ρόλο υπηρεσίας.
    { add: 'supabase/migrations/29991231235957_mut_mydata_grant.sql', content: "grant execute on function public.mydata_key_get(uuid) to authenticated;\n" },
    { add: 'supabase/migrations/29991231235956_mut_mydata_plain.sql', content: "create table if not exists private.mydata_plain (\n  user_id uuid primary key,\n  subscription_key text not null\n);\n" },
    { add: 'lib/mydata/__mut_get__.ts', content: "export const read = (db: any, u: string) => db.rpc('mydata_key_get', { p_user: u })\n" },
    { add: 'supabase/migrations/29991231235955_mut_mydata_put.sql', content: "create or replace function public.mydata_key_put(p_user uuid, p_aade_user text, p_key text)\nreturns json language plpgsql as $$\nbegin\n  insert into private.mydata_keys (user_id, aade_user_id, secret_id) values (p_user, p_key, gen_random_uuid());\n  return null;\nend $$;\nrevoke all on function public.mydata_key_put(uuid, text, text) from public, anon, authenticated;\ngrant execute on function public.mydata_key_put(uuid, text, text) to service_role;\n" },
  ] },
  // Πάροχοι 24/11/2026: λάθος ψηφίο ελέγχου, ΑΦΜ δύο φορές (ως παλιό άλλου
  // παρόχου), και το ΑΦΜ καυσίμων που δεν μπαίνει ποτέ.
  'provider-afm': { every: [
    { file: 'lib/mydata/providers.ts', from: "afm: '090000045', name: 'ΔΕΗ'", to: "afm: '090000046', name: 'ΔΕΗ'" },
    { file: 'lib/mydata/providers.ts', from: "afm: '998808439', name: 'VOLTERRA Α.Ε.'", to: "afm: '998283692', name: 'VOLTERRA Α.Ε.'" },
    { file: 'lib/mydata/providers.ts', from: "afm: '800750372', name: 'Volton'", to: "afm: '094014201', name: 'Volton'" },
  ] },
  'server-row-cap': { add: 'lib/__mut__.ts', content: "export const q = (db: any) => db.from('email_outbox').select('id').limit(2000)\n" },
  // Προστασία ιδιοκτήτη (12/11/2026): κάθε κανόνας του φύλακα, χωριστά.
  'enforcement-rules': { every: [
    // απόσπασμα «διορθωμένο» με το χέρι: δεν βρίσκεται πια στο στιγμιότυπο
    { file: 'lib/legal/enforcement/sources.ts', from: '"Η ανακοπή είναι απαράδεκτη, αν δεν κατατεθεί το αργότερο τριάντα (30) εργάσιμες', to: '"Η ανακοπή είναι απαράδεκτη, αν δεν κατατεθεί το αργότερο είκοσι (20) εργάσιμες' },
    // κανόνας που φαίνεται με μία μόνο πηγή
    { file: 'lib/legal/enforcement/rules.ts', from: "...r, status: 'verified', verifier: 'properwise-team', sources: src(r.id), lawyerReviewed: null,", to: "...r, status: 'verified', verifier: 'properwise-team', sources: src(r.id).filter(s => s.kind === 'official'), lawyerReviewed: null," },
    // υπογραφή δικηγόρου χωρίς όνομα και ημερομηνία
    { file: 'lib/legal/enforcement/rules.ts', from: "...r, status: 'verified', verifier: 'properwise-team', sources: src(r.id), lawyerReviewed: null,", to: "...r, status: 'verified', verifier: 'properwise-team', sources: src(r.id), lawyerReviewed: { reviewer: '', reviewedAt: '', version: r.version }," },
    // υπογραφή δικηγόρου γραμμένη σε οθόνη
    { add: 'app/dashboard/components/prostasia/__mut_review__.ts', content: "import { rule } from '@/lib/legal/enforcement/rules'\nexport const forged = { ...rule('as-938-4-new'), lawyerReviewed: { reviewer: 'x', reviewedAt: '2026-11-12', version: 1 } }\n" },
    // η σήμανση γραμμένη με το χέρι στην οθόνη
    { add: 'app/dashboard/components/prostasia/__mut_badge__.tsx', content: tsx('    <span>Επαληθευμένο από επίσημες πηγές · δεν αποτελεί νομική συμβουλή</span>') },
    // αριθμός του κανόνα που δεν λέει το απόσπασμα (έλεγχος 12/11/2026)
    { file: 'lib/legal/enforcement/rules.ts', from: "params: { percent: 70 }", to: "params: { percent: 60 }" },
    { file: 'lib/legal/enforcement/numbers.ts', from: "count: 120, was: 72", to: "count: 100, was: 72" },
    // η σήμανση με άλλη διατύπωση από αυτή που ενέκρινε ο ιδιοκτήτης
    { file: 'lib/legal/enforcement/badges.ts', from: "export const VERIFIED_BADGE = 'Επαληθευμένο από επίσημες πηγές · δεν αποτελεί νομική συμβουλή';", to: "export const VERIFIED_BADGE = 'Ελέγχθηκε νομικά';" },
  ] },
  'legal-day-literals': { every: [
    { add: 'app/dashboard/components/prostasia/__mut_days__.tsx', content: tsx('    <p>Η αίτηση κατατίθεται το αργότερο 15 εργάσιμες ημέρες πριν.</p>') },
    { add: 'app/dashboard/components/prostasia/__mut_words__.tsx', content: tsx('    <p>Ο πλειστηριασμός ορίζεται σε επτά μήνες από την κατάσχεση.</p>') },
    { add: 'app/dashboard/components/prostasia/__mut_date__.tsx', content: tsx('    <p>Αιτήσεις έως 30/06/2027.</p>') },
    { add: 'app/dashboard/components/prostasia/__mut_pct__.tsx', content: tsx('    <p>Τίμημα όχι κάτω από το 70% της τιμής.</p>') },
    { add: 'app/dashboard/components/prostasia/__mut_gen__.tsx', content: tsx('    <p>Μέσα σε διάστημα τριών μηνών από την υποβολή.</p>') },
  ] },
  // Ο οδηγός «Νέο ακίνητο» ξανά με τη φόρμα απλωμένη αυτούσια: ακριβώς το
  // '' στο property_settings.insurance_expiry (Postgres 22007, 06/11/2026).
  // Ο τοπικός κανόνας του RentReceived έφυγε (#832): η στοίβαξη είναι πια ο κοινός
  // κανόνας της `.act-row`. Η μετάλλαξη φέρνει ξανά το νεκρό πλέγμα σε νέο αρχείο.
  'act-row-grid': { add: 'components/__mut_actrow__.tsx', content: tsx('    <style>{`.act-row:has(.rr-cta) { grid-template-columns: 1fr; }`}</style>') },
  'form-spread-write': { file: 'app/dashboard/components/AddPropertyWizard.tsx', from: '.upsert({ ...settingsOut, property_id', to: '.upsert({ ...settings, property_id' },
  // Το README ξαναγράφει πλήθος με το χέρι: ακριβώς τα «130+ guard scripts» και
  // «250+ suites» που είχαν μείνει πίσω από τα 165 και τα 405 (04/11/2026).
  'readme-counts': { file: 'README.md', from: 'Ένας κανόνας που μετράει γίνεται κώδικας.', to: 'Ένας κανόνας που μετράει γίνεται κώδικας: 130+ φύλακες και 250+ σουίτες.' },
  // Οθόνη που ξαναπαίρνει τη μέση ετήσια μεταβολή για αναπροσαρμογή (03/11/2026).
  'rent-adjust-basis': { file: 'app/dashboard/components/TabTenantMoney.tsx', from: "{label:'Νομική βάση',value:'Όρος μισθωτηρίου'}", to: "{label:'Νομική βάση',value:'Αρ. 288 ΑΚ'}" },
  'law-abbrev': { add: 'components/__mut_law__.tsx', content: tsx('    <p>Άρθρο 59 ν.5255/2025</p>') },
  'cpi-one-source': { add: 'components/__mut_cpi__.tsx', content: "import { cpiFor } from '@/lib/market/cpi'\nexport default function MutationProbe({ rent }: { rent: number }) {\n  return <span>{rent * (1 + (cpiFor(2025) ?? 0) / 100)}</span>\n}\n" },
  // Η διαφορά ξανά με δύο τελείες, από το origin/main στο HEAD: ακριβώς το
  // patch που θα έσβηνε τις ~1.200 γραμμές των #451/#452 (29/10/2026).
  'rebranch': { file: 'scripts/rebranch.sh', from: 'git diff --binary "$TARGET" "$TREE" > "$PATCH"', to: 'git diff --binary "$TARGET" HEAD > "$PATCH"' },
  // Νέο module που διαβάζει το κλειδί της βάσης απευθείας: ακριβώς ο δρόμος
  // από τον οποίο ένα κρυφό «\n» έριξε όλο το Realtime (06.10.2026).
  'supabase-env': { add: 'lib/__mut_env__.ts', content: "export const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY\n" },
  // Νέα οθόνη που αθροίζει μόνη της τις δαπάνες του έτους, αντί να τις πάρει
  // από το lib/facts: ακριβώς ο τρόπος που το ίδιο ακίνητο είχε τέσσερα ποσά
  // σε τέσσερις οθόνες (05.10.2026).
  // Ο πίνακας τιμών internet χάνει ξανά τη γραμμή «Τελευταία ενημέρωση · Πηγή».
  'price-asof': { file: 'app/dashboard/components/BillsProviders.tsx', from: '<AppAsOfNote fact={telecomAsOf(s.internetProvider, provData?.label)} />', to: '' },
  // Ακριβώς ό,τι έκοψε το «Πιο απλό, 1» (29/11/2026): δεύτερο γεμάτο κουμπί στη
  // Λογιστική (το «Νέα δαπάνη» της άδειας χρονιάς ξανά κύριο) και ο υπότιτλος
  // «Έσοδα, φόρος και καθαρό αποτέλεσμα.» ξανά ορατός στην κεφαλίδα της.
  'screen-budget': { every: [
    { file: 'app/dashboard/components/TabAccounting.tsx', from: "{income && <Btn variant=\"secondary\" onClick", to: "{income && <Btn variant=\"primary\" onClick" },
    { file: 'app/dashboard/components/TabAccounting.tsx', from: "...TT.display, margin:0 }}>{E ? E.title : 'Λογιστική'}</h1>", to: "...TT.display, margin:0 }}>{E ? E.title : 'Λογιστική'}</h1><p>Έσοδα, φόρος και καθαρό αποτέλεσμα.</p>" },
    // Τα νομικά κείμενα δεν μετρούν λέξεις, αλλά το ένα κύριο κουμπί ισχύει κι εκεί.
    { add: 'app/cookies/page.tsx', content: "import { Btn } from '@/components/Theme'\nexport default function Page() {\n  return <><Btn variant=\"primary\">Αποδοχή</Btn><Btn variant=\"primary\">Απόρριψη</Btn></>\n}\n" },
  ] },
  'facts-sums': { add: 'app/dashboard/components/__mut_sums__.tsx', content: "export default function MutationProbe({ rows }: { rows: { amount: number }[] }) {\n  const total = rows.reduce((s, r) => s + r.amount, 0)\n  return <span>{total}</span>\n}\n" },

  // Η ΜΕΤΑΛΛΑΞΗ ΓΡΑΦΕΙ ΤΟ ΔΟΛΩΜΑ, ΟΧΙ ΤΗ ΔΙΕΥΘΥΝΣΗ. Ο φύλακας κρατά και το
  // αποτύπωμα μιας λέξης χωρίς νόημα που δεν γράφεται πουθενά αλλού· αν
  // κοκκινίζει για αυτήν, η ανάγνωση, η κανονικοποίηση και η σύγκριση
  // δουλεύουν. Η πραγματική οδός δεν χρειάζεται να υπάρχει σε κανένα αρχείο.
  // Γραμμένο ανάποδα, ώστε ούτε αυτό το αρχείο να μην το περιέχει αυτούσιο.
  // Μια γραμμή της πραγματικής πράξης ΕΝΦΙΑ αντιγραμμένη σε δοκιμή: ΑΦΜ με
  // σωστό ψηφίο ελέγχου. Συναρμολογείται εδώ, ώστε ούτε αυτό το αρχείο να μην
  // το περιέχει αυτούσιο.
  'fixture-identities': { add: 'lib/myaade/__mut__.test.ts', content: `export const line = 'Α.Φ.Μ.:\\t${String(12345678) + '3'}'\n` },

  'private-street': { add: 'lib/__mut__.test.ts', content: `const ctx = { address: '${[...'θφωξψχΖ'].reverse().join('')} 12' }\nexport default ctx\n` },

  // Οι Οροι έλεγαν ότι η εφαρμογή κινητού «υπάρχει» στα stores σε ενεστώτα,
  // ενώ δεν έχει κυκλοφορήσει. Η μετάλλαξη προσθέτει ακριβώς τέτοιον ισχυρισμό,
  // χωρίς καμία λέξη που να τον δηλώνει μελλοντικό.
  'native-app-claims': { add: 'app/__mut_native__.tsx', content: tsx('    <p>Κατέβασε την εφαρμογή μας από το App Store και το Google Play.</p>') },

  // Η κλάση αιώρησης ακυρωμένη από ενσωματωμένο στυλ: το ΑΚΡΙΒΩΣ σφάλμα που
  // μετρήθηκε στον περιηγητή — φοράει `po-hov-accent` και ξαναγράφει `color`.
  'hover-class-blocked': { add: 'components/__mut__.tsx', content: "export default function MutationProbe() {\n  return (\n    <button className=\"po-hov-accent\" style={{ color: 'var(--text-secondary)', padding: 8 }}>Ενέργειες</button>\n  )\n}\n" },

  // ══ ΤΑ ΔΕΚΑΠΕΝΤΕ ΠΟΥ ΕΛΕΙΠΑΝ (02/09/2026) ═══════════════════════════════
  // Ο πάγκος τα κατήγγειλλε ως «ΧΩΡΙΣ ΜΕΤΑΛΛΑΞΗ»: δεκαπέντε φύλακες που δεν
  // κοκκίνισαν ποτέ, δηλαδή διαβάζονταν ως «ελέγχθηκε» χωρίς να ελέγχουν. Ενα
  // βήμα του CI που δεν έφτανε ποτέ ως εδώ, γιατί έσκαγε νωρίτερα.

  // Ο λογιστής: η πύλη ρωτά τη συνδρομή σε ΚΑΘΕ πόρτα. Η μετάλλαξη ξαναγράφει
  // τη view χωρίς τον έλεγχο, δηλαδή ακριβώς το σφάλμα των 6 ημερών.
  'accountant-plan-gate': { add: 'supabase/migrations/29990101000000_mut.sql', content: "create or replace function public.accountant_clients_overview(p_token text)\nreturns table (afm text) language sql stable as $$\n  select afm from public.accountant_clients where token = p_token;\n$$;\n" },

  // Η μπάρα: ποσοστιαίο πλάτος ΚΑΙ ύψος μπάρας στην ίδια δήλωση.
  'bar-copies': { add: 'components/__mut__.tsx', content: tsx("    <div style={{ width: `${42}%`, height: 8, background: 'var(--accent)' }} />") },

  // Η κάρτα εγγραφής: div που είναι ΚΑΙ κουμπί ΚΑΙ κουτί κάρτας.
  'card-copies': { add: 'components/__mut__.tsx', content: "export default function MutationProbe({ open }: { open: () => void }) {\n  return (\n    <div role=\"button\" tabIndex={0} onClick={open}\n      style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 14, padding: 16 }}>Εγγραφή</div>\n  )\n}\n" },

  // Το πλακίδιο και η γραμμή στοιχείων, έξω από το βιβλίο.
  'tile-copies': { every: [
    { add: 'components/__mut__.tsx', content: tsx('    <div className="kpi-card"><div className="kpi-label">ΕΣΟΔΑ</div></div>') },
    { add: 'components/__mut__.tsx', content: tsx('    <div className="kpi-plain"><div className="kpi-label">ΕΣΟΔΑ</div></div>') },
  ] },

  // Ακριβώς η μορφή που βρέθηκε εννέα φορές: ολόκληρο έγγραφο HTML γραμμένο
  // μέσα σε συνάρτηση άκρης, με το κοινό κέλυφος να κάθεται αχρησιμοποίητο.
  'email-shell': { add: 'supabase/functions/_shared/__mut__.ts', content: "export const page = () => `<!DOCTYPE html><html><body style=\"background:#f1f3f4\">x</body></html>`\n" },

  // Τα κεφαλαία των email κρατούσαν τόνο: `text-transform: uppercase` πάνω σε
  // ελληνικό κείμενο, χωρίς να περάσει από τον μετατροπέα.
  'email-uppercase': { add: 'supabase/functions/_shared/__mut__.ts', content: "export const eyebrowHtml = (t: string) => `<p style=\"text-transform:uppercase\">Ληξιπρόθεσμο ενοίκιο ${t}</p>`\n" },

  // Edge function που καρφώνει ΛΑΘΟΣ έκδοση supabase-js (αποκλίνει από το lock)
  // — ακριβώς το σφάλμα που κοκκίνιζε αργότερα και ακατανόητα στον Deno.
  'edge-supabase-version': { add: 'supabase/functions/__mut__/index.ts', content: "import { createClient } from 'npm:@supabase/supabase-js@2.0.0'\nexport default () => createClient('', '')\n" },

  // Email που δηλώνει την εφαρμογή κινητού ως υπαρκτή, χωρίς μελλοντική λέξη —
  // ακριβώς το ψέμα του παλιού email κυκλοφορίας («είναι εδώ / Κατέβασε την εφαρμογή»).
  'email-app-claims': { add: 'supabase/functions/_shared/__mut__.ts', content: "export const promo = () => `<p>Η εφαρμογή για κινητά είναι εδώ. Κατέβασε την εφαρμογή τώρα.</p>`\n" },

  // Το `style` που σβήνει τις μεταβλητές του πλέγματος.
  'grid-style': { add: 'components/__mut__.tsx', content: "import { fixedCols } from '@/components/Theme'\nexport default function MutationProbe() {\n  return <div {...fixedCols(3)} style={{ gap: 12 }}>x</div>\n}\n" },

  // Το iOS μεγαλώνει τα γράμματα πίσω από την πλάτη κάθε μέτρησης.
  'ios-text-inflation': { file: 'app/globals.css', from: '-webkit-text-size-adjust: 100%', to: '-webkit-text-size-adjust: auto' },

  // Η έξοδος που δεν καθαρίζει τη συσκευή.
  'leave-device': { add: 'components/__mut__.tsx', content: "import { createClient } from '@/lib/supabase/client'\nexport default function MutationProbe() {\n  return <button onClick={() => createClient().auth.signOut()}>Αποσύνδεση</button>\n}\n" },

  // Η καρτέλα ακινήτου χωρίς `key`: οι απαντήσεις του παλιού γράφουν πάνω στο νέο.
  'property-key': { file: 'app/dashboard/page.tsx', from: '<TabFinances key={selected.id} propertyId={selected.id}', to: '<TabFinances propertyId={selected.id}' },

  // Δεύτερη απάντηση στο «είναι μονοκατοικία;», μακριά από τη μία πηγή.
  'property-vocabulary': { add: 'lib/core/__mut__.ts', content: "export const isHouse = (t: string) => ['house', 'villa'].includes(t)\nexport const LABELS = { apartment: 'Διαμέρισμα', maisonette: 'Μεζονέτα', warehouse: 'Αποθήκη', storage: 'Αποθηκευτικός' }\n" },

  // Οι βοηθοί RLS καλούνται από το `public` αντί για το `private`.
  'rls-helper-schema': { add: 'supabase/migrations/29990101000000_mut.sql', content: "create policy mut_probe on public.properties using (public.owns_parent_property(id));\n" },

  // Καρφωμένη διεύθυνση έργου: αυτό έστειλε τις εργασίες του staging στην παραγωγή.
  'project-ref': { add: 'supabase/migrations/29990101000000_mut.sql', content: "do $$ begin\n  perform net.http_post(url := 'https://aromvduuxtcrzmwwvnej.supabase.co/functions/v1/mut-probe');\nend $$;\n" },

  // Ο συντελεστής μεταβίβασης γραμμένος γυμνός, μακριά από τη μία πηγή.
  'tax-rates': { add: 'lib/core/__mut__.ts', content: "export const fma = (v: number) => v * 0.0309 // ΦΜΑ μεταβίβασης\n" },

  // «Δεν απάντησε ο διακομιστής» που λέγεται «δεν υπάρχει».
  // ΣΒΗΣΙΜΟ, ΚΑΙ ΤΟ ΓΡΑΦΩ ΓΙΑΤΙ ΔΕΝ ΕΙΝΑΙ Η ΠΡΩΤΗ ΕΠΙΛΟΓΗ. Δοκιμάστηκε αλλαγή σε
  // υπαρκτή σελίδα: το `'offline'` γράφεται τρεις φορές (τύπος, γραφή, κλάδος
  // απόδοσης) και η αντικατάσταση του πάγκου πιάνει μόνο την πρώτη — ο φύλακας
  // έβρισκε ακόμη τις άλλες δύο και έμενε πράσινος. Το σβήσιμο χτυπά τον πρώτο
  // του κανόνα, που είναι εξίσου πραγματικός: μια σελίδα ετυμηγορίας που έφυγε.
  'verdict-vs-network': { remove: 'app/checkin/[token]/page.tsx' },


  // ── Ελληνικό κείμενο οθόνης ────────────────────────────────────────────
  'ampersand': { every: [
    { add: 'components/__mut__.tsx', content: tsx('    <div>Έσοδα & δαπάνες του ακινήτου σου</div>') },
    // Κείμενο JSX που σπάει σε δύο γραμμές ακριβώς πριν από το «&».
    { add: 'components/__mut__.tsx', content: tsx('    <p>\n      Καταγράφει την κατάσταση κατά την είσοδο\n      & έξοδο του ενοικιαστή.\n    </p>') },
    // Το `image/*` δεν ανοίγει σχόλιο: ό,τι ακολουθεί ελέγχεται κανονικά.
    { add: 'components/__mut__.tsx', content: tsx('    <div><input type="file" accept="image/*" />\n      <p>Είσοδος & έξοδος</p></div>') },
  ] },
  'no-arrows': { add: 'components/__mut__.tsx', content: tsx('    <div>Πήγαινε στις Δαπάνες → Κατηγορίες</div>') },
  'em-dash': { add: 'components/__mut__.tsx', content: tsx('    <p>\n      Τα δεδομένα σου είναι ασφαλή — μόλις επανέλθει η σύνδεση\n      εμφανίζονται όλα κανονικά στη θέση τους.\n    </p>') },
  'uppercase-tonos': { add: 'components/__mut__.tsx', content: tsx('    <div>ΈΣΟΔΑ ΑΚΙΝΗΤΟΥ</div>') },
  // Δύο αποδείξεις: το κείμενο ανάμεσα σε ετικέτες, ΚΑΙ ο τίτλος σε μονά
  // εισαγωγικά μέσα σε άγκιστρα (`title={x?'…':'…'}`), που ήταν το τυφλό σημείο.
  'greek-case': { every: [
    { add: 'components/__mut__.tsx', content: tsx('    <h2>Καθαρή Απόδοση Ακινήτου</h2>') },
    { add: 'components/__mut__.tsx', content: tsx("    <div title={true ? 'Επεξεργασία Αντικειμένου' : 'Νέο Αντικείμενο'} />") },
  ] },
  'decimal-comma': { add: 'components/__mut__.tsx', content: tsx('    <div>Πληρωτέο 1234.50 €</div>') },
  // Δύο κανόνες, δύο αποδείξεις: το ευρώ κολλητά και το ευρώ με απλό κενό που
  // πέφτει μόνο του στην επόμενη γραμμή σε στενή στήλη.
  // Ο ΦΥΛΑΚΑΣ ΓΥΡΙΣΕ ΑΝΑΠΟΔΑ, ΚΑΙ ΜΑΖΙ ΤΟΥ ΟΙ ΜΕΤΑΛΛΑΞΕΙΣ. Η πρώτη από τις δύο
  // παλιές έγραφε «1.234,50€» κολλητά και περίμενε κόκκινο· αυτό είναι πλέον η
  // ΣΩΣΤΗ γραφή, οπότε ο φύλακας έμενε πράσινος και ο πάγκος τον κατήγγειλε —
  // σωστά. Οι τρεις παρακάτω είναι οι τρεις τρόποι να μπει το κενό: ωμό,
  // αδιάσπαστο και ως οντότητα HTML. Ο τελευταίος ήταν πραγματικός.
  // Η ΓΛΩΣΣΑ ΤΟΥ ΠΟΣΟΥ (22/12/2026): ελληνική μορφή σε αγγλική σελίδα, ελληνικός
  // μορφοποιητής εισαγμένος σε αγγλική σελίδα, αγγλική μορφή σε ελληνική.
  'euro-locale': { every: [
    { add: 'app/en/__mut__.tsx', content: tsx('    <div>Up to 16.000€ over five years</div>') },
    { add: 'app/en/__mut__.tsx', content: "import { feWhole } from '@/lib/core/format';\nexport const x = feWhole(16000);\n" },
    { add: 'components/__mut__.tsx', content: tsx('    <div>Έως €16,000 σε πέντε έτη</div>') },
  ] },
  'euro-space': { every: [
    { add: 'components/__mut__.tsx', content: tsx('    <div>Σύνολο 1.234,50 € τον μήνα</div>') },
    { add: 'components/__mut__.tsx', content: tsx('    <div>Σύνολο 1.234,50\u00A0€ τον μήνα</div>') },
    { add: 'components/__mut__.tsx', content: tsx('    <div>Σύνολο 1.234,50&nbsp;€ τον μήνα</div>') },
  ] },

  // ── Κώδικας που μοιάζει σωστός και δεν είναι ──────────────────────────
  'ascii-boundary': { add: 'lib/core/__mut__.ts', content: "export const RE = /\\bακόμα\\b/\n" },
  'dead-interpolation': { add: 'lib/core/__mut__.ts', content: "export const c = 'χρώμα ${INK_MUTED} εδώ'\n" },
  'style-backtick': { add: 'components/__mut__.tsx', content: tsx("    <style>{`\n      /* το `top` της γραμμής */\n      .x { top: 0 }\n    `}</style>") },
  'style-tags': { add: 'components/__mut__.tsx', content: tsx("    <style>{`\n      /* το <style> της αρχικής */\n      .x { top: 0 }\n    `}</style>") },
  'greek-numbers': { add: 'components/__mut__.tsx', content: tsx('    <div>Απόδοση {(4.25).toFixed(1)}%</div>') },
  // ΚΑΣΤΑΝΙΑ, ΟΧΙ ΚΑΝΟΝΑΣ: ο φύλακας κόβει μόνο ΠΑΝΩ από το μετρημένο όριο, οπότε
  // ένα καινούργιο ποσοστό δεν τον κοκκινίζει από μόνο του — και η προηγούμενη
  // μετάλλαξη (ένα αρχείο με ένα ωμό ποσοστό) τον άφηνε πράσινο. Το σφάλμα που
  // ΠΡΕΠΕΙ να πιάσει είναι «ανέβηκε ο αριθμός»: το όριο πέφτει στο μηδέν και ο
  // φύλακας οφείλει να καταγγείλει τα 78 που ήδη μετρά.
  // Η ΜΕΤΑΛΛΑΞΗ ΔΕΝ ΔΕΝΕΤΑΙ ΜΕ ΤΗΝ ΤΙΜΗ ΤΗΣ ΒΑΣΗΣ. Ηταν αντικατάσταση του
  // «"max": 78» και έσπασε την ώρα που η καστάνια σφίχτηκε στα 74: ο πάγκος
  // κατήγγειλε «η μετάλλαξη δεν εφαρμόστηκε», δηλαδή ο φύλακας έμεινε χωρίς
  // απόδειξη ακριβώς επειδή κάποιος τον βελτίωσε. Ενα νέο ποσοστό χωρίς
  // μορφοποιητή κοκκινίζει όποιο κι αν είναι το όριο.
  // Ο ΦΜΑ γραμμένος με το χέρι σε νέα οθόνη· ο φόρος μερίσματος με το θέμα σε
  // άλλη κλίση από το λήμμα (ο τόνος μετακινείται: μέρισμα → μερίσματος)· και
  // συντελεστής που άλλαξε στη σταθερά χωρίς να ενημερωθεί το `expect`.
  'tax-literals': { every: [
    { add: 'app/__mut_tax__.tsx', content: tsx('    <p>Φόρος μεταβίβασης 3,09% επί της αξίας</p>') },
    { add: 'app/__mut_tax2__.tsx', content: tsx('    <p>Στη διανομή κερδών ο φόρος μερίσματος 5% παρακρατείται</p>') },
    // Το «νομικ» είναι δεμένο στην αρχή λέξης· το νομικό πρόσωπο πιάνεται ακόμη.
    { add: 'app/__mut_tax3__.tsx', content: tsx('    <p>Ως νομικό πρόσωπο πληρώνεις φόρο 22% στα κέρδη</p>') },
    // Η «εταιρ» θέλει πια και λέξη φόρου στη γραμμή· η εταιρεία που φορολογείται πιάνεται ακόμη.
    { add: 'app/__mut_tax4__.tsx', content: tsx('    <p>Η εταιρεία φορολογείται με 22%</p>') },
    { file: 'lib/accounting/transfer.ts', from: 'export const TRANSFER_TAX_RATE = 0.0309', to: 'export const TRANSFER_TAX_RATE = 0.031' },
  ] },
  'percent-formatter': { add: 'components/__mut__.tsx', content: tsx('    <div>{`Πληρότητα ${occ.pct}%`}</div>') },
  'number-font': { add: 'components/__mut__.tsx', content: tsx("    <p style={{ fontFamily: T.font.mono }}>Μια ολόκληρη πρόταση γραμμένη σε γραμματοσειρά στηλών</p>") },
  // Το ποσό οφειλής της πύλης σε Roboto Mono, ΧΩΡΙΣ καμία λέξη δίπλα του (ο
  // `number-font` ρωτά «είναι πρόταση;» και εδώ δεν είναι): το «1.2θθ,θθ€»
  // που είδε ο ενοικιαστής πριν από τις 02.11.2026.
  'mono-zero': { add: 'components/__mut__.tsx', content: "import { T } from './Theme'\nimport { fe } from '@/lib/core/format'\nexport default function MutationProbe({ total }: { total: number }) {\n  return (\n    <div style={{ fontSize: 28, fontFamily: T.font.mono }}>{fe(total)}</div>\n  )\n}\n" },

  // ── Φόρμες και οθόνες ──────────────────────────────────────────────────
  'field-name': { add: 'components/__mut__.tsx', content: tsx('    <input type="text" placeholder="Ποσό" />') },
  // Η ΜΕΤΑΛΛΑΞΗ ΧΤΥΠΑΕΙ ΤΟΝ ΔΥΣΚΟΛΟ ΚΛΑΔΟ, ΟΧΙ ΤΟΝ ΕΥΚΟΛΟ. Το ντόπιο
  // `<select>` και το κυριολεκτικό `type="date"` είναι δύο regex· ο μεταβλητός
  // `type={type}` απαιτεί ανάγνωση ΟΛΟΚΛΗΡΗΣ της ετικέτας (το DocumentScan.tsx
  // το γράφει τρεις γραμμές κάτω από το `<input`), αποτίμηση των σκελών μιας
  // τριαδικής και ανάγνωση του δηλωμένου τύπου της ιδιότητας. Εκεί ξέφυγαν
  // δεκατέσσερα ντόπια ημερολόγια με τον φύλακα πράσινο, άρα εκεί δοκιμάζεται.
  'native-fields': {
    add: 'components/__mut__.tsx',
    content: 'export function MutationProbe({ value, type = \'text\' }: { value: string; type?: string }) {\n'
      + '  return (\n    <input\n      type={type}\n      value={value}\n      readOnly\n    />\n  )\n}\n',
  },
  'number-fields': { add: 'components/__mut__.tsx', content: tsx('    <input type="number" placeholder="1500" />') },
  'empty-states': { add: 'components/__mut__.tsx', content: tsx('    <EmptyState title="Καμιά καταχώρηση / εγγραφή" />') },
  'month-end': { add: 'lib/core/__mut__.ts', content: 'export const d = (y: number) => `${y}-02-31`\n' },
  // Η κεφαλίδα των νομικών σελίδων ξανατυπώνει ISO μέσα σε πρόταση, και ένα
  // κείμενο ξαναφτιάχνει με το χέρι την έναρξη της τράπεζας με τελείες (06/10/2026).
  'date-style': { every: [
    { add: 'components/__mut__.tsx', content: tsx('    <p>Έκδοση 2026-10-04 · Τελευταία ενημέρωση</p>') },
    { add: 'lib/core/__mut__.ts', content: "const FIRST_YEAR_BANK_RECEIPT = 2027\nexport const s = `Από 1.7.${FIRST_YEAR_BANK_RECEIPT} με τράπεζα`\n" },
  ] },
  // Και σε δύο γραμμές, με την ετικέτα του δείκτη, όπως στο παράθυρο της
  // αναπροσαρμογής («για τον Ιούλιος 2026», 03/11/2026).
  'month-case': { every: [
    { add: 'lib/core/__mut__.ts', content: "import { monthNom } from '@/lib/core/months'\nexport const d = (i: number) => `Μεταφορά από ${monthNom(i)}`\n" },
    { add: 'components/__mut_month__.tsx', content: tsx("    <p>Όπως τη δημοσίευσε η ΕΛΣΤΑΤ για τον{' '}\n      {indexMonthLabel('2026-07')}.</p>") },
    { add: 'components/__mut_month2__.tsx', content: "export const P = ({ startLabel }: { startLabel: string }) => <p>{`Για τον μήνα ${startLabel} η ΕΛΣΤΑΤ ανακοίνωσε`}</p>\n" },
  ] },
  'raw-errors': { add: 'components/__mut__.tsx', content: 'export function P({ setError, err }: { setError: (s: string) => void; err: Error }) {\n  return <button onClick={() => setError(err.message)}>Δοκιμή</button>\n}\n' },
  'rendered-zero': { add: 'components/__mut__.tsx', content: 'export function P({ n }: { n: number }) {\n  return <div>{n && <span>{n}</span>}</div>\n}\n' },
  'terminology': { every: [
    { add: 'components/__mut__.tsx', content: tsx('    <div>Η καταχώριση ολοκληρώθηκε</div>') },
    // Η γενική με τον τόνο στο γιώτα, όπως ήταν στα Κοινόχρηστα.
    { add: 'components/__mut__.tsx', content: tsx('    <div>Ταμείο Κτηρίου</div>') },
  ] },
  // Το άρθρο στο όνομα επιτρέπεται από 07/10/2026 («Η Νόα απαντά»). Οι
  // ετικέτες δίπλα στο όνομα όχι: «βοηθός Νόα» και «η Νόα είναι δωρεάν».
  'assistant-name': { every: [
    { add: 'components/__mut__.tsx', content: tsx('    <div>Ο βοηθός σου προτείνει τρεις κινήσεις</div>') },
    { add: 'components/__mut__.tsx', content: tsx('    <div>Ο ψηφιακός βοηθός Νόα ξέρει τα ακίνητά σου</div>') },
    { add: 'components/__mut__.tsx', content: tsx('    <div>Η Νόα είναι δωρεάν για όλους</div>') },
    // Και το lib/ φτιάχνει ορατά μηνύματα (assistantLockedMessage, aiLimits.ts).
    { add: 'lib/__mut__.ts', content: "export const LOCKED = 'Ο βοηθός σου είναι κλειδωμένος'\n" },
  ] },

  // ── Βάση δεδομένων και ασφάλεια ───────────────────────────────────────
  // Οι μεταναστεύσεις είναι ΠΡΟΣΘΕΤΙΚΕΣ: μια νέα με το σφάλμα μέσα είναι η
  // πιστότερη προσομοίωση του «κάποιος γράφει την επόμενη μετανάστευση».
  // ΤΡΕΙΣ ΚΑΝΟΝΕΣ, ΤΡΕΙΣ ΑΠΟΔΕΙΞΕΙΣ. Ο πίνακας χωρίς RLS· ο ίδιος με ένα
  // ομώνυμο `private.` που έχει RLS (κλειδί μόνο με το όνομα θα τον έβγαζε
  // καλυμμένο)· και `drop` του ομώνυμου σε άλλο schema (θα τον έσβηνε από τον
  // κατάλογο). Και τα τρία πρέπει να κοκκινίζουν.
  'rls-coverage': { every: [
    { add: 'supabase/migrations/29990101000000_mut.sql', content: 'create table if not exists public.mut_probe (\n  id bigint generated always as identity primary key,\n  user_id uuid not null references auth.users(id) on delete cascade\n);\n' },
    { add: 'supabase/migrations/29990101000000_mut.sql', content: 'create table if not exists public.mut_probe (id bigint primary key);\ncreate table if not exists private.mut_probe (id bigint primary key);\nalter table private.mut_probe enable row level security;\n' },
    { add: 'supabase/migrations/29990101000000_mut.sql', content: 'create table if not exists mut_probe (id bigint primary key);\ndrop table if exists private.mut_probe;\n' },
  ] },
  'rls-initplan': { add: 'supabase/migrations/29990101000000_mut.sql', content: "create policy mut_probe_own on public.properties using (auth.uid() = user_id);\n" },
  'rls-parent-scope': { add: 'supabase/migrations/29990101000000_mut.sql', content: 'create table if not exists public.mut_probe (\n  id bigint generated always as identity primary key,\n  property_id uuid not null references public.properties(id) on delete cascade\n);\nalter table public.mut_probe enable row level security;\ncreate policy mut_probe_own on public.mut_probe using (true);\n' },
  'migration-versions': { add: 'supabase/migrations/20261020120000_mut.sql', content: 'select 1;\n' },
  'idempotent-migrations': { add: 'supabase/migrations/29990101000000_mut.sql', content: 'alter table public.properties add constraint mut_probe_chk check (id is not null);\n' },
  'storage-delete': { add: 'supabase/migrations/29990101000000_mut.sql', content: "create or replace function public.mut_probe() returns void language plpgsql as $$\nbegin\n  delete from storage.objects where owner is null;\nend $$;\n" },
  // Ο ΕΥΚΟΛΟΣ ΚΛΑΔΟΣ ΘΑ ΗΤΑΝ ΝΕΟΣ ΦΑΚΕΛΟΣ ΧΩΡΙΣ ΔΗΛΩΣΗ. Ο δύσκολος και ο
  // πραγματικός, είναι χρονόμετρο που καλεί συνάρτηση κλειδωμένη με JWT: εκεί
  // όλα φαίνονται σωστά και τίποτα δεν τρέχει ποτέ.
  'cron-reachable': { add: 'supabase/migrations/29990101000000_mut.sql', content: "do $$ begin\n  perform cron.schedule('mut-probe', '0 4 * * *', $cron$\n    select net.http_post(url := 'https://x/functions/v1/smart-suggestions');\n  $cron$);\nend $$;\n" },
  // Η ΜΕΤΑΛΛΑΞΗ ΧΤΥΠΑΕΙ ΤΟ ΚΕΛΥΦΟΣ, ΟΧΙ ΤΟ ΠΑΡΑΓΟΜΕΝΟ. Μια αλλαγή στο
  // παραγόμενο αρχείο είναι το προφανές· η αλλαγή που ΞΕΦΕΥΓΕΙ στην πράξη
  // είναι μια αλλαγή χρώματος στο κοινό κέλυφος, που αφήνει τα τρία πρότυπα
  // να λένε το παλιό χωρίς να το δει κανείς.
  'auth-templates': {
    file: 'supabase/functions/_shared/emailTemplates.ts',
    from: "const ACCENT = L.accent;",
    to: "const ACCENT = '#0b57d0';",
  },
  // Νέο κείμενο επιστολής που δεν το ζητά κανείς: ακριβώς ο τρόπος με τον
  // οποίο μαζεύτηκαν τα δεκαοκτώ ορφανά, ένα κάθε φορά.
  'email-senders': {
    file: 'supabase/functions/_shared/emailCopy/onboarding.ts',
    from: '  welcome_free: (',
    to: "  orfani_epistoli: (c) => ({ subject: 'Δοκιμή', html: '' }),\n  welcome_free: (",
  },
  // Το παλιό όνομα επιστρέφει όπως έφυγε: με μία επικόλληση σε ένα σημείο.
  'brand-name': { add: 'components/__mut__.tsx', content: tsx('    <div>Καλώς όρισες στο propertyos</div>') },
  // Ο φύλακας έχει ΤΡΕΙΣ κανόνες, οπότε θέλει τρεις αποδείξεις: το χειρόγραφο
  // πλακίδιο μέσα στην εφαρμογή, το ίδιο μέσα σε επιστολή και η διαδρομή SVG
  // αντιγραμμένη σε σενάριο κατασκευής. Με απλό πίνακα, οι δύο τελευταίοι
  // κανόνες δεν δοκιμάζονταν ποτέ.
  // Ακριβώς η μορφή που εξαφάνισε τη μπάρα διεύθυνσης και τη γραμμή του οφέλους.
  // Το ακριβές μέγεθος που έβγαλε τον φύλακα: ετικέτα δείκτη που σμίκρυνε
  // ώσπου να χωρέσει, αντί να αλλάξει η διάταξη.
  // Ακριβώς η μορφή που βρέθηκε 31 φορές: ο τόνος βγαλμένος και από το αρχικό
  // κεφαλαίο, επειδή ο διπλανός κανόνας τον βγάζει από τα ΟΛΟΚΛΗΡΑ κεφαλαία.
  'tonos-initial': { add: 'components/__mut__.tsx', content: tsx('    <div>Ενα συνημμένο</div>') },
  // Δύο μεταλλάξεις, γιατί ο φύλακας έχει δύο διαδρομές: το ενιαίο λεκτικό και
  // την ένωση με «+», όπου το κόμμα κλείνει το ένα κομμάτι και το «και» ανοίγει
  // το επόμενο. Η δεύτερη είναι εκείνη που ξέφευγε πριν.
  // Το ελάττωμα που φυλάει: πακέτο χρέωσης στη θέση του τύπου προφίλ. Δεν
  // προστίθεται αρχείο — αλλοιώνεται το ΥΠΑΡΧΟΝ PLAN_LABEL, γιατί αυτό είναι
  // το σημείο που μπορεί πραγματικά να χαλάσει.
  // Δύο διαδρομές: η καρφωτή διαδρομή σε σενάριο και η έκδοση του CI που
  // ξεκολλά από το playwright-core. Η τρίτη μετάλλαξη αφήνει πίσω ΜΟΝΟ το
  // τελευταίο job (webkit): ο φύλακας κοίταζε μόνο το πρώτο pin και την άφηνε
  // να περάσει πράσινη (19/10/2026). Η τέταρτη και η πέμπτη σβήνουν την έκδοση
  // ή τη γράφουν «latest»: η κανονική έκφραση ζητούσε ψηφίο μετά το «@» και
  // δεν τις μετρούσε καν ως εγκατάσταση (19/10/2026).
  'chromium-path': { every: [
    { add: 'scripts/__mut__.mjs', content: "import { chromium } from 'playwright-core';\nawait chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' });\n" },
    { file: '.github/workflows/ci.yml', from: 'playwright@1.66.0 install', to: 'playwright@1.40.0 install' },
    { file: '.github/workflows/ci.yml', from: 'playwright@1.66.0 install webkit', to: 'playwright@1.63.0 install webkit' },
    { file: '.github/workflows/ci.yml', from: 'playwright@1.66.0 install webkit', to: 'playwright install webkit' },
    { file: '.github/workflows/ci.yml', from: 'playwright@1.66.0 install webkit', to: 'playwright@latest install webkit' },
  ] },
  'email-audience': {
    file: 'supabase/functions/_shared/emailTemplates.ts',
    from: "free: 'Χωρίς συνδρομή', individual: 'Ιδιώτης', professional: 'Επαγγελματίας',",
    to: "free: 'Χωρίς συνδρομή', solo: 'Ιδιοκτήτης', professional: 'Επαγγελματίας',",
  },
  // Λεζάντα με ποσό που δεν βγήκε από τη μηχανή. Το «480» είναι ακριβώς το λάθος
  // που έγινε κάποτε στ' αλήθεια — η έκπτωση που χάνεται, γραμμένη ως φόρος. Ο
  // πραγματικός φόρος ήταν 72 €.
  // Το deploy της Supabase χωρίς --remote: έτσι απέτυχε από 04/11 ως 10/11/2026 (#478).
  'supabase-deploy-target': { file: '.github/workflows/supabase-deploy.yml', from: 'supabase db push --remote --yes --include-all', to: 'supabase db push --include-all' },
  'post-numbers': { add: 'docs/marketing/keimena/__mut__.md', content: 'Από το Ε9: με ενοίκιο 9.600 € χάνεις 480 € τον χρόνο.\n' },
  // Το «Ε9» περνά ως όνομα εντύπου· τα ποσά δίπλα του πρέπει να κόβονται.
  // Η λεζάντα που έλεγε ψέματα, ξαναφερμένη αυτούσια: ήταν στο
  // TabLoanCalculator.tsx κάτω από την τιμή του Euribor, ενώ η ΕΚΤ δημοσιεύει
  // μηνιαίο μέσο όρο και όχι ημερήσια τιμή.
  'rate-caption': { add: 'components/__mut__.tsx', content: tsx('    <p>Euribor: αυτόματη ενημέρωση από την ΕΚΤ κάθε πρωί</p>') },
  // Τα δύο σημάδια ξεκολλούν: αλλάζει το κείμενο της σελίδας σφάλματος και ο
  // ανιχνευτής μένει να ψάχνει το παλιό. Ο έλεγχος υγείας γίνεται τυφλός και
  // συνεχίζει να λέει «όλα καλά» πάνω από σπασμένη παραγωγή.
  'health-marker': { file: 'supabase/functions/_shared/probe.mjs',
    from: "export const ERROR_MARKER = 'Κάτι πήγε στραβά';",
    to: "export const ERROR_MARKER = 'Παρουσιάστηκε σφάλμα';" },
  // Το ορφανό `}` της αρχικής, ξαναφερμένο αυτούσιο: έμεινε από κίνηση που
  // αφαιρέθηκε και έτρωγε ολόκληρο τον ΕΠΟΜΕΝΟ κανόνα. Η δεύτερη μορφή είναι η
  // αντίστροφη — κανόνας που δεν κλείνει ποτέ ως το τέλος του <style>.
  'style-braces': { every: [
    { add: 'components/__mut__.tsx', content: "export default function MutationProbe() {\n  return (\n    <div>\n      <style>{`\n        .mut-a { opacity: .05; }\n                }\n        .mut-b { position: absolute; pointer-events: none; }\n      `}</style>\n    </div>\n  )\n}\n" },
    { add: 'components/__mut__.tsx', content: "export default function MutationProbe() {\n  return (\n    <div>\n      <style>{`\n        .mut-a { opacity: .05;\n        .mut-b { position: absolute; }\n      `}</style>\n    </div>\n  )\n}\n" },
  ] },
  // Η πλήρης στοίχιση με το `text-wrap: pretty` δίπλα της: ο αλγόριθμος του
  // pretty στο Chromium αγνοεί τα μαλακά ενωτικά, οπότε η γραμμή κλείνει
  // τεντώνοντας τα κενά. Μετρημένο: 26,6 εικονοστοιχεία εκεί που το φυσικό
  // κενό είναι 4,2. Η δεύτερη μορφή είναι το `hyphens: none`, που το σβήνει
  // ρητά — ίδιο αποτέλεσμα, άλλη διατύπωση.
  // Τυπογραφικό σύστημα (14/11/2026): `balance` σε κείμενο σώματος, σε CSS και σε στυλ.
  'wrap-balance': { every: [
    { file: 'app/globals.css', from: '.lp-lede { max-width: 680px; text-align: center; text-wrap: pretty; }', to: '.lp-lede { max-width: 680px; text-align: center; text-wrap: balance; }' },
    { file: 'app/globals.css', from: '.tx-glue { white-space: nowrap; }', to: '.tx-glue { white-space: nowrap; }\n.lg-body .lg-p { text-wrap-style: balance; }' },
    { file: 'app/globals.css', from: '.tx-glue { white-space: nowrap; }', to: '.tx-glue { white-space: nowrap; }\n:where(p, li) { text-wrap: balance; }' },
    { add: 'components/__mut__.tsx', content: tsx("    <p style={{ fontSize: 15, textWrap: 'balance' }}>Μια παράγραφος σώματος που ζυγίζεται σαν τίτλος.</p>") },
    // η ίδια παράγραφος γραμμένη σε τρεις γραμμές
    { add: 'components/__mut__.tsx', content: tsx("    <p\n      style={{ fontSize: 15,\n        textWrap: 'balance' }}>\n      Μια παράγραφος σώματος που ζυγίζεται σαν τίτλος.\n    </p>") },
  ] },
  // Πιλούλες μίας επιλογής με τέσσερις ή περισσότερες επιλογές: πίνακας επιτόπου,
  // σταθερά από άλλο αρχείο και πιλούλες γραμμένες μία μία.
  'choice-chips': { every: [
    { add: 'components/__mut__.tsx', content: "import { useState } from 'react'\nimport { ChipToggle } from '@/components/Theme'\nexport default function M() {\n  const [v, setV] = useState('a')\n  return (\n    <div>\n      {([['a', 'Α'], ['b', 'Β'], ['c', 'Γ'], ['d', 'Δ']] as const).map(([k, l]) => (\n        <ChipToggle key={k} on={v === k} onClick={() => setV(k)}>{l}</ChipToggle>\n      ))}\n    </div>\n  )\n}\n" },
    { add: 'components/__mut__.tsx', content: "import { useState } from 'react'\nimport { ChipToggle } from '@/components/Theme'\nimport { DISPUTE_KINDS } from '@/lib/property/plan'\nexport default function M() {\n  const [v, setV] = useState('unknown')\n  return (\n    <div>\n      {DISPUTE_KINDS.map(k => (\n        <ChipToggle key={k.key} on={k.key === v} onClick={() => setV(k.key)}>{k.label}</ChipToggle>\n      ))}\n    </div>\n  )\n}\n" },
    { add: 'components/__mut__.tsx', content: "import { useState } from 'react'\nimport { ChipToggle } from '@/components/Theme'\nexport default function M() {\n  const [m, setM] = useState('a')\n  return (\n    <div>\n      <ChipToggle on={m === 'a'} onClick={() => setM('a')}>Α</ChipToggle>\n      <ChipToggle on={m === 'b'} onClick={() => setM('b')}>Β</ChipToggle>\n      <ChipToggle on={m === 'c'} onClick={() => setM('c')}>Γ</ChipToggle>\n      <ChipToggle on={m === 'd'} onClick={() => setM('d')}>Δ</ChipToggle>\n    </div>\n  )\n}\n" },
    { file: 'app/dashboard/components/BillsInsurance.tsx', from: '{/* chip-group: φίλτρο. Φιλτράρει', to: '{/* Φιλτράρει' },
    // η πιλούλα γραμμένη σε πολλές γραμμές: το `on` σε δική του
    { add: 'components/__mut__.tsx', content: "import { useState } from 'react'\nimport { ChipToggle } from '@/components/Theme'\nexport default function M() {\n  const [v, setV] = useState('a')\n  return (\n    <div>\n      {([['a', 'Α'], ['b', 'Β'], ['c', 'Γ'], ['d', 'Δ']] as const).map(([k, l]) => (\n        <ChipToggle\n          key={k}\n          on={v === k}\n          onClick={() => setV(k)}>\n          {l}\n        </ChipToggle>\n      ))}\n    </div>\n  )\n}\n" },
  ] },
  'justify-hyphen': { every: [
    { add: 'components/__mut__.tsx', content: tsx("    <p style={{ textAlign: 'justify', textWrap: 'pretty' }}>Ενα κείμενο που στοιχίζεται πέρα ως πέρα χωρίς να σπάει λέξη.</p>") },
    { add: 'components/__mut__.tsx', content: tsx("    <p style={{ textAlign: 'justify', hyphens: 'none' }}>Ενα κείμενο που στοιχίζεται πέρα ως πέρα χωρίς να σπάει λέξη.</p>") },
  ] },
  'comma-kai': { every: [
    { add: 'components/__mut__.tsx', content: tsx('    <div>Το ακίνητο μπαίνει σε τάξη, και ο λογαριασμός βγαίνει μόνος του</div>') },
    { add: 'lib/core/__mut__.ts', content: "export const note = 'Ο φόρος αποδίδεται με αντίστροφη χρέωση, '\n  + 'και η λήψη δηλώνεται στον πίνακα.'\n" },
    // Το κεφαλαίο: τίτλος ενότητας στον φάκελο του λογιστή.
    { add: 'lib/core/__mut__.ts', content: "export const title = 'ΤΙ ΧΡΕΙΑΖΕΤΑΙ, ΚΑΙ ΠΟΙΟΣ ΤΟ ΦΕΡΝΕΙ'\n" },
  ] },
  'type-floor': { add: 'components/__mut__.tsx', content: tsx("    <div style={{ fontSize: 9 }}>Πολύ μικρό για τηλέφωνο</div>") },
  'hidden-on-small': { add: 'components/__mut__.tsx', content: tsx('    <div className="lp-hide-xs">Το κείμενο που χάνεται</div>') },
  'brand-mark': { every: [
    { add: 'components/__mut__.tsx', content: tsx("    <div style={{ width: 28, height: 28, borderRadius: 8, background: 'var(--accent)' }}>P</div>") },
    { add: 'supabase/functions/_shared/__mut__.ts', content: 'export const head = () => `<div style="width:34px"><span>P</span></div>`\n' },
    { add: 'scripts/__mut__.mjs', content: 'export const mark = () => `<svg viewBox="0 0 50 50"><path d="M17 34V14h8.2c4.3 0 7.3 2.6 7.3 6.7z"/></svg>`\n' },
  ] },
  // Δύο ξεχωριστά σφάλματα, ένας κανόνας: ένα δεύτερο χειρόγραφο πλαίσιο
  // επιλογής, ΚΑΙ το κοινό πλαίσιο χωρίς την κλάση της περιοχής αφής.
  'select-box': { every: [
    { add: 'app/dashboard/components/__mut__.tsx', content: 'function SelectBox({ checked }: { checked: boolean }) {\n  return <span role="checkbox" aria-checked={checked} style={{ width: 18, height: 18 }} />\n}\nexport default function MutationProbe() {\n  return <SelectBox checked={false} />\n}\n' },
    { file: 'components/Theme.tsx', from: 'type="button" className="po-box" role="checkbox"', to: 'type="button" role="checkbox"' },
  ] },
  // Δύο σιωπές, ένας κανόνας: η αποτυχία που καταλήγει σε σκέτο «continue»,
  // ΚΑΙ το ανέβασμα του οποίου το αποτέλεσμα δεν το κρατά κανείς.
  'upload-silence': { every: [
    { add: 'app/dashboard/components/__mut__.ts', content: "export async function put(db: { storage: { from: (b: string) => { upload: (p: string, f: Blob) => Promise<{ error: unknown }> } } }, files: Blob[]) {\n  const out: string[] = []\n  for (const f of files) {\n    const { error: upErr } = await db.storage.from('b').upload('p', f)\n    if (upErr) continue\n    out.push('p')\n  }\n  return out\n}\n" },
    { add: 'app/dashboard/components/__mut2__.ts', content: "export async function put(db: { storage: { from: (b: string) => { upload: (p: string, f: Blob) => Promise<{ error: unknown }> } } }, f: Blob) {\n  await db.storage.from('b').upload('p', f)\n  return 'p'\n}\n" },
  ] },
  'toggle': { add: 'app/dashboard/components/__mut__.tsx', content: "export function Tog({ on, set }: { on: boolean; set: (v: boolean) => void }) {\n  return (\n    <button type=\"button\" role=\"switch\" aria-checked={on} onClick={() => set(!on)}\n      style={{ width: 46, height: 26, borderRadius: 12, background: on ? 'var(--accent)' : 'var(--border-default)' }}>\n      <span />\n    </button>\n  )\n}\n" },
  'http-bridge': { add: 'supabase/migrations/29990101000000_mut.sql', content: 'create or replace function public.mut_probe_call() returns void language sql as $$ select net.http_post(url => \'https://x\') $$;\ngrant execute on function public.mut_probe_call() to authenticated;\n' },
  'sql-types': { add: 'supabase/migrations/29990101000000_mut.sql', content: 'create or replace function public.mut_probe() returns void language plpgsql as $$\ndeclare v_row record;\nbegin\n  for v_row in select * from public.bills loop\n    if v_row.property_id = some_text then null; end if;\n  end loop;\nend $$;\n' },
  // Νέα δυνατότητα που ανακοινώνεται χωρίς να περνά από τη σειρά διάθεσης.
  // Τρεις κανόνες: νέα δυνατότητα που ανακοινώνεται χωρίς το μητρώο, εγγραφή με
  // ημερομηνία που δεν την κλειδώνει κανείς και πύλη που δεν καλεί κανείς.
  'rollout': { every: [
    { add: 'components/__mut__.tsx', content: tsx('    <span>Νέα δυνατότητα: εξαγωγή σε Excel</span>') },
    { file: 'lib/billing/rollout.ts', from: 'export const ROLLOUT: Record<string, RolloutEntry> = {\n', to: "export const ROLLOUT: Record<string, RolloutEntry> = {\n  excel_export: { label: 'Εξαγωγή σε Excel', opens: '2027-01-01' },\n" },
    { file: 'lib/billing/rollout.ts', from: "gate: 'mobile_access', pending: true }", to: "gate: 'mobile_access' }" },
    // Καλών μόνο σε σχόλιο δεν κλειδώνει τίποτα.
    { file: 'lib/billing/rollout.ts', from: "gate: 'mobile_access', pending: true }", to: "gate: 'mobile_access' } // rpc('mobile_access', {})" },
  ] },
  'service-role': { add: 'components/__mut__.ts', content: "export const key = process.env.SUPABASE_SERVICE_ROLE_KEY\n" },
  // Το σφάλμα του 10/11/2026 αυτούσιο: δημόσιο URL φωτογραφίας παράδοσης.
  'public-url': { add: 'components/__mut__.ts', content: "export const u = (s: any, p: string) => s.storage.from('inventory-photos').getPublicUrl(p)\n" },
  'csv-injection': { add: 'lib/core/__mut__.ts', content: "export const row = (cells: string[]) => cells.join(';')\n" },
  'password-leak': { every: [
    // Χωρίς onLeaked.
    { add: "components/__mut__.tsx", content: "import PasswordStrength from '@/components/PasswordStrength'\nexport function P({ v }: { v: string }) {\n  return <PasswordStrength value={v} />\n}\n" },
    // Ακούει το εύρημα, αλλά η υποβολή δεν ρωτά η ίδια (10/11/2026).
    { add: "components/__mut__.tsx", content: "import { useState } from 'react'\nimport PasswordStrength from '@/components/PasswordStrength'\nexport function P({ v }: { v: string }) {\n  const [leakedPw, setLeakedPw] = useState<string | null>(null)\n  const blocked = leakedPw === v\n  return <><PasswordStrength password={v} onLeaked={setLeakedPw} /><button disabled={blocked}>ok</button></>\n}\n" },
    // Η πύλη μόνο σε σχόλιο.
    { add: "components/__mut__.tsx", content: "import { useState } from 'react'\nimport PasswordStrength from '@/components/PasswordStrength'\nimport { leakedAtSubmit } from '@/lib/auth/leakGate'\nexport function P({ v }: { v: string }) {\n  const [leakedPw, setLeakedPw] = useState<string | null>(null)\n  const blocked = leakedPw === v\n  // if (await leakedAtSubmit(v)) return null\n  void leakedAtSubmit\n  return <><PasswordStrength password={v} onLeaked={setLeakedPw} /><button disabled={blocked}>ok</button></>\n}\n" },
    // Η πύλη καλείται και η απάντηση πετιέται.
    { add: "components/__mut__.tsx", content: "import { useState } from 'react'\nimport PasswordStrength from '@/components/PasswordStrength'\nimport { leakedAtSubmit } from '@/lib/auth/leakGate'\nexport function P({ v }: { v: string }) {\n  const [leakedPw, setLeakedPw] = useState<string | null>(null)\n  const blocked = leakedPw === v\n  void leakedAtSubmit(v)\n  return <><PasswordStrength password={v} onLeaked={setLeakedPw} /><button disabled={blocked}>ok</button></>\n}\n" },
    // Κλήση που ορίζει κωδικό, χωρίς PasswordStrength και χωρίς πύλη.
    { add: "lib/__mut__.ts", content: "type C = { auth: { updateUser(a: object): Promise<unknown> } }\nexport async function setPw(c: C, password: string) {\n  return c.auth.updateUser({ password })\n}\n" },
    // Η πύλη υπάρχει, αλλά ΜΕΤΑ την εγγραφή.
    { add: "lib/__mut__.ts", content: "import { leakedAtSubmit } from '@/lib/auth/leakGate'\ntype C = { auth: { signUp(a: object): Promise<unknown> } }\nexport async function join(c: C, email: string, password: string) {\n  await c.auth.signUp({ email, password })\n  if (await leakedAtSubmit(password)) return false\n  return true\n}\n" },
    // Κλήση διαχειριστή με τον κωδικό στο δεύτερο όρισμα, χωρίς πύλη.
    { add: "lib/__mut__.ts", content: "type A = { auth: { admin: { updateUserById(id: string, a: object): Promise<unknown> } } }\nexport async function reset(c: A, id: string, password: string) {\n  return c.auth.admin.updateUserById(id, { password })\n}\n" },
  ] },
  // Δύο κανόνες, δύο αποδείξεις: διαδρομή χωρίς καμία ταυτότητα και
  // διαδρομή με συνεδρία που δεν ζητά το δεύτερο βήμα (03.10.2026).
  'api-auth': { every: [
    { add: 'app/api/__mut__/route.ts', content: "export async function GET() {\n  return new Response('ok')\n}\n" },
    { add: 'app/api/__mut__/route.ts', content: "export async function GET() {\n  const db = { auth: { getUser: async () => ({ data: { user: null } }) } }\n  const { data: { user } } = await db.auth.getUser()\n  return new Response(user ? 'ok' : 'no')\n}\n" },
  ] },

  // ── ΟΙ ΔΥΟ ΚΑΙΝΟΥΡΙΟΙ ΤΗΣ ΑΣΦΑΛΕΙΑΣ ───────────────────────────────────
  // ΓΙΑΤΙ «every» ΚΑΙ ΟΧΙ ΠΙΝΑΚΑΣ. Ο πίνακας είναι εφεδρική αλυσίδα: αρκεί μία
  // μετάλλαξη να πιαστεί. Και οι δύο φύλακες εδώ έχουν ΠΟΛΛΟΥΣ ανεξάρτητους
  // κανόνες, οπότε ο καθένας θέλει τη δική του απόδειξη — αλλιώς ο φύλακας
  // περνά τον πάγκο αποδεικνύοντας μόνο τον πρώτο.
  //
  // Οι τρεις μεταλλάξεις του «security-claims» είναι μία ανά ΑΛΥΣΙΔΑ
  // υπόσχεσης: το δεύτερο βήμα, το κρυπτογραφημένο αντίγραφο, το ιστορικό.
  'security-claims': { every: [
    { remove: 'lib/auth/mfa.ts' },
    { file: '.github/workflows/db-backup.yml', from: '--cipher-algo AES256', to: '--cipher-algo AES128' },
    { file: 'app/dashboard/components/SecuritySettings.tsx', from: "'mfa_enabled', 'security'", to: "'mfa_on', 'security'" },
  ] },
  // Ο «write-origin» δοκιμάζεται ΚΑΙ ΣΤΙΣ ΔΥΟ κατευθύνσεις: διαδρομή που
  // γράφει με συνεδρία και δεν ρωτά προέλευση (με POST χωρίς παράμετρο,
  // ακριβώς το σφάλμα που βρέθηκε) και το ΑΝΤΙΣΤΡΟΦΟ, webhook που ελέγχει
  // προέλευση και θα απέρριπτε κάθε γνήσια πληρωμή.
  'write-origin': { every: [
    { add: 'app/api/__mut__/route.ts', content: "export async function POST() {\n  const db = { auth: { getUser: async () => ({ data: { user: null } }) } }\n  await db.auth.getUser()\n  return new Response('ok')\n}\n" },
    { add: 'app/api/__mut__/route.ts', content: "import { sameOrigin } from '@/lib/api/origin'\nimport { verifySignature } from '@/lib/inbound/signature'\nexport async function POST(request: Request) {\n  if (!verifySignature('', request.headers, 'k')) return new Response('no', { status: 401 })\n  if (!sameOrigin(request.headers)) return new Response('no', { status: 403 })\n  return new Response('ok')\n}\n" },
  ] },

  // ── Πηγές αλήθειας και μονά σημεία ────────────────────────────────────
  'data-layer': { add: 'components/__mut__.ts', content: "import { createClient } from '@/lib/supabase/client'\nexport const q = () => createClient().from('bills').select('*')\n" },
  // ΔΥΟ ΑΠΟΔΕΙΞΕΙΣ. Η πρώτη ήταν πάντα εδώ (cron_secrets). Η δεύτερη είναι ο
  // νεότερος πίνακας της λίστας (20261018164200): αν η εγγραφή του λείπει, ο
  // πελάτης θα μπορούσε να ρωτήσει τη μίσθωση του προγραμματισμού.
  'service-only-tables': { every: [
    { add: 'components/__mut__.ts', content: "import { createClient } from '@/lib/supabase/client'\nexport const q = () => createClient().from('cron_secrets').select('*')\n" },
    { add: 'components/__mut__.ts', content: "import { createClient } from '@/lib/supabase/client'\nexport const q = () => createClient().from('job_leases').select('*')\n" },
  ] },
  // ΔΥΟ ΑΠΟΔΕΙΞΕΙΣ, ΓΙΑΤΙ Ο ΦΥΛΑΚΑΣ ΕΧΕΙ ΔΥΟ ΚΑΝΟΝΕΣ. Η πρώτη ήταν πάντα εδώ:
  // μία ΕΒΔΟΜΗ σιωπηλή ανάγνωση, που την έπιανε και ο παλιός μετρητής. Η δεύτερη
  // είναι η ΑΝΤΑΛΛΑΓΗ, και μόνο αυτή αποδεικνύει τον ονομαστικό κατάλογο: μια
  // κριμένη ανάγνωση αποκτά `error`, μια νέα παίρνει τη θέση της, ΤΟ ΑΘΡΟΙΣΜΑ
  // ΜΕΝΕΙ ΕΞΙ. Με σκέτο `hits.length > max` αυτό περνούσε πράσινο — δηλαδή οι
  // έξι γραμμένες δικαιολογίες δεν φύλαγαν τίποτα, ήταν κείμενο δίπλα σε αριθμό.
  // ΔΥΟ ΚΑΝΟΝΕΣ, ΔΥΟ ΑΠΟΔΕΙΞΕΙΣ. Ο πρώτος σβήνει τον περιορισμό — ο τρόπος που
  // χάθηκε ήδη μία φορά ο παλιός κανόνας της ίδιας κλάσης. Ο δεύτερος βάζει την
  // κλάση στην ενότητα του scrollytelling, δηλαδή το «τακτοποιώ τις ενότητες να
  // έχουν όλες την ίδια κλάση» που σπάει το sticky χωρίς κανένα ορατό σφάλμα.
  'landing-containment': { every: [
    { file: 'app/globals.css', from: '  content-visibility: auto;\n', to: '' },
    // Η νέα αρχική (06/12/2026) δεν έχει scrollytelling: ο φύλακας ψάχνει τότε
    // sticky μέσα σε ενότητα `lp-reveal`. Το δόλωμα καρφιτσώνει την ετικέτα κάθε
    // ενότητας με οθόνη.
    { file: 'app/HomeLanding.tsx',
      from: '<p className="hm-over">{c.steps.over}</p>',
      to: '<p className="hm-over" style={{ position: \'sticky\', top: 72 }}>{c.steps.over}</p>' },
  ] },
  'silent-reads': { every: [
    { add: 'lib/core/__mut__.ts', content: "export async function load(sb: { from: (t: string) => { select: (c: string) => Promise<{ data: unknown[] | null }> } }) {\n  const { data } = await sb.from('bills').select('*')\n  return data\n}\n" },
    { steps: [
      { file: 'app/dashboard/components/TabRentROI.tsx',
        from: "const { data: cs } = await supabase.rpc('community_market_stats');",
        to: "const { data: cs, error: _mut } = await supabase.rpc('community_market_stats');" },
      { add: 'lib/core/__mut2__.ts', content: "export async function swap(sb: { from: (t: string) => { select: (c: string) => Promise<{ data: unknown[] | null }> } }) {\n  const { data } = await sb.from('leases').select('rent')\n  return data\n}\n" },
    ] },
  ] },
  'download': { add: 'components/__mut__.ts', content: "export const save = (blob: Blob) => {\n  const a = document.createElement('a')\n  a.href = URL.createObjectURL(blob)\n  a.download = 'arxeio.csv'\n  a.click()\n}\n" },
  'official-links': { add: 'components/__mut__.tsx', content: tsx('    <a href="https://www.aade.gr/polites">Ημερολόγιο</a>') },
  'site-url': { add: 'components/__mut__.ts', content: "export const url = 'https://properwise.gr/imerologio'\n" },
  // Το όνομα του πακέτου στην ονομαστική μετά από «του»: «Όλα του «Ιδιοκτήτης» και:».
  // Η αρχική δεν έχει πια κάρτες πακέτων με «Όλα του…» (06/12/2026): το δόλωμα
  // γράφει τη φράση σε νέο αρχείο, όπως θα τη γράψει ο επόμενος τιμοκατάλογος.
  'plan-genitive': { add: 'components/__mut__.tsx', content: tsx('    <p>{`Όλα του «${PLANS.owner.name}» και:`}</p>') },
  // Σχόλιο CSS που ταξιδεύει στον επισκέπτη: η παρεμβολή βγαίνει και μένει σκέτο «/* … */».
  'style-comments': { file: 'app/ScrollStory.tsx', from: "${/* Σε στενό πλαίσιο (όχι στενή οθόνη), το πλευρικό μενού του πίνακα δεν χωρά. */''}", to: '/* Σε στενό πλαίσιο (όχι στενή οθόνη), το πλευρικό μενού του πίνακα δεν χωρά. */' },
  'security-txt': { file: 'public/.well-known/security.txt', from: 'Expires:', to: 'X-Expires:' },
  // Η κλασική απόκλιση: αλλάζει η προθεσμία στην πηγή, μένει η παλιά στα
  // δημόσια κείμενα. Και οι δύο κατευθύνσεις δοκιμάζονται.
  'disclosure-terms': { every: [
    { file: 'lib/legal/disclosure.ts', from: 'ackBusinessDays: 3', to: 'ackBusinessDays: 5' },
    { file: 'app/trust/page.tsx', from: '{DISCLOSURE.embargoDays} ημέρες', to: '90 ημέρες' },
  ] },
  'tax-year': { add: 'lib/core/__mut__.ts', content: "import { rentalIncomeTax } from '@/lib/billing/greekTax'\nexport const t = (year: number, taxable: number) => { void year; return rentalIncomeTax(taxable) }\n" },
  'stale-flags': { add: 'lib/core/__mut__.ts', content: "export const CALL = { deadline: '2020-01-12', is_active: true }\n" },

  // ── Ισχυρισμοί, τύποι και κείμενα με πηγή ──────────────────────────────
  // Τρεις κανόνες, τρεις αποδείξεις: η κλήση έξω από τη μία διαδρομή, η πύλη
  // 2FA της βάσης αντεστραμμένη (aal1 περνά) και το route που σταματά να κόβει
  // με 403 πριν την κλήση.
  'account-deletion': { every: [
    { add: 'app/api/__mut__/route.ts', content: "import { createClient } from '@/lib/supabase/server'\nexport async function POST() {\n  const sb = await createClient()\n  await sb.rpc('delete_my_account')\n  return new Response('ok')\n}\n" },
    { file: 'supabase/migrations/20260917120000_2fa_fylaei_ti_diagrafi.sql', from: "is distinct from 'aal2'", to: "is not distinct from 'aal2'" },
    { file: 'app/api/account/delete/route.ts', from: 'sessionNeedsSecondStep(accessToken, user.factors)', to: 'false' },
  ] },
  // Δύο ψέματα, ένας φύλακας: η κατάσταση χρέωσης γραμμένη δεύτερη φορά, ΚΑΙ
  // το πακέτο που υπόσχεται δωρεάν χρήση για πάντα.
  'billing-claims': { every: [
    { add: 'lib/core/__mut__.tsx', content: tsx('    <div>Η συνδρομή σου: δεν γίνεται καμία πληρωμή τώρα.</div>') },
    { add: 'lib/core/__mut2__.tsx', content: tsx('    <div>{price === 0 ? \'για πάντα\' : \'τον μήνα\'}</div>') },
    // ΤΟ ΟΝΟΜΑ ΤΟΥ ΕΜΠΟΡΟΥ, ΓΡΑΜΜΕΝΟ ΜΕ ΤΟ ΧΕΡΙ ΣΕ ΚΩΔΙΚΑ. Ακριβώς όπως ήταν
    // στα λόγια της χρέωσης: μια πρόταση που θα ονόμαζε τον προηγούμενο
    // έμπορο την ημέρα που η μεταβλητή γύριζε στον επόμενο. Και ο ΕΝΕΡΓΟΣ
    // κόβεται: ο κώδικας δεν γράφει κανένα όνομα, το ζητά.
    { add: 'lib/core/__mut3__.tsx', content: tsx('    <div>Η χρέωση γίνεται μέσω της Creem.</div>') },
    // ΚΑΙ ΣΕ ΔΗΜΟΣΙΕΥΜΕΝΟ ΝΟΜΙΚΟ ΕΓΓΡΑΦΟ, ΜΕ ΤΟ ΟΝΟΜΑ ΤΟΥ ΠΑΛΙΟΥ ΕΜΠΟΡΟΥ. Τα
    // έγγραφα ΟΦΕΙΛΟΥΝ να ονομάζουν, οπότε ο έλεγχος εκεί δεν είναι «μην το
    // γράφεις» αλλά «γράψε τον σωστό»: ο πάροχος που δεν εισέπραξε ποτέ δεν
    // επιτρέπεται να ξαναγίνει εκτελών στο μητρώο.
    { add: 'docs/legal/__mut__.md', content: '# Δοκιμή\n\nΧρέωση μέσω Lemon Squeezy ως merchant of record.\n' },
    // ΚΑΙ ΣΤΑ ΑΓΓΛΙΚΑ (02.11.2026): σελίδα που λέει μόνη της «no card
    // required» για τη δοκιμή, αντί να το πάρει από το billingWordsEn.
    { add: 'lib/core/__mut4__.tsx', content: tsx('    <p>Start your 30-day trial. No card required.</p>') },
  ] },
  // Η ΣΥΝΑΙΝΕΣΗ ΠΟΥ ΓΙΝΕΤΑΙ «ΝΑΙ» ΑΠΟ ΑΠΟΤΥΧΙΑ. Ακριβώς η γραμμή που έστελνε
  // το δελτίο σε όσους είχαν απεγγραφεί, σε νέα συνάρτηση άκρης.
  'consent-reads': { add: 'supabase/functions/__mut__/index.ts', content: "import { createClient } from 'jsr:@supabase/supabase-js@2'\nconst supabase = createClient('x', 'y')\nexport async function probe() {\n  const { data: prefs } = await supabase.from('email_marketing_prefs').select('user_id,product_news')\n  return prefs\n}\n" },

  'presumptive-rate': { add: 'lib/core/__mut__.ts', content: 'export const taxable = (gross: number) => gross * 0.95\n' },
  'stay-gross': { add: 'lib/core/__mut__.ts', content: 'export const income = (stay: { total: number }) => { const amount = stay.total; return amount }\n' },
  // Δύο κανόνες, δύο αποδείξεις: ποσό με δικό του μορφοποιητή και μέγεθος
  // αρχείου με τελεία («9.5MB», έλεγχος 18/10/2026).
  'local-formatters': { every: [
    { add: 'lib/core/__mut__.ts', content: "export const eur = (n: number) => `${n.toLocaleString('el-GR', { minimumFractionDigits: 2 })} €`\n" },
    { add: 'lib/core/__mut__.ts', content: "export const tooBig = (b: number) => `Το αρχείο είναι πολύ μεγάλο (${(b / 1048576).toFixed(1)}MB).`\n" },
  ] },
  'dashes': { add: 'components/__mut__.tsx', content: tsx('    <td>—</td>') },
  // Το χύσιμο σε αντικείμενο στυλ: ο μεταγλωττιστής το δέχεται, η οθόνη το
  // πληρώνει. Δύο μορφές, μία για κάθε βοηθό διάταξης.
  // Νέος καλών που ζητά αποστολή είδους που η βάση δεν ξέρει: μεταγλωττίζεται
  // καθαρά και κλείνει την πόρτα μόνο στον πρώτο πραγματικό χρήστη.
  'send-quota': { add: 'lib/__mut__.ts', content: "export async function ping(sb: { rpc: (n: string, a: unknown) => Promise<unknown> }) {\n  return sb.rpc('bump_send_quota', { p_kind: 'anexartito_eidos' })\n}\n" },

  // Το useLoad που κρύβει σύγχρονη γραφή: ο κανόνας της React σωπαίνει (η
  // φόρτωση είναι παράμετρος) και μόνο ο φύλακας το βλέπει.
  'use-load': { add: 'app/dashboard/components/__mut__.tsx', content: "import { useCallback, useState } from 'react'\nimport { useLoad } from '@/app/hooks/useLoad'\nexport default function MutationProbe() {\n  const [loading, setLoading] = useState(true)\n  const load = useCallback(async () => {\n    setLoading(true)\n    await Promise.resolve()\n    setLoading(false)\n  }, [])\n  useLoad(load)\n  return <div>{loading ? 'Φορτώνει' : 'Ετοιμο'}</div>\n}\n" },

  // Το παράθυρο που ξαναδηλώνει πλάτος σε εικονοστοιχεία. Δύο μεταλλάξεις:
  // η μία στο Modal, η άλλη στο SideSheet· και οι δύο με εικονίδιο που έχει
  // το ΔΙΚΟ του width, ώστε να αποδεικνύεται ότι ο φύλακας δεν το μπερδεύει.
  // Η ΤΙΜΗ ΠΟΥ ΕΛΗΞΕ ΚΑΙ ΤΟ ΑΡΧΕΙΟ ΠΟΥ ΜΕΤΑΚΟΜΙΣΕ. Δύο μεταλλάξεις, γιατί ο
  // φύλακας φυλάει δύο διαφορετικά πράγματα: την ΗΜΕΡΟΜΗΝΙΑ και τον ΔΕΣΜΟ με
  // τον κώδικα. Το δεύτερο είναι το πιο ύπουλο: ένα μητρώο που δείχνει σε
  // ανύπαρκτο αρχείο συνεχίζει να λέει «ελεγμένο».
  // Ο κατάλογος που ξέμεινε πίσω: ένα μήνυμα λιγότερο στο δεσμευμένο έγγραφο
  // από όσα υπάρχουν στον κώδικα. Ακριβώς ό,τι έγινε με το «106 emails».
  'message-catalog': { file: 'docs/KATALOGOS-MINYMATON.md', from: '| **ΣΥΝΟΛΟ** | **122** | |', to: '| **ΣΥΝΟΛΟ** | **106** | |' },

  // Το πράσινο πάνω στο κόκκινο: η απάντηση του γραψίματος πετιέται και η
  // επιτυχία ανακοινώνεται ούτως ή άλλως.
  'success-over-error': { add: 'app/dashboard/components/__mut__.tsx', content: "import { saved } from '@/components/dbWrite'\nimport { notifyOk } from '@/components/toastBus'\nexport default function MutationProbe() {\n  const go = async () => {\n    await saved('Η ανάθεση δεν αποθηκεύτηκε', Promise.resolve({ error: null }))\n    notifyOk('Η ανάθεση αποθηκεύτηκε')\n  }\n  return <button onClick={go}>Ανάθεση</button>\n}\n" },

  'validity': { every: [
    // Παραπομπή σε νόμο γραμμένη με το χέρι στα κείμενα της Προστασίας
    // ιδιοκτήτη (12/11/2026): το copy.ts δεν εξαιρείται, άρα πρέπει να κόψει.
    { file: 'lib/legal/enforcement/copy.ts', from: "export const CHECKS_TITLE = ", to: "export const MUT_LAW = 'Αιτήσεις έως 30/06/2027 (ν.5354/2026, ΦΕΚ Α 184).';\nexport const CHECKS_TITLE = " },
    // Κανόνας που ΕΛΗΞΕ, ΧΩΡΙΣ εκκρεμότητα. Μέχρι τις 10/11/2026 η μετάλλαξη
    // ήταν στον ΤΑΚΚ· από τότε ο ΤΑΚΚ έχει `pending` και η λήξη του σωστά
    // προειδοποιεί αντί να κόβει. Ο ΔΤΚ δεν έχει, οπότε εδώ πρέπει να κόψει.
    { file: 'lib/legal/validity.ts',
      // Κανόνας ΧΩΡΙΣ `pending`: ο ΔΤΚ εκκρεμεί από 17/12/2026 και η λήξη του προειδοποιεί.
      from: "    where: 'lib/legal/enforcement/numbers.ts',\n    validFrom: '2026-11-09',\n    validTo: '2027-06-30',",
      to:   "    where: 'lib/legal/enforcement/numbers.ts',\n    validFrom: '2024-01-01',\n    validTo: '2024-12-31'," },
    { file: 'lib/legal/validity.ts',
      from: "    where: 'lib/billing/enfia.ts',",
      to:   "    where: 'lib/billing/enfia-METAKOMISE.ts'," },
    // ΚΑΙ Ο ΤΡΙΤΟΣ ΚΑΝΟΝΑΣ: ΚΑΝΟΝΑΣ ΧΩΡΙΣ ΜΗΤΡΩΟ. Οι δύο παραπάνω ρωτούν «είναι
    // φρέσκες οι εγγραφές;». Καμία δεν ρωτούσε «λείπει εγγραφή;» — και έλειπαν
    // τέσσερις, ανάμεσά τους η τεκμαρτή έκπτωση 5% που μπαίνει σε κάθε δήλωση
    // ενοικίων. Νέο αρχείο που επικαλείται νόμο χωρίς να το φυλάει κανείς.
    { add: 'lib/core/__mut_law__.ts',
      content: '// Νέος κανόνας: μείωση 12% (ν.5300/2027), χωρίς εγγραφή σε μητρώο.\nexport const PROBE_RATE = 0.12\n' },
    // ΚΑΙ Ο ΤΕΤΑΡΤΟΣ: Η ΕΞΑΙΡΕΣΗ ΤΗΣ ΕΚΚΡΕΜΟΤΗΤΑΣ (`pending`) ΔΕΝ ΓΙΝΕΤΑΙ ΜΟΝΙΜΗ.
    // Οσο εκκρεμεί νόμος ή απόφαση, ο κανόνας προειδοποιεί αντί να κόβει, ακόμη
    // και αφού λήξει (απόφαση ιδιοκτήτη 10/11/2026). Πάνω από 90 ημέρες όμως
    // κόβει: εδώ η εκκρεμότητα «ξεκίνησε» στις αρχές του 2025.
    { file: 'lib/legal/validity.ts',
      from: "  since: '2026-11-04',\n};",
      to:   "  since: '2025-01-02',\n};" },
    // ΚΑΙ ΤΑ ΠΑΡΑΘΥΡΑΚΙΑ ΤΟΥ ΙΔΙΟΥ ΟΡΙΟΥ: μελλοντικό `since` δεν φτάνει ποτέ
    // τις 90 ημέρες, άκυρο δεν μετριέται καθόλου.
    { file: 'lib/legal/validity.ts',
      from: "  since: '2026-11-04',\n};",
      to:   "  since: '2099-01-01',\n};" },
    { file: 'lib/legal/validity.ts',
      from: "  since: '2026-11-04',\n};",
      to:   "  since: 'kati',\n};" },
    // Και η πηγή της εκκρεμότητας: δημοσίευμα δεν σταματά το κόκκινο.
    { file: 'lib/legal/validity.ts',
      from: "href: 'https://ypergasias.gov.gr/'",
      to:   "href: 'https://www.example-news.gr/kat-mis-2027'" },
    // ΑΝΘΡΩΠΟΣ Ή ΕΡΓΑΛΕΙΟ (12/11/2026). Εγγραφή που δεν την είδε κανείς: `checkedAt`
    // null χωρίς `toolReadAt`. Δεν είναι 'unchecked', είναι κενό: πρέπει να κόψει.
    { file: 'lib/legal/validity.ts',
      from: "    checkedAt: null,\n    toolReadAt: '2026-11-12',\n    recheck: 'Νέος νόμος που αγγίζει",
      to:   "    checkedAt: null,\n    recheck: 'Νέος νόμος που αγγίζει" },
    // Και η ανάγνωση του εργαλείου δεν κρατά για πάντα: πάνω από 12 μήνες κόβει.
    { file: 'lib/legal/validity.ts',
      from: "    checkedAt: null,\n    toolReadAt: '2026-11-12',\n    recheck: 'Νέος νόμος που αγγίζει",
      to:   "    checkedAt: null,\n    toolReadAt: '2025-10-01',\n    recheck: 'Νέος νόμος που αγγίζει" },
  ] },

  'modal-width': { every: [
    { add: 'components/__mut__.tsx', content: "import { Modal } from './Theme'\nexport default function MutationProbe() {\n  return <Modal open onClose={() => {}} title=\"Δοκιμή\" width={560}\n    icon={<svg width={20} height={20} viewBox=\"0 0 24 24\" />}>{null}</Modal>\n}\n" },
    { add: 'components/__mut__.tsx', content: "import { SideSheet } from './Theme'\nexport default function MutationProbe() {\n  return <SideSheet open onClose={() => {}} ariaLabel=\"Δοκιμή\" width={720}>{null}</SideSheet>\n}\n" },
  ] },

  'props-not-style': { every: [
    { add: 'components/__mut__.tsx', content: "import { fieldRow } from './tokens'\nconst g = { ...fieldRow(200), marginBottom: 14 }\nexport default function MutationProbe() {\n  return <div style={g} />\n}\n" },
    { add: 'components/__mut__.tsx', content: "import { fixedCols } from './tokens'\nconst g = { ...fixedCols(4), marginBottom: 14 }\nexport default function MutationProbe() {\n  return <div style={g} />\n}\n" },
  ] },

  'form-grid': { add: 'components/__mut__.tsx', content: tsx("    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))' }}>\n      <NumberInput label=\"Ποσό\" />\n    </div>") },
  'ical-mirror': { file: 'lib/clients/ical.ts', from: 'function unfold(', to: 'function unfoldLines(' },
  // ΔΥΟ μήνες πίσω, όχι ένας: ο ένας μήνας είναι ρητά προειδοποίηση («το
  // δελτίο δεν βγήκε ακόμη») και μόνο ο δεύτερος είναι σφάλμα.
  // ΑΝΕΞΑΡΤΗΤΗ ΑΠΟ ΤΟΥΣ ΜΗΝΕΣ ΤΟΥ ΠΙΝΑΚΑ (12/10/2026). Εσβηνε τον Ιούλιο και
  // τον Αύγουστο μιας συγκεκριμένης σειράς· μόλις μπήκε ο Σεπτέμβριος σε νέα
  // σειρά, ο πίνακας έμενε έναν μήνα πίσω και ο φύλακας πράσινος, οπότε το
  // guards:verify κοκκίνισε το #392. Τώρα ο πίνακας κόβεται σε έναν μήνα του
  // 2025, όπως θα έμοιαζε αν τον ξεχνούσαμε, όσες σειρές κι αν προστεθούν.
  'cpi-freshness': { file: 'lib/market/cpi.ts', from: "export const RENT_INDEX: Readonly<Record<string, number>> = {", to: "export const RENT_INDEX: Readonly<Record<string, number>> = { '2025-12': 2.6 };\nconst MUT_REST = {" },
  'dangling-refs': { add: 'components/__mut__.tsx', content: tsx('    <p>Πάτησε το «Κουμπί που δεν υπάρχει πουθενά» για να συνεχίσεις.</p>') },

  // ── Καστάνιες: η μετάλλαξη πρέπει να περάσει το όριο, όχι απλώς να υπάρξει ──
  'radius-scale': { add: 'components/__mut__.tsx', content: tsx("    <div style={{ borderRadius: 7 }}>Α</div>\n    <div style={{ borderRadius: 11 }}>Β</div>") },
  // Οι τρεις καστάνιες τυποποίησης. Καθεμιά μετρά ΠΛΗΘΟΣ, οπότε η μετάλλαξη
  // είναι μία παράβαση παραπάνω από το όριο: το ελάχιστο που πρέπει να πιάσει.
  'space-scale': { add: 'components/__mut__.tsx', content: tsx("    <div style={{ padding: 3, gap: 9 }}>Α</div>") },
  // Το TodayPanel ξανά με `<style jsx>`: ακριβώς το φύλλο που άφηνε γυμνές τις γραμμές του.
  'styled-jsx': { add: 'components/__mut__.tsx', content: tsx("    <div className=\"x\"><style jsx>{`.x { color: red; }`}</style></div>") },
  'z-layers': { add: 'components/__mut__.tsx', content: tsx("    <div style={{ zIndex: 12345 }}>Α</div>") },
  'hand-buttons': { add: 'components/__mut__.tsx', content: tsx("    <button style={{ padding: 4 }}>Α</button>") },
  'surface-scale': { add: 'components/__mut__.tsx', content: tsx("    <div style={{ height: 33, boxShadow: '0 2px 4px rgba(0,0,0,0.2)' }}>Α</div>") },
  // Νέο αρχείο στη σελίδα ΕΝΦΙΑ χωρίς σφραγίδα: ακριβώς η αλλαγή του #401, που
  // άφησε τον χάρτη στον έλεγχο ορίων της 26/08. Και σφραγίδα για σελίδα που
  // δεν είναι υπολογιστής: ο φύλακας πρέπει να βλέπει και τις δύο κατευθύνσεις.
  'tool-updated': { every: [
    { add: 'app/ypologismos-enfia/__mut__.ts', content: "export const MUT_EXAMPLE = 'Συντελεστής παλαιότητας 0,60'\n" },
    { file: 'app/toolStamps.json', from: '"/kathari-apodosi"', to: '"/__mut__"' },
  ] },
  // Δύο κανόνες, δύο αποδείξεις. Μία λέξη στο κείμενο του οδηγού χωρίς
  // απόφαση για την ημερομηνία: ακριβώς οι τρεις οδηγοί του 257d87c, που
  // άλλαξαν δεκάδες γραμμές με την ίδια «Τελευταία ενημέρωση». Και σφραγίδα
  // που δείχνει σε οδηγό που δεν υπάρχει, με τον πραγματικό να μένει χωρίς.
  'guide-updated': { every: [
    { file: 'app/odigos/plafon-3-emporikes-misthoseis-2026/view.tsx', from: 'Σε επαγγελματικό ακίνητο με μίσθωση', to: 'Σε ένα επαγγελματικό ακίνητο με μίσθωση' },
    { file: 'app/odigos/guideStamps.json', from: '"/odigos/plafon-3-emporikes-misthoseis-2026"', to: '"/odigos/__mut__"' },
  ] },
  // Ένα βήμα για κάθε δρόμο που ο φύλακας μαθαίνει να βλέπει. Σημαδεύεται ο
  // οδηγός πλαφόν και όχι ο ΑΜΑ, ώστε η απόδειξη να μη χαθεί όταν ο ΑΜΑ
  // ξαναμπεί στον κατάλογο· η σημαία μόνη της αφήνει τον φύλακα πράσινο.
  // (α) <Link> προς οδηγό εκτός καταλόγου: οι επτά σελίδες του live ελέγχου
  // 13/10/2026 προς τον ΑΜΑ. Μετά η ίδια διαδρομή σε .json του lib/ και σε .mjs
  // του supabase/functions/, που η πρώτη εκδοχή δεν σάρωνε.
  // (β) Νέα σελίδα που απαριθμεί όλο το `GUIDES`, όπως ο κόμβος ως τότε. Μετά
  // το ίδιο μέσα από επανεξαγωγή σε άλλο αρχείο, το `export *` και αναγνώστης
  // του πλήρους καταλόγου που τον ξαναδίνει.
  // (γ) Ο κύκλος των «Σχετικών οδηγών» χωρίς το `listed`. Μετά arrow function,
  // συνάρτηση χωρίς δηλωμένο τύπο, βοηθητική μη εξαγόμενη με `export { }`,
  // εξαγωγή με άλλο όνομα, `export default` και συνάρτηση με τύπο `Guide[]`.
  'unlisted-guides': { every: [
    { steps: [
      { file: 'app/odigos/guides.ts', from: "href: '/odigos/plafon-3-emporikes-misthoseis-2026',", to: "href: '/odigos/plafon-3-emporikes-misthoseis-2026',\n    unlisted: 'μετάλλαξη'," },
      { add: 'app/__mut_unlisted__.tsx', content: "import Link from 'next/link'\nexport default function MutationProbe() {\n  return <Link href=\"/odigos/plafon-3-emporikes-misthoseis-2026\">Πλαφόν</Link>\n}\n" },
    ] },
    { steps: [
      { file: 'app/odigos/guides.ts', from: "href: '/odigos/plafon-3-emporikes-misthoseis-2026',", to: "href: '/odigos/plafon-3-emporikes-misthoseis-2026',\n    unlisted: 'μετάλλαξη'," },
      { add: 'lib/__mut_unlisted__.json', content: '{\n  "href": "/odigos/plafon-3-emporikes-misthoseis-2026"\n}\n' },
    ] },
    { steps: [
      { file: 'app/odigos/guides.ts', from: "href: '/odigos/plafon-3-emporikes-misthoseis-2026',", to: "href: '/odigos/plafon-3-emporikes-misthoseis-2026',\n    unlisted: 'μετάλλαξη'," },
      { add: 'supabase/functions/_shared/__mut_unlisted__.mjs', content: "export const GUIDE_URL = 'https://properwise.gr/odigos/plafon-3-emporikes-misthoseis-2026'\n" },
    ] },
    { add: 'app/__mut_unlisted__.tsx', content: "import Link from 'next/link'\nimport { GUIDES } from './odigos/guides'\nexport default function MutationProbe() {\n  return <ul>{GUIDES.map(g => <li key={g.href}><Link href={g.href}>{g.title}</Link></li>)}</ul>\n}\n" },
    { steps: [
      { add: 'lib/__mut_unlisted__.ts', content: "export { GUIDES } from '@/app/odigos/guides'\n" },
      { add: 'app/__mut_unlisted__.tsx', content: "import Link from 'next/link'\nimport { GUIDES } from '@/lib/__mut_unlisted__'\nexport default function MutationProbe() {\n  return <ul>{GUIDES.map(g => <li key={g.href}><Link href={g.href}>{g.title}</Link></li>)}</ul>\n}\n" },
    ] },
    { add: 'lib/__mut_unlisted__.ts', content: "export * from '@/app/odigos/guides'\n" },
    { file: 'app/og/shareCards.ts', from: "import { GUIDES, guideSlug } from '../odigos/guides';", to: "import { GUIDES, guideSlug } from '../odigos/guides';\nexport { GUIDES as SHARE_GUIDES };" },
    { file: 'app/odigos/guides.ts', from: '.filter(g => listed(g) && g.href !== current.href', to: '.filter(g => g.href !== current.href' },
    { file: 'app/odigos/guides.ts', from: 'export const LISTED_GUIDES: readonly Guide[] = GUIDES.filter(listed);', to: 'export const LISTED_GUIDES: readonly Guide[] = GUIDES.filter(listed);\nexport const allOfTool = (t: string): Guide[] => GUIDES.filter(g => g.tools.includes(t));' },
    { file: 'app/odigos/guides.ts', from: 'export const LISTED_GUIDES: readonly Guide[] = GUIDES.filter(listed);', to: 'export const LISTED_GUIDES: readonly Guide[] = GUIDES.filter(listed);\nexport function guidesOf(tool: string) {\n  return GUIDES.filter(g => g.tools.includes(tool));\n}' },
    { file: 'app/odigos/guides.ts', from: 'export const LISTED_GUIDES: readonly Guide[] = GUIDES.filter(listed);', to: 'export const LISTED_GUIDES: readonly Guide[] = GUIDES.filter(listed);\nconst ALL = GUIDES;\nfunction everyGuide() {\n  return ALL;\n}\nexport { everyGuide };' },
    { file: 'app/odigos/guides.ts', from: 'export const LISTED_GUIDES: readonly Guide[] = GUIDES.filter(listed);', to: 'export const LISTED_GUIDES: readonly Guide[] = GUIDES.filter(listed);\nexport { GUIDES as ALL_GUIDES };' },
    { file: 'app/odigos/guides.ts', from: 'export const LISTED_GUIDES: readonly Guide[] = GUIDES.filter(listed);', to: 'export const LISTED_GUIDES: readonly Guide[] = GUIDES.filter(listed);\nexport default GUIDES;' },
    { file: 'app/odigos/guides.ts', from: 'export const LISTED_GUIDES: readonly Guide[] = GUIDES.filter(listed);', to: "export const LISTED_GUIDES: readonly Guide[] = GUIDES.filter(listed);\nexport function pinnedGuides(): Guide[] {\n  return [guideAt('/odigos/airbnb-takk-2026')];\n}" },
    // Η διαδρομή του κρυφού οδηγού μέσα στον ίδιο τον κατάλογο, σε συνάρτηση
    // χωρίς δηλωμένο τύπο: μόνο η σάρωση του καταλόγου από το (α) την πιάνει.
    { steps: [
      { file: 'app/odigos/guides.ts', from: "href: '/odigos/plafon-3-emporikes-misthoseis-2026',", to: "href: '/odigos/plafon-3-emporikes-misthoseis-2026',\n    unlisted: 'μετάλλαξη'," },
      { file: 'app/odigos/guides.ts', from: 'export const LISTED_GUIDES: readonly Guide[] = GUIDES.filter(listed);', to: "export const LISTED_GUIDES: readonly Guide[] = GUIDES.filter(listed);\nexport function pinnedGuides() {\n  return [guideAt('/odigos/plafon-3-emporikes-misthoseis-2026')];\n}" },
    ] },
    // Ο αναγνώστης του πλήρους καταλόγου τον ξαναδίνει με δήλωση.
    { file: 'app/og/shareCards.ts', from: "import { GUIDES, guideSlug } from '../odigos/guides';", to: "import { GUIDES, guideSlug } from '../odigos/guides';\nexport const SHARE_GUIDES = GUIDES;" },
    { file: 'app/og/shareCards.ts', from: "import { GUIDES, guideSlug } from '../odigos/guides';", to: "import { GUIDES, guideSlug } from '../odigos/guides';\nexport function allGuides() {\n  return GUIDES;\n}" },
  ] },
  // Δύο κανόνες, δύο αποδείξεις. Μία νέα σίγαση με κανόνα ανεβάζει τη μέτρηση
  // πάνω από το όριο. Και μία σίγαση για όλο το αρχείο χωρίς κανόνα, που με
  // μέτρηση οδηγιών θα ΚΑΤΕΒΑΖΕ τον αριθμό ενώ σιγεί τα πάντα.
  'lint-disable': { every: [
    { add: 'lib/core/__mut__.ts', content: '// eslint-disable-next-line @typescript-eslint/no-explicit-any\nexport const probe: any = 1\n' },
    { add: 'lib/core/__mut__.ts', content: '/* eslint-disable */\nexport const probe = 1\n' },
  ] },
  'js-hover': { add: 'components/__mut__.tsx', content: 'export function P() {\n  return <div onMouseEnter={() => {}} onMouseLeave={() => {}}>Α</div>\n}\n' },
  // Μισό εικονοστοιχείο εκτός κλίμακας: το παλιό μοτίβο `(\d+)\b` το διάβαζε
  // «12» και το άφηνε να περάσει. Αν ο φύλακας ξαναχάσει τα δεκαδικά, πρασινίζει.
  // Το σύστημα «Χαρτί»: ωμό μήκος μέσα σε κανόνα `.ds-*` (το ίδιο σφάλμα που
  // έσπασε τις οθόνες: ένας αριθμός γραμμένος δίπλα στο token).
  'paper-tokens': { every: [
    { file: 'app/globals.css', from: '.ds-stack { display: flex; flex-direction: column; gap: var(--ds-s2); }', to: '.ds-stack { display: flex; flex-direction: column; gap: 13px; }' },
    { file: 'app/globals.css', from: '  --ds-fs-kpi: 40px;', to: '  --ds-fs-kpi: 41px;' },
  ] },
  // Νέα οθόνη στο σύστημα: ΧΩΡΙΣΤΑ ο παλιός τίτλος σελίδας και ΧΩΡΙΣΤΑ ένα ωμό
  // μέγεθος. Κάθε κανόνας του φύλακα πρέπει να κοκκινίζει μόνος του (αξιολόγηση #753).
  'paper-screens': { every: [
    { add: 'components/__mut_paper__.tsx', content: "import { Paper } from '@/components/Paper'\nimport { PageTitle } from '@/components/Theme'\nexport default function MutationProbe() {\n  return <Paper><PageTitle title=\"Α\" /></Paper>\n}\n" },
    { add: 'components/__mut_paper__.tsx', content: "import { Paper } from '@/components/Paper'\nexport default function MutationProbe() {\n  return <Paper><div style={{ fontSize: 13 }}>Β</div></Paper>\n}\n" },
  ] },
  'type-scale': { add: 'components/__mut__.tsx', content: tsx("    <div style={{ fontSize: 12.5 }}>Κείμενο εκτός κλίμακας</div>") },
  'weight-scale': { add: 'components/__mut__.tsx', content: tsx("    <div style={{ fontWeight: 680 }}>Βάρος εκτός κλίμακας</div>") },
  'dead-exports': { add: 'lib/core/__mut__.ts', content: 'export const neverCalledByAnyone = () => 42\n' },
  'schema-drift': { add: 'lib/core/__mut__.ts', content: "import { createClient } from '@/lib/supabase/client'\nexport const q = () => createClient().from('user_properties').select('stili_pou_den_yparxei')\n" },

  // ── Δομή του έργου και δημόσια επιφάνεια ──────────────────────────────
  'filenames': { add: 'lib/core/__mut__.ts', content: "import { downloadCsv } from '@/lib/core/download'\nexport const save = () => downloadCsv('logistiki-katastasi.csv', 'a,b')\n" },
  'page-heading': { add: 'app/__mut__/page.tsx', content: 'export default function P() {\n  return <div>Σελίδα χωρίς επικεφαλίδα</div>\n}\n' },
  'keyboard': { add: 'components/__mut__.tsx', content: 'export function P({ go }: { go: () => void }) {\n  return <div onClick={go}>Άνοιγμα</div>\n}\n' },
  // Ένας νέος κανόνας εστίασης που σβήνει το outline και μένει μόνο με σκιά:
  // ακριβώς το ελάττωμα που ο φύλακας υπάρχει για να πιάσει.
  'forced-colors-focus': { file: 'app/globals.css', from: '::selection {', to: '.mut-probe:focus-visible { outline: none; box-shadow: 0 0 0 2px red; }\n::selection {' },
  // Τέσσερα σφάλματα, ένα για κάθε κανόνα που ο φύλακας έμαθε να βλέπει:
  // γκρι 2η βαθμίδα · πέπλο αιώρησης που σβήνει την 3η βαθμίδα (το σφάλμα του
  // φωτεινού θέματος πριν το ναυτικό) · όριο πεδίου ίσο με όριο κάρτας (1,37:1)
  // · μπάρα περιηγητή που δεν είναι το --bg-base.
  'contrast': { every: [
    { file: 'app/globals.css', from: '--text-secondary:', to: '--text-secondary: #8f8f8f; --text-secondary-unused:' },
    { file: 'app/globals.css', from: '--bg-hover:      rgba(15,27,46,0.06);', to: '--bg-hover:      rgba(15,27,46,0.22);' },
    { file: 'app/globals.css', from: '--border-control: #7a8594;', to: '--border-control: #d3dae3;' },
    { file: 'lib/core/themeColor.ts', from: "light: '#f1f4f9',", to: "light: '#070b12'," },
  ] },
  // Τρία σφάλματα, ένα ανά κανόνα: το κόκκινο του Google ξανά σε συνάρτηση
  // αποστολής · η παλέτα του email ξεφεύγει από το token της εφαρμογής · ένα
  // κουτί της παλέτας γίνεται τόσο πυκνό που το κείμενό του πέφτει κάτω από 4,5:1.
  'email-palette': { every: [
    { file: 'supabase/functions/_shared/reminderEmail.ts', from: "eyebrow(t.rentEyebrow, 'negative')", to: "eyebrow(t.rentEyebrow, 'negative') + '<b style=\"color:#d93025\">!</b>'" },
    { file: 'supabase/functions/_shared/emailPalette.ts', from: "ink: '#0f1b2e',", to: "ink: '#1d1d1f'," },
    { file: 'supabase/functions/_shared/emailPalette.ts', from: "accentFill: 'rgba(19,86,194,.06)',", to: "accentFill: 'rgba(19,86,194,.6)'," },
  ] },
  // Δηλώνεται ΜΟΝΟ στο φωτεινό και κάποιος τη ζητά: στο σκοτεινό είναι κενή.
  'theme-tokens': { steps: [
    { file: 'app/globals.css', from: ':root[data-mode="light"] {', to: ':root[data-mode="light"] {\n  --mut-probe-only-light: #fff;' },
    { add: 'components/__mut__.tsx', content: tsx("    <div style={{ color: 'var(--mut-probe-only-light)' }}>Α</div>") },
  ] },
  'tokens': { add: 'components/__mut__.tsx', content: tsx("    <div style={{ color: 'var(--mut-probe-den-yparxei)' }}>Α</div>") },
  'csp-connect': { add: 'components/__mut__.ts', content: "export const load = () => fetch('https://mut-probe.example.com/data')\n" },
  'export-name': { add: 'components/__mut__.tsx', content: tsx('    <button>Λήψη σε CSV</button>') },
  'test-tail': { file: 'lib/core/csv.test.ts', from: "console.log('όλα πέρασαν');", to: "console.log('όλα πέρασαν');\nok(true, 'ισχυρισμός μετά τη γραμμή αναφοράς');" },

  // ── Οι τελευταίοι: μητρώα, CI και δημόσιες διαδρομές ──────────────────
  'single-source': { add: 'lib/core/__mut__.ts', content: 'export const parseAmount = (v: string) => Number(v.replace(",", "."))\n' },
  'public-routes': { file: 'proxy.ts', from: '"/kathari-apodosi",', to: '' },
  // Μια συνάρτηση cron που κρίνει μόνη της το μυστικό, όπως το ical-sync που
  // γύριζε 401 σε κάθε εκτέλεση επί μήνες.
  'cron-auth': { file: 'supabase/functions/ical-sync/index.ts',
    from: 'await authorizeCron(req', to: 'handRolledCronCheck(req' },
  // Πλωτό στοιχείο σε άκρη οθόνης χωρίς όριο ασφαλείας: ακριβώς η πάνω μπάρα
  // που καθόταν κάτω από το Dynamic Island σε κάθε iPhone από το X και μετά.
  'safe-area': { file: 'app/globals.css',
    from: 'padding-top: env(safe-area-inset-top, 0px);\n    padding-bottom: env(safe-area-inset-bottom, 0px);',
    to: 'padding-top: 0;' },
  // Η ΜΕΤΑΛΛΑΞΗ ΜΕΤΑΚΟΜΙΣΕ ΑΠΟ ΤΟ health.yml. Εκεί χτυπούσε το ωριαίο πρόγραμμα
  // του ελέγχου υγείας· στις 04/09/2026 ο έλεγχος έφυγε στη Supabase και το
  // workflow έμεινε ΧΩΡΙΣ `cron:`, οπότε η μετάλλαξη δεν εφαρμοζόταν πια και ο
  // φύλακας έπαψε να αποδεικνύει ότι πιάνει κάτι. Ο πάγκος το είπε αμέσως.
  // Το db-backup είναι ο σωστός νέος στόχος: πραγματικό ημερήσιο πρόγραμμα που
  // αν γίνει πεντάλεπτο τινάζει τον προϋπολογισμό, ακριβώς ό,τι φυλάει.
  //
  // ΚΑΙ Η ΜΕΤΡΗΜΕΝΗ ΔΙΑΡΚΕΙΑ ΜΕΤΡΑ. Η εβδομαδιαία σάρωση γίνεται καθημερινή:
  // με το δάπεδο του ενός λεπτού θα έβγαινε +26 λεπτά τον μήνα και πράσινο·
  // με τα 17 μετρημένα λεπτά της είναι πεντακόσια και ο φύλακας πρέπει να κόψει.
  'ci-minutes': { every: [
    { file: '.github/workflows/db-backup.yml', from: 'cron:', to: "cron: '*/5 * * * *'   # μετάλλαξη\n    # cron:" },
    { file: '.github/workflows/weekly-quality.yml', from: "cron: '47 20 * * 0'", to: "cron: '47 20 * * *'" },
    // Αν σβήσει το `if: private != true` από τους βοηθούς έρευνας, η δουλειά
    // ξαναμετριέται ως ιδιωτική και ο μετρητής πέφτει κάτω από το δάπεδο: ο
    // φύλακας ΠΡΕΠΕΙ να ξανακοκκινίσει. Αλλιώς η εξαίρεση «δημόσιο» θα έκρυβε
    // πραγματικό κόστος σε μελλοντικό ιδιωτικό αποθετήριο.
    { file: '.github/workflows/research.yml', from: '    if: github.event.repository.private != true\n', to: '' },
  ] },
  // Ένα npm script που δείχνει σε αρχείο του scripts/ και δεν το καλεί κανένα
  // workflow: ακριβώς το «γραμμένος και μη συνδεδεμένος».
  'ci-coverage': { steps: [
    { add: 'scripts/mut-probe.mjs', content: 'process.exit(0)\n' },
    { file: 'package.json', from: '"guards":', to: '"mut:probe": "node scripts/mut-probe.mjs",\n    "guards":' },
  ] },
  // Παραπομπή σε νόμο μέσα στον κώδικα, χωρίς εγγραφή στο μητρώο πηγών.
  'accounting-sources': { every: [
    { add: 'lib/core/__mut__.ts', content: "// Κατά το ν.9999/2020, το τεκμαρτό ποσοστό αλλάζει.\nexport const rate = 0.05\n" },
    // Πηγή που δεν την είδε ούτε άνθρωπος ούτε εργαλείο: `checkedAt` null χωρίς `toolReadAt`.
    { file: 'data/accounting-sources.json', from: '    "checkedAt": null,\n    "toolReadAt": "2026-11-12",', to: '    "checkedAt": null,' },
    // Ανάγνωση εργαλείου πάνω από 12 μηνών, χωρίς ανθρώπινο έλεγχο.
    { file: 'data/accounting-sources.json', from: '    "checkedAt": null,\n    "toolReadAt": "2026-11-12",', to: '    "checkedAt": null,\n    "toolReadAt": "2025-10-01",' },
  ] },
  'landing-theme': { file: 'app/LandingStyles.tsx', from: '          --bg-base: var(--mkt-bg-base);', to: '          --bg-base: #101418;' },
  // Διαδρομή που παρακάμπτει τη θύρα και μιλά κατευθείαν στον πάροχο.
  // Η ΔΙΑΔΡΟΜΗ ΤΟΥ ΤΑΜΕΙΟΥ ΞΑΝΑΡΩΤΑ ΜΟΝΟ ΤΟΝ ΕΜΠΟΡΟ: ακριβώς το σφάλμα της
  // 20/10/2026, ζωντανό κλειδί με ανώνυμο πωλητή.
  'checkout-gate': { file: 'app/api/billing/checkout/flow.ts', from: 'const gate = checkoutState(env, IDENTITY, mor);', to: 'const gate = { live: mor.isLive(env), closedBy: null };' },
  'merchant-seam': { add: 'app/api/__mut__/route.ts', content: "import { creemPort } from '@/lib/billing/merchant/creem'\nexport const GET = () => Response.json({ live: creemPort.isLive(process.env) })\n" },
  // Νέα οθόνη ταυτοποίησης με επικεφαλίδα και καμία έξοδο: το αδιέξοδο που
  // εμφανίστηκε τέσσερις φορές.
  // Από 10/12/2026 η έξοδος των οθονών ταυτοποίησης είναι η λέξη PROPERWISE της
  // κοινής κεφαλίδας (AuthNav). Το σφάλμα είναι λοιπόν μια οθόνη χωρίς BackLink
  // ΚΑΙ μια κεφαλίδα χωρίς σύνδεσμο προς την αρχική. Το σφάλμα που πιάνεται: η λέξη
  // γίνεται σκέτο κείμενο, οπότε οι οθόνες χωρίς BackLink μένουν χωρίς δρόμο έξω.
  // (Μια νέα σελίδα μέσα στο app/login/ δεν είναι πια σφάλμα: έχει την κεφαλίδα.)
  'way-out': { every: [
    { file: 'app/HomeNav.tsx', from: `<Link href={locale === 'en' ? '/en' : '/'} className="hn-word" aria-label={t.home}><BrandLogo variant="word" /></Link>`, to: '<span className="hn-word"><BrandLogo variant="word" /></span>' },
  ] },
  // Ακριβώς ό,τι έριχνε το CI: το πλαστό αντικείμενο στη θέση του κατασκευαστή.
  'global-clobber': { add: 'lib/core/__mut__.ts', content: "export const stub = () => { (globalThis as unknown as Record<string, unknown>).URL = { createObjectURL: () => 'blob:x' } }\n" },
  // Η πληρωμένη διαδρομή που ξεχνά την πύλη πακέτου: ο έλεγχος του server
  // αντικαθίσταται από «πάντα ανοιχτό». Ο φύλακας πρέπει να το πιάσει.
  'server-entitlements': { file: 'app/api/investment/route.ts', from: "await requireFeature('investment_analysis')", to: "await Promise.resolve({ ok: true, plan: 'agency', userId: 'x' })" },
  // Δύο κανόνες, δύο αποδείξεις. Η συμβουλή που έμεινε γραμμένη με το χέρι
  // τέσσερις μήνες μετά το κλείσιμο, σε νέα οθόνη· και το σήμα «50% άτοκο» του
  // συμβούλου με τον έλεγχο κατάστασης βγαλμένο, στο ίδιο του το αρχείο.
  'spiti-closed': { every: [
    { add: 'app/__mut_spiti__.tsx', content: tsx('    <p>Για πρώτη κατοικία, το «Σπίτι μου ΙΙ» μειώνει δραστικά το κόστος (50% άτοκο).</p>') },
    { file: 'app/dashboard/components/loan/LoanAdvisor.tsx', from: 'badges={spitiMouOpen(today) ? <span', to: 'badges={true ? <span' },
    // Και το ΙΙΙ (18/10/2026): όφελος για πρόγραμμα χωρίς ΚΥΑ, με τις τρεις
    // γραφές του ονόματος. Η τελευταία κρύβεται πίσω από τον έλεγχο του ΙΙ,
    // που λέει αν δέχεται αιτήσεις το ΙΙ, όχι το ΙΙΙ.
    { add: 'app/__mut_spiti__.tsx', content: tsx('    <p>Το «Σπίτι μου ΙΙΙ» θα δίνει το μισό δάνειο άτοκο.</p>') },
    { add: 'app/__mut_spiti__.tsx', content: tsx('    <p>Σπίτι μου 3: επιδότηση επιτοκίου για νέους έως 55 ετών.</p>') },
    { add: 'lib/__mut_spiti__.ts', content: "import { spitiMouOpen } from '@/lib/loans/recommend'\nexport const probe = (d: string) => spitiMouOpen(d) ? '' : 'Σπίτι μου III: 50% άτοκο'\n" },
  ] },
  // Τρεις κανόνες, τρεις αποδείξεις. Επισκέπτης γραμμένος χωρίς αποδοχή της
  // σύμβασης επεξεργασίας: ακριβώς η τρύπα στο save() των Πελατών και στην
  // καταχώρηση από τη Νόα (08/10/2026). Και οι άλλες δύο πόρτες: ενοικιαστής
  // από το lib/data/tenants και σύνδεσμος προ-άφιξης από το lib/data/checkinLink.
  'dpa-third-party': { every: [
    { add: 'app/__mut_dpa__.tsx', content: "export async function probe(supabase: any) {\n  await supabase.from('clients').insert({ full_name: 'x' })\n}\n" },
    { add: 'app/__mut_dpa__.tsx', content: "import * as t from '@/lib/data/tenants'\nexport async function probe(supabase: any) {\n  await t.addReturning(supabase, 'p', 'u', {})\n}\n" },
    { add: 'app/__mut_dpa__.tsx', content: "import * as ck from '@/lib/data/checkinLink'\nexport async function probe(supabase: any) {\n  await ck.issue(supabase, 'u', 'c', null, new Date())\n}\n" },
    // Οι επαφές (συνεργάτες στους Όρους): από το store και κατευθείαν στον πίνακα.
    { add: 'app/__mut_dpa__.tsx', content: "import * as c from '@/lib/data/contacts'\nexport async function probe(supabase: any) {\n  await c.add(supabase, 'p', 'u', { full_name: 'x', phone: '6900000000' })\n}\n" },
    { add: 'app/__mut_dpa__.tsx', content: "export async function probe(supabase: any) {\n  await supabase.from('contacts').insert({ full_name: 'x' })\n}\n" },
    // Το registerContact της Νόας: εγγραφή χωρίς έλεγχο, λίγες γραμμές κάτω από
    // το `ensureDpa(` ΑΛΛΗΣ συνάρτησης. Μέσα στις 40 γραμμές, έξω από τη συνάρτησή της.
    { add: 'app/__mut_dpa__.tsx', content: "import { ensureDpa } from '@/lib/legal/dpa'\nimport { addReturningId } from '@/lib/data/contacts'\nexport function useProbe(supabase: any) {\n  const gated = async () => {\n    if (!(await ensureDpa(supabase))) return\n  }\n  const register = async (name: string) => {\n    await addReturningId(supabase, 'p', 'u', { full_name: name })\n  }\n  return { gated, register }\n}\n" },
  ] },

  // Η περιγραφή της εγγραφής ξαναπαίρνει την πρόταση της χρέωσης: ακριβώς οι 220
  // χαρακτήρες του ελέγχου της 27/10/2026, κομμένοι στη μέση στη σελίδα
  // αποτελεσμάτων. Και το αντίθετο άκρο: περιγραφή μιας λέξης στο /trust.
  'meta-description': { every: [
    { file: 'app/signup/layout.tsx', from: '${signupTrialLine(PLANS[TRIAL_PLAN].name, TRIAL_SCANS_PER_MONTH)}`,', to: '${signupTrialLine(PLANS[TRIAL_PLAN].name, TRIAL_SCANS_PER_MONTH)} ${billingWords().firstCharge}`,' },
    { file: 'app/trust/page.tsx', from: "const DESC = 'Ποιοι είμαστε, πού φυλάσσονται", to: "const DESC = 'Ποιοι είμαστε.' || 'Ποιοι είμαστε, πού φυλάσσονται" },
  ] },

  // Τα δύο λάθη της 30/12/2026: ο τίτλος του φόρου ενοικίων στα 622px και μια περιγραφή που
  // περνά τους 160 χαρακτήρες αλλά όχι τα 920px. Και το σήμα που μετρούσε χαρακτήρες.
  'serp-width': { every: [
    { file: 'app/ypologismos-forou-enoikion/seo.ts', from: '`Υπολογισμός φόρου ενοικίων ${year}: κλίμακα και παράδειγμα`', to: '`Υπολογισμός φόρου ενοικίων ${year} με κλίμακα: άμεσα, χωρίς εγγραφή`' },
    { file: 'app/kathari-apodosi/page.tsx', from: 'με το δικό σου κλιμάκιο.', to: 'με το κλιμάκιό σου. Χωρίς εγγραφή.' },
    { file: 'app/publicMetadata.ts', from: 'serpPx(branded, 20) > TITLE_MAX_PX', to: 'branded.length > 65' },
  ] },

  // Αριθμός και μονάδα με απλό κενό: ακριβώς το «…τις πρώτες 30 / ημέρες.» της
  // 29/10/2026. Και οι δύο κανόνες ζύγισης του globals.css, ο καθένας χωριστά·
  // και η επιστροφή τους στο shorthand `text-wrap`, που έσπαγε τα ποσά.
  'text-glue': { every: [
    // η πρόζα δεν περνά πια από το `bindShortWords`
    { file: 'components/Hyphen.tsx', from: 'bindRefs(bindShortWords(node))', to: 'bindRefs(node)' },
    // λείπει μικρή λέξη από τη λίστα
    { file: 'lib/core/hyphenate.ts', from: "  'και', 'σε', 'στο',", to: "  'σε', 'στο'," },
    { add: 'components/__mut__.tsx', content: tsx('    <p>Δωρεάν τις πρώτες {30} ημέρες, σε 80 τ.μ.</p>') },
    { file: 'app/globals.css', from: ':where([class*="-title"], [class*="-label"]', to: ':where([class*="-titlos"], [class*="-label"]' },
    { file: 'app/globals.css', from: 'legend, figcaption, a, button) { text-wrap-style: balance; }', to: 'legend, figcaption, a, button) { text-wrap: balance; }' },
    { file: 'app/globals.css', from: ', .lg-lede > p)) { text-wrap-style: pretty; }', to: ', .lg-lede > p)) { text-wrap: pretty; }' },
    // η κληρονομιά ζύγισης για ό,τι δεν έχει κλάση ούτε <p>
    { file: 'app/globals.css', from: ':where(body) { text-wrap-style: pretty; }', to: '' },
    { file: 'app/globals.css', from: ':where(.app-content) { text-wrap-style: balance; }', to: ':where(.app-content) { text-wrap-style: auto; }' },
    { file: 'app/globals.css', from: ':where(.app-content [data-ts="j"]) { text-wrap-style: pretty; }', to: '' },
    // τα πεδία κληρονομούν ξανά τη ζύγιση
    { file: 'app/globals.css', from: ':where(.app-content) :where(textarea, [contenteditable], input, select) { text-wrap-style: auto; }', to: '' },
    // ο στοιχειοθέτης της εφαρμογής δεν δένει πια τις μικρές λέξεις
    { file: 'lib/ui/typeset.ts', from: 'bindRefs(bindShortWords(raw.', to: 'bindRefs((raw.' },
  ] },

  // Ακριβώς το #455: σελίδα με κλειδί στη διαδρομή και φάκελος που λείπει από
  // το SECRET_PATH. Και τα δύο σκέλη: το `plirosa` σβήνεται από τη λίστα· μια
  // νέα σελίδα [token] μπαίνει κάτω από δημόσιο φάκελο.
  'secret-path-analytics': { every: [
    { file: 'lib/analytics/pageUrl.ts', from: '|epivevaiosi-email|plirosa|doro|auth)', to: '|epivevaiosi-email|doro|auth)' },
    { add: 'app/odigos/[token]/page.tsx', content: tsx('    <p>κλειδί</p>') },
  ] },

  // ══ Η ΑΓΓΛΙΚΗ ΒΙΤΡΙΝΑ (02.11.2026) ════════════════════════════════════════
  // Αγγλική σελίδα που μπήκε στο app/en/ χωρίς γραμμή στο PAGE_PAIRS: ακριβώς
  // η μισή σελίδα, χωρίς hreflang και με επιλογέα που γυρίζει στην αρχική.
  // Και ζεύγος στον χάρτη χωρίς τη σελίδα του: σύνδεσμος σε 404. Και αγγλική
  // σελίδα ως δική της διαδρομή ή έξω από τον κατάλογο του app/en/[[...slug]].
  'i18n-pairs': { every: [
    { add: 'app/en/mut-orphan/view.tsx', content: tsx('    <p>Orphan</p>') },
    { add: 'app/en/mut-orphan/page.tsx', content: tsx('    <p>Orphan</p>') },
    { file: 'app/en/[[...slug]]/page.tsx', from: "  ['/en/tools', { view: tools }],\n", to: '' },
    { file: 'lib/i18n/paths.ts', from: "['/ergaleia', '/en/tools'],", to: "['/ergaleia', '/en/tools'],\n  ['/logistes', '/en/accountants']," },
  ] },
  // Το κουμπί «Start free» δίπλα σε τιμή, ένα ελληνικό «ή» μέσα σε αγγλική
  // φράση τιμής και η Νόα με φύλο: τα τρία λάθη που ο φύλακας υπάρχει να κόβει.
  // Ο υπολογιστής ΕΝΦΙΑ ξαναεισάγει το αγγλικό λεξικό του: κατεβαίνει πάλι στο
  // /ypologismos-enfia (+9,7 KB, 03.11.2026). Και component πελάτη με σχετική
  // διαδρομή προς το λεξικό, που δεν γράφει «@/».
  'en-client': { every: [
    { file: 'app/ypologismos-enfia/EnfiaCalculator.tsx', from: "import { SPEC } from './spec';", to: "import { SPEC } from './spec';\nimport { ENFIA_EN } from '@/lib/i18n/en/tools/enfia';" },
    { add: 'components/__mut__.tsx', content: "'use client';\nimport { RENT_EN } from '../lib/i18n/en/tools/rent';\n" + tsx('    <p>{RENT_EN.year}</p>') },
  ] },
  'en-copy': { every: [
    { add: 'lib/i18n/en/__mut__.ts', content: "export const cta = { label: 'Start free', price: '€0/month' }\n" },
    { add: 'lib/i18n/en/__mut__.ts', content: "export const per = (a: string) => `ή ${a} a year`\n" },
    { add: 'lib/i18n/en/__mut__.ts', content: "export const noa = 'Noa reads your bills and she answers in Greek.'\n" },
  ] },

  // ══ Η ΔΙΑΡΡΟΗ ΤΗΣ ΔΟΚΙΜΗΣ ΕΠΑΝΑΦΟΡΑΣ (11/11/2026) ═══════════════════════════
  // Ακριβώς το #521: Postgres ως `services:`, που το GitHub τυπώνει το log του.
  // Και κάθε τείχος χωριστά, μαζί με κάθε παράκαμψη που βρήκε η αξιολόγηση του
  // #538: άλλη εικόνα ή γραφή YAML, άλλος τρόπος εκκίνησης container, stderr
  // που ενώνεται σε σωλήνα ή τυπώνεται αργότερα, psql πίσω από `bash -c` ή
  // μεταβλητή, xtrace σε κάθε γραφή, σενάριο που καλεί μια ροή.
  'backup-logs': { every: [
    { add: MUT_WF, content: "name: m\non: workflow_dispatch\njobs:\n  drill:\n    runs-on: ubuntu-latest\n    services:\n      postgres:\n        image: postgres:17.6\n    steps:\n      - run: echo\n" },
    { add: MUT_WF, content: "name: m\non: workflow_dispatch\njobs:\n  d:\n    runs-on: ubuntu-latest\n    env:\n      K: ${{ secrets.K }}\n    services:\n      db:\n        image: ${{ vars.DB_IMAGE }}\n    steps:\n      - run: echo\n" },
    { add: MUT_WF, content: "name: m\non: workflow_dispatch\njobs: {d: {runs-on: ubuntu-latest, services: {db: {image: 'postgres:17'}}, steps: [{run: echo}]}}\n" },
    { file: '.github/workflows/backup-restore-drill.yml', from: 'docker run -d --name drill-pg --log-driver none --network none', to: 'docker run -d --name drill-pg --network none' },
    { file: '.github/workflows/backup-restore-drill.yml', from: '-c log_min_error_statement=panic -c log_min_messages=panic', to: '-c log_min_messages=panic' },
    { add: MUT_WF, content: wfRun('docker container run -d --name x redis:7 >/dev/null 2>&1') },
    { add: MUT_WF, content: wfRun('docker create --name x redis:7 >/dev/null') },
    { add: MUT_WF, content: wfRun('docker start x >/dev/null') },
    { add: MUT_WF, content: wfRun('docker compose -f db.yml up -d') },
    { add: MUT_WF, content: wfRun('docker-compose up -d') },
    { add: MUT_WF, content: wfRun('supabase start') },
    { file: '.github/workflows/backup-restore-drill.yml', from: 'pg -d drill -v ON_ERROR_STOP=1 -f - < scripts/db/platform-stub.sql >/dev/null 2>&1', to: 'pg -d drill -v ON_ERROR_STOP=1 -f - < scripts/db/platform-stub.sql' },
    { add: MUT_WF, content: wfRun('pg_dump -f dump.sql') },
    { add: MUT_WF, content: wfRun('psql -f data.sql >/dev/null 2>&1 | tee psql.log') },
    { add: MUT_WF, content: wfRun('psql -f data.sql 2>&1 >/dev/null | sed 1q') },
    { add: MUT_WF, content: wfRun('psql -f data.sql >/dev/null 2>psql.err || true\ntail -5 psql.err') },
    { add: MUT_WF, content: wfRun('psql -f data.sql >/dev/null 2>psql.err || cat psql.err') },
    { add: MUT_WF, content: wfRun("bash -c 'psql -f data.sql'") },
    { add: MUT_WF, content: wfRun('PSQL="psql -h localhost -q"\n$PSQL -f data.sql >/dev/null') },
    { add: MUT_WF, content: wfRun('out=$(psql -f data.sql 2>&1) || true\necho "$out"') },
    { add: MUT_WF, content: wfRun('n="$(psql -tAc \'select 1\')"') },
    { add: MUT_WF, content: wfRun('set -o errexit -o xtrace') },
    { add: MUT_WF, content: wfRun('set -o pipefail; set -eo xtrace') },
    { add: 'scripts/backup/__mut__.sh', content: '#!/usr/bin/env bash\nset -euxo pipefail\necho ok\n' },
    // Αξιολόγηση του #538 στο d793fa5: stderr σε αρχείο ή μεταβλητή, stdout σε
    // αρχείο που ξαναδιαβάζεται, μεταβλητή που τυπώνεται με άλλους τρόπους,
    // eval / node -e / python -c, services με μόνο GITHUB_TOKEN και εικόνα ${{ }},
    // synthetic-db κάτω από τη 10η γραμμή, με PG* ή καλούμενο με secret, allow
    // πάνω σε πραγματική βάση.
    { add: MUT_WF, content: wfRun('psql -f d.sql >/dev/null 2>psql.err\nsed -n 1p psql.err') },
    { add: MUT_WF, content: wfRun('err=$(psql -f d.sql 2>&1 >/dev/null) || true') },
    { add: MUT_WF, content: wfRun("psql -tAc 'select email from t' >out.txt 2>/dev/null\ncat out.txt") },
    { add: MUT_WF, content: wfRun("psql -tAc 'select email from t' >out.txt 2>/dev/null\njq -R . out.txt") },
    { add: MUT_WF, content: wfRun("n=$(psql -tAc 'select email from t' 2>/dev/null)\ncat <<<\"$n\"") },
    { add: MUT_WF, content: wfRun("n=$(psql -tAc 'select email from t' 2>/dev/null)\necho \"::notice::$n\"") },
    { add: MUT_WF, content: wfRun("n=$(psql -tAc 'select email from t' 2>/dev/null)\necho \"$n\" >> \"$GITHUB_STEP_SUMMARY\"") },
    { add: MUT_WF, content: wfRun("n=$(psql -tAc 'select email from t' 2>/dev/null)\necho \"$n\" >&2") },
    { add: MUT_WF, content: wfRun('eval "psql -f d.sql"') },
    { add: MUT_WF, content: wfRun("node -e \"require('child_process').execSync('psql -f d.sql', { stdio: 'inherit' })\"") },
    { add: MUT_WF, content: wfRun("python3 -c \"import os; os.system('pg_dump -f x.sql')\"") },
    { add: MUT_WF, content: "name: m\non: workflow_dispatch\njobs:\n  d:\n    runs-on: ubuntu-latest\n    env:\n      GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}\n    services:\n      db:\n        image: ${{ vars.DB_IMAGE }}\n    steps:\n      - run: echo\n" },
    { add: MUT_WF, content: "name: m\non: workflow_dispatch\njobs:\n  d:\n    runs-on: ubuntu-latest\n    env:\n      PW: ${{ secrets.DB_PASSWORD }}\n    services:\n      cache:\n        image: redis:7\n    steps:\n      - run: echo\n" },
    { add: MUT_WF, content: wfRun('# log-guard: allow — δοκιμή\npsql "$DATABASE_URL" -f d.sql') },
    { file: 'scripts/db-replay.sh', from: '#!/usr/bin/env bash\n# log-guard: synthetic-db', to: '#!/usr/bin/env bash\n#\n#\n#\n#\n#\n#\n#\n#\n#\n#\n# log-guard: synthetic-db' },
    { file: 'scripts/db-replay.sh', from: 'PSQL="psql -h $WORK -U postgres', to: 'export PGHOST="$WORK"\nPSQL="psql -h $WORK -U postgres' },
    { file: '.github/workflows/ci.yml', from: '        run: bash scripts/db-replay.sh', to: '        env:\n          DB_PW: ${{ secrets.DB_PASSWORD }}\n        run: bash scripts/db-replay.sh' },
    // Το db push της παραγωγής χωρίς quiet-db: `DETAIL: Key (…)=(…)` στο log.
    { file: '.github/workflows/supabase-deploy.yml', from: 'run: bash scripts/ci/quiet-db.sh "supabase db push" -- supabase db push --remote --yes --include-all', to: 'run: supabase db push --remote --yes --include-all' },
    { file: '.github/workflows/supabase-deploy.yml', from: 'listing="$(bash scripts/ci/quiet-db.sh "migration list" --stdout -- supabase migration list --remote)"', to: 'listing="$(supabase migration list --remote)"' },
    { file: '.github/workflows/db-backup.yml', from: 'bash scripts/ci/quiet-db.sh "dump δεδομένων" -- supabase db dump', to: 'supabase db dump' },
    { add: MUT_WF, content: wfRun('supabase db push --remote --yes >/dev/null 2>&1 | tee push.log') },
    { add: MUT_WF, content: wfRun("supabase db query 'select email from t' >out.txt 2>/dev/null\ncat out.txt") },
    // Η εξαίρεση του quiet-db καλύπτει μόνο την τυλιγμένη εντολή, όχι τη γραμμή.
    { add: MUT_WF, content: wfRun('bash scripts/ci/quiet-db.sh "push" -- supabase db push --remote --yes; supabase db push --remote --yes') },
    { add: MUT_WF, content: wfRun('bash scripts/ci/quiet-db.sh "push" -- supabase link && supabase db query "select 1"') },
    { add: MUT_WF, content: wfRun('x="$(bash scripts/ci/quiet-db.sh "push" --stdout -- supabase db push --remote)"') },
    { file: 'scripts/db-replay.sh', from: 'PSQL="psql -h $WORK -U postgres', to: 'PSQL="psql $DATABASE_URL -h $WORK -U postgres' },
    { file: 'scripts/backup/vault.mjs', from: "import { pathToFileURL } from 'node:url'\n", to: "import { pathToFileURL } from 'node:url'\nimport { spawnSync } from 'node:child_process'\nexport const probe = () => spawnSync('pg_dump --data-only', { shell: true })\n" },
  ] },
  // Οι δόσεις του φόρου εισοδήματος παραπέμπονταν στην παρ. 4 του άρθρου 67 ΚΦΕ (13/11/2026).
  'kfe67-instalments': { every: [
    { file: 'lib/home/forecast12.ts', from: 'ΚΦΕ άρθρο 67 παρ. 6,\n', to: 'ΚΦΕ άρθρο 67 παρ. 4,\n' },
    { file: 'data/accounting-sources.json', from: '(ΚΦΕ άρθρο 67 παρ. 6, τρίτο εδάφιο)', to: '(ΚΦΕ άρθρο 67 παρ. 4 περ. α΄)' },
    { file: 'data/accounting-sources.json', from: 'αντικατέστησε το τρίτο εδάφιο της παρ. 6 του άρθρου 67 ΚΦΕ', to: 'αντικατέστησε την περ. α΄ της παρ. 4 του άρθρου 67 ΚΦΕ' },
    { file: 'app/dashboard/components/assistantPersona.ts', from: '(ΚΦΕ άρθρο 67 §6, όπως', to: '(ΚΦΕ άρθρο 67 §4α, όπως' },
    { add: 'docs/__mut_kfe67__.md', content: 'Income tax is paid in eight monthly instalments (Income Tax Code, Article 67(4)).\n' },
  ] },
  // Διαβάθμιση έξω από τα σημάδια των γραφημάτων (εξαίρεση ιδιοκτήτη 14/12/2026:
  // μόνο μέσα στα charts/marks.ts και charts/fills.tsx). Τέσσερα σημεία που πρέπει
  // να κοκκινίσουν: κουμπί με διαβάθμιση μέσα στον φάκελο charts/, νέο component
  // με διαβαθμισμένο κουμπί, γράφημα που ξαναγράφει δική του <linearGradient>
  // αντί για το charts/fills, και κανόνας στο globals.css.
  'chart-svg': { every: [
    // Νέο γράφημα γραμμής, ζωγραφισμένο στο χέρι μέσα σε οθόνη.
    { add: 'app/dashboard/components/__mut_chart__.tsx', content: tsx("    <svg viewBox={`0 0 ${320} ${180}`}><path d={`M0 ${10} L320 ${90}`} /></svg>") },
    // Στοιχείο που απλώνεται σε δύο γραμμές, με συντεταγμένη από έκφραση.
    { add: 'components/__mut_chart__.tsx', content: tsx("    <svg width=\"10\" height=\"10\"><circle\n      cx={4 * 2} cy={5} r=\"2\" /></svg>") },
    // Διαδρομή από συνάρτηση, σε δημόσια σελίδα.
    { add: 'app/__mut_chart__.tsx', content: tsx("    <svg width=\"10\" height=\"10\"><path d={line([1, 2, 3])} /></svg>") },
  ] },
  // Το αίτημα που δεν έφευγε ποτέ: σκέτο `void` (αυτούσιο το περιστατικό), σκέτη
  // πρόταση σε πολλές γραμμές, και `void` μέσα σε συνάρτηση βέλους.
  // Η Επισκόπηση ακούει πίνακα που η βάση δεν δημοσιεύει: όλο το κανάλι απορρίπτεται (30/12/2026).
  'realtime-tables': { file: 'app/dashboard/components/OverviewTab.tsx', from: "table:'rent_payments',", to: "table:'bank_transactions'," },
  'lazy-query': { every: [
    { file: 'app/accountant/[token]/page.tsx', from: "{ p_owner: ownerId }).then(() => {});", to: "{ p_owner: ownerId });" },
    { add: 'lib/data/__mut_lazy__.ts', content: "export function mut(db: { from: (t: string) => { delete: () => { eq: (a: string, b: string) => unknown } } }) {\n  db\n    .from('bills')\n    .delete()\n    .eq('id', 'x')\n}\n" },
    { add: 'components/__mut_lazy__.tsx', content: "export const mut = (db: { rpc: (n: string) => unknown }) => () => void db.rpc('x')\n" },
  ] },
  'gradients': { every: [
    // Μέσα στον φάκελο των γραφημάτων, αλλά όχι σημάδι: η εξαίρεση είναι δύο αρχεία, όχι φάκελος.
    { add: 'app/dashboard/components/charts/__mut_gradient__.tsx', content: tsx("    <button style={{ background: 'linear-gradient(180deg, var(--accent), var(--bg-surface))' }}>Δες τον μήνα</button>") },
    { add: 'components/__mut_gradient__.tsx', content: tsx("    <button style={{ background: 'linear-gradient(180deg, var(--accent), var(--bg-surface))' }}>Συνέχεια</button>") },
    { file: 'app/dashboard/components/charts/Line.tsx', from: '<AreaFill id={`${uid}-a`} color="var(--chart-accent)" />', to: '<linearGradient id={`${uid}-a`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--accent)" /></linearGradient>' },
    { file: 'app/globals.css', from: '[data-chart] {\n', to: '.po-mut-glow { background: radial-gradient(circle, var(--accent), transparent); }\n[data-chart] {\n' },
  ] },
}
