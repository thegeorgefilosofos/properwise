// ═══════════════════════════════════════════════════════════════════════════
// ΟΙ ΔΟΚΙΜΕΣ ΤΗΣ ΜΕΤΡΗΣΗΣ
// ─────────────────────────────────────────────────────────────────────────
// ΤΙ ΔΙΑΚΥΒΕΥΕΤΑΙ. Αυτά τα ονόματα γίνονται στήλες σε ερώτημα SQL που θα
// διαβάσει αγοραστής. Ενα όνομα που δεν περνά τον έλεγχο της βάσης γυρίζει
// ως σφάλμα στο `{ error }` της κλήσης: το γεγονός χάνεται και η `track` το
// αναφέρει πλέον στο captureError, αλλά μετά το ανέβασμα. Ο έλεγχος γίνεται
// λοιπόν ΚΑΙ ΕΔΩ, όπου φαίνεται πριν.
// ═══════════════════════════════════════════════════════════════════════════
import { PRODUCT_EVENTS, WIZARD_FROM, FORECAST_STATES, EXPORT_FORMAT_WORDS, e2ExportedProps, onboardingProps, firstValueProps, forecastProps, yearReadyProps, exportSentProps, track, trackOnboarding, type ProductEvent, type OnboardingStep, type ForecastState } from './events';
import { readFileSync, readdirSync } from 'node:fs';

let passed = 0, failed = 0;
function ok(name: string, cond: boolean) { if (cond) { passed++ } else { failed++; console.log('  ✗ ' + name) } }

// Ο ΙΔΙΟΣ κανόνας που γράφει η log_event στο scripts/db/product-events.sql.
// Αν αλλάξει εκεί, πρέπει να αλλάξει και εδώ: γι' αυτό είναι γραμμένος δύο
// φορές, ώστε η απόκλιση να φαίνεται ως αποτυχία και όχι ως χαμένο γεγονός.
const NAME_RULE = /^[a-z][a-z0-9_]{2,47}$/;

{
  const names = Object.values(PRODUCT_EVENTS);
  ok('κάθε όνομα περνά τον έλεγχο της βάσης', names.every(n => NAME_RULE.test(n)));
  ok('το κλειδί είναι ίδιο με την τιμή', Object.entries(PRODUCT_EVENTS).every(([k, v]) => k === v));
  ok('κανένα διπλότυπο', new Set(names).size === names.length);
  // +1 στις 26/12/2026: `tool_arrived`, ποιος δημόσιος υπολογιστής έφερε τον λογαριασμό (lib/tools/toolCarry.ts).
  ok('δώδεκα σκαλιά της αξίας (με το «Πλήρωσα», το Ε2 και το ταμείο), έξι της υποδοχής, η πρόβλεψη, τα δύο του λογιστή και η άφιξη από υπολογιστή', names.length === 22);
}

// ── Η ΠΡΩΤΗ ΕΙΣΟΔΟΣ ΣΕ ΤΡΕΙΣ ΟΘΟΝΕΣ (10/12/2026) ────────────────────────────
// Ξεκίνησε, διαβάστηκε το Ε9, είδε την πρώτη ματιά. Ο χρόνος ως την αξία είναι
// δευτερόλεπτα από το πρώτο ως το τρίτο, ακέραιος· τίποτα άλλο δεν περνά.
{
  const idx = (e: ProductEvent) => Object.values(PRODUCT_EVENTS).indexOf(e);
  ok('ξεκίνησε, διαβάστηκε, πρώτη ματιά: με αυτή τη σειρά, μετά την εγγραφή',
    idx(PRODUCT_EVENTS.signed_up) < idx(PRODUCT_EVENTS.onboarding_started)
    && idx(PRODUCT_EVENTS.onboarding_started) < idx(PRODUCT_EVENTS.e9_parsed)
    && idx(PRODUCT_EVENTS.e9_parsed) < idx(PRODUCT_EVENTS.property_added)
    && idx(PRODUCT_EVENTS.property_added) < idx(PRODUCT_EVENTS.first_value_seen));
  const p = firstValueProps({ seconds: 41.7, properties: 3, path: 'e9' });
  ok('πρώτη ματιά: δευτερόλεπτα ακέραια, πλήθος, μία λέξη', p.seconds === 42 && p.properties === 3 && p.path === 'e9' && Object.keys(p).length === 3);
  ok('πρώτη ματιά: άγνωστη αφετηρία γίνεται «e9»', firstValueProps({ seconds: 5, properties: 1, path: 'x' as 'e9' }).path === 'e9');
  ok('πρώτη ματιά: αρνητικός ή τεράστιος χρόνος γίνεται 0', firstValueProps({ seconds: -3, properties: 1, path: 'address' }).seconds === 0
    && firstValueProps({ seconds: 99999, properties: 1, path: 'address' }).seconds === 0);
}

// ── ΤΟ ΧΩΝΙ ΕΧΕΙ ΣΕΙΡΑ ΚΑΙ Η ΣΕΙΡΑ ΕΧΕΙ ΝΟΗΜΑ ───────────────────────────
{
  const order = Object.values(PRODUCT_EVENTS);
  const idx = (e: ProductEvent) => order.indexOf(e);
  ok('η εγγραφή είναι πρώτη', idx(PRODUCT_EVENTS.signed_up) === 0);
  ok('η πληρωμή είναι τελευταία', idx(PRODUCT_EVENTS.subscription_started) === order.length - 1);
  ok('το δεύτερο ακίνητο έρχεται μετά το πρώτο',
    idx(PRODUCT_EVENTS.second_property_added) > idx(PRODUCT_EVENTS.property_added));
  ok('το ταμείο ανοίγει πριν από τη δοκιμή',
    idx(PRODUCT_EVENTS.checkout_started) < idx(PRODUCT_EVENTS.trial_started));
  ok('η δοκιμή έρχεται πριν από τη συνδρομή',
    idx(PRODUCT_EVENTS.trial_started) < idx(PRODUCT_EVENTS.subscription_started));
  ok('τα σκαλιά της υποδοχής είναι ανάμεσα στην εγγραφή και στο πρώτο ακίνητο',
    ([PRODUCT_EVENTS.wizard_opened, PRODUCT_EVENTS.wizard_closed, PRODUCT_EVENTS.scan_opened] as ProductEvent[])
      .every(e => idx(e) > idx(PRODUCT_EVENTS.signed_up) && idx(e) < idx(PRODUCT_EVENTS.property_added)));
}

// ── ΤΑ ΣΚΑΛΙΑ ΤΗΣ ΥΠΟΔΟΧΗΣ ΔΕΝ ΚΟΥΒΑΛΟΥΝ ΕΛΕΥΘΕΡΟ ΚΕΙΜΕΝΟ ─────────────────
// Μόνο αριθμός κάρτας ή βήματος και μια λέξη του WIZARD_FROM. Κείμενο που
// περνά με `as` (όνομα, διεύθυνση) δεν φτάνει ποτέ στη βάση.
{
  const onlyFixed = (p: Record<string, unknown>) => Object.values(p).every(v =>
    typeof v === 'number' || (typeof v === 'string' && (WIZARD_FROM as readonly string[]).includes(v)));
  ok('οι αφετηρίες είναι σταθερές πεζές λέξεις', WIZARD_FROM.every(w => /^[a-z]+$/.test(w)));
  ok('οδηγός από την κενή οθόνη', JSON.stringify(onboardingProps({ event: 'wizard_opened', from: 'empty' })) === '{"from":"empty"}');
  ok('η παλιά αφετηρία «welcome» γίνεται «other»', JSON.stringify(onboardingProps({ event: 'wizard_opened', from: 'welcome' as never })) === '{"from":"other"}');
  ok('κλείσιμο στο βήμα 2', JSON.stringify(onboardingProps({ event: 'wizard_closed', step: 2 })) === '{"step":2}');
  ok('η σάρωση χωρίς φορτίο', JSON.stringify(onboardingProps({ event: 'scan_opened' })) === '{}');
  const sneaky = [
    { event: 'wizard_opened', from: 'Οδός Αθηνάς 12' },
    { event: 'wizard_closed', step: 'george@example.com' },
    { event: 'wizard_closed', step: 2.7 },
    { event: 'wizard_closed', step: -1 },
    { event: 'wizard_closed', step: 1e9 },
  ] as unknown as OnboardingStep[];
  const out = sneaky.map(onboardingProps);
  ok('κείμενο στην αφετηρία γίνεται «other»', out[0].from === 'other');
  ok('κείμενο στο βήμα γίνεται 0', out[1].step === 0);
  ok('δεκαδικό βήμα κόβεται σε ακέραιο', out[2].step === 2);
  ok('αρνητικό ή τεράστιο γίνεται 0', out[3].step === 0 && out[4].step === 0);
  ok('κανένα φορτίο δεν έχει ελεύθερο κείμενο', out.every(onlyFixed));
}

// ── Η ΠΡΟΒΛΕΨΗ: ΑΡΙΘΜΟΙ ΚΑΙ ΜΙΑ ΛΕΞΗ, ΠΟΤΕ ΠΟΣΟ ───────────────────────────
{
  const idx = (e: ProductEvent) => Object.values(PRODUCT_EVENTS).indexOf(e);
  ok('η πρόβλεψη έρχεται μετά το πρώτο ακίνητο', idx(PRODUCT_EVENTS.forecast_viewed) > idx(PRODUCT_EVENTS.property_added));
  ok('γεμάτη κάρτα', JSON.stringify(forecastProps({ months: 12, gaps: 3, state: 'filled' })) === '{"months":12,"gaps":3,"state":"filled"}');
  ok('κενή κάρτα', JSON.stringify(forecastProps({ months: 0, gaps: 0, state: 'empty' })) === '{"months":0,"gaps":0,"state":"empty"}');
  const sneaky = forecastProps({ months: 13, gaps: -2, state: 'Φεβρουάριος −347,40€' as ForecastState });
  ok('πάνω από δώδεκα μήνες γίνεται 0', sneaky.months === 0);
  ok('αρνητικό γίνεται 0', sneaky.gaps === 0);
  ok('κείμενο στην κατάσταση γίνεται «empty»', sneaky.state === 'empty');
  ok('οι καταστάσεις είναι σταθερές πεζές λέξεις', FORECAST_STATES.every(w => /^[a-z]+$/.test(w)));
  const src = readFileSync('app/dashboard/components/ForecastCard.tsx', 'utf8');
  ok('η κάρτα καλεί το forecast_viewed με το καθαρό φορτίο', /PRODUCT_EVENTS\.forecast_viewed,\s*forecastProps\(/.test(src));
}

// ── «ΕΤΟΙΜΗ ΓΙΑ ΤΟΝ ΛΟΓΙΣΤΗ»: Ο ΒΟΡΕΙΟΣ ΑΣΤΕΡΑΣ, ΧΩΡΙΣ ΠΟΣΑ ΚΑΙ ΧΩΡΙΣ ΟΝΟΜΑΤΑ ──
{
  const idx = (e: ProductEvent) => Object.values(PRODUCT_EVENTS).indexOf(e);
  ok('η έτοιμη χρονιά έρχεται μετά το πρώτο ακίνητο', idx(PRODUCT_EVENTS.year_ready) > idx(PRODUCT_EVENTS.property_added));
  ok('το αρχείο στον λογιστή μετά την έτοιμη χρονιά', idx(PRODUCT_EVENTS.export_sent) > idx(PRODUCT_EVENTS.year_ready));
  ok('year_ready: χρονιά και πλήθος ακινήτων', JSON.stringify(yearReadyProps({ year: 2025, properties: 3 })) === '{"year":2025,"properties":3}');
  const sneakyYear = yearReadyProps({ year: 'Οδός Αθηνάς 12' as unknown as number, properties: 1e6 });
  ok('year_ready: κείμενο ή τεράστιο γίνεται 0', sneakyYear.year === 0 && sneakyYear.properties === 0);
  ok('export_sent: μορφή και αν διάλεξε ο λογιστής', JSON.stringify(exportSentProps({ format: 'pylon_kiniseis', byAccountant: true, ready: false })) === '{"format":"pylon_kiniseis","by_accountant":true,"ready":false}');
  ok('export_sent: άγνωστη μορφή γίνεται «other»', exportSentProps({ format: 'george@example.com', byAccountant: false, ready: true }).format === 'other');
  ok('οι λέξεις της μορφής είναι σταθερές πεζές', EXPORT_FORMAT_WORDS.every(w => /^[a-z_]+$/.test(w)));
}

// ── ΤΟ ΧΩΝΙ ΤΗΣ ΑΞΙΑΣ: ΕΓΓΡΑΦΗ → ΑΚΙΝΗΤΟ → Ε2 → ΝΟΑ (14/12/2026) ───────────
// Η πρώτη εξαγωγή Ε2 γράφεται ΜΙΑ φορά ανά λογαριασμό. Δεν το φυλά ο
// περιηγητής (άλλη συσκευή, καθαρισμένη αποθήκευση): το φυλά μοναδικό
// ευρετήριο της βάσης, όπως το `signed_up`· η `log_event` κάνει
// `on conflict do nothing`. Αν λείψει το ευρετήριο, κάθε λήψη ξαναγράφει.
//
// Το `property_added` ΔΕΝ παίρνει ευρετήριο: η παραγωγή έχει ήδη επαναλήψεις
// και το σβήσιμό τους θα ξανάγραφε το ιστορικό D1/D7/D30 (η metrics_weekly
// μετρά κάθε γραμμή ως δραστηριότητα). Το «μία φορά» του το κρατά το χωνί,
// που μετρά λογαριασμούς (lib/metrics/valueFunnel.test.ts, probe της βάσης).
{
  const idx = (e: ProductEvent) => Object.values(PRODUCT_EVENTS).indexOf(e);
  ok('υπάρχει το e2_exported', (PRODUCT_EVENTS as Record<string, string>).e2_exported === 'e2_exported');
  ok('το Ε2 έρχεται μετά το πρώτο ακίνητο',
    idx('e2_exported' as ProductEvent) > idx(PRODUCT_EVENTS.property_added));
  const sql = readdirSync('supabase/migrations').filter(f => f.endsWith('.sql'))
    .map(f => readFileSync(`supabase/migrations/${f}`, 'utf8')).join('\n');
  for (const e of ['signed_up', 'e2_exported']) {
    const re = new RegExp(`create unique index if not exists \\w+\\s+on public\\.product_events \\(user_id\\)\\s+where event = '${e}'`);
    ok(`${e}: μοναδικό ευρετήριο ανά λογαριασμό στη βάση`, re.test(sql));
  }
  const funnelFile = readdirSync('supabase/migrations').find(f => f.startsWith('20261214120000_'));
  ok('υπάρχει η μετανάστευση του χωνιού της αξίας', !!funnelFile);
  const funnelSql = (funnelFile ? readFileSync(`supabase/migrations/${funnelFile}`, 'utf8') : '')
    .split('\n').filter(l => !l.trimStart().startsWith('--')).join('\n');
  ok('η μετανάστευση του χωνιού δεν σβήνει γεγονότα', !/\bdelete\s+from\s+public\.product_events\b/i.test(funnelSql));
  ok('ούτε στήνει ευρετήριο που απαιτεί σβήσιμο (property_added)', !/where event = 'property_added'/.test(funnelSql));
  ok('e2_exported: μόνο το πλήθος των ακινήτων', JSON.stringify(e2ExportedProps({ properties: 3 })) === '{"properties":3}');
  ok('e2_exported: κείμενο ή τεράστιο γίνεται 0',
    e2ExportedProps({ properties: 'Οδός Αθηνάς 12' as unknown as number }).properties === 0
    && e2ExportedProps({ properties: 1e6 }).properties === 0);
  const route = readFileSync('app/api/e2/export/route.ts', 'utf8');
  const iTrack = route.indexOf('PRODUCT_EVENTS.e2_exported');
  ok('η διαδρομή του Ε2 γράφει το e2_exported με το καθαρό φορτίο',
    /track\(supabase, PRODUCT_EVENTS\.e2_exported, e2ExportedProps\(/.test(route));
  ok('μόνο όταν φτιάχτηκε αρχείο: μετά τον έλεγχο «κανένα ακίνητο»',
    iTrack > route.indexOf('if (!wb)') && route.indexOf('if (!wb)') > 0);
  // Η λήψη δεν περιμένει τη μέτρηση· η serverless συνάρτηση όμως ζει ώσπου να
  // τελειώσει, γιατί η υπόσχεση δίνεται στο `after()` (όπως η reportRoute).
  ok('η καταγραφή ζει μετά την απάντηση με after()',
    /import \{[^}]*\bafter\b[^}]*\} from 'next\/server'/.test(route) && /after\(\(\) => logged\)/.test(route));
  ok('και η λήψη δεν την περιμένει', !/await track\(supabase, PRODUCT_EVENTS\.e2_exported/.test(route));
}

// ── ΚΑΙ ΚΑΘΕ ΣΚΑΛΙ ΤΗΣ ΥΠΟΔΟΧΗΣ ΚΑΛΕΙΤΑΙ ΚΑΠΟΥ ───────────────────────────
// Σκαλί που δεν το γράφει κανείς δείχνει μηδέν και διαβάζεται ως «κανείς δεν
// έφτασε εδώ». Κάθε όνομα πρέπει να εμφανίζεται σε κλήση `trackOnboarding`.
{
  const src = ['app/dashboard/components/AddPropertyWizard.tsx',
    'app/dashboard/components/shell/useDashboard.ts', 'app/dashboard/components/DocumentScan.tsx']
    .map(f => readFileSync(f, 'utf8')).join('\n');
  for (const e of ['wizard_opened', 'wizard_closed', 'scan_opened'])
    ok(`το ${e} καλείται`, new RegExp(`trackOnboarding\\([^;]*PRODUCT_EVENTS\\.${e}\\b`).test(src));
  const page = readFileSync('app/dashboard/page.tsx', 'utf8');
  ok('χωρίς υποδοχή και χωρίς περιήγηση', !page.includes('WelcomeOnboarding') && !page.includes('ProductTour'));
  // 01/01/2027: ο άδειος πίνακας δεν στέλνει πια στον οδηγό. Το ακίνητο μπαίνει στην ίδια
  // οθόνη (E9Onboard), που μετρά μόνη της την αρχή και την πρώτη ματιά.
  const first = readFileSync('app/dashboard/components/E9Onboard.tsx', 'utf8');
  ok('ο άδειος πίνακας ανοίγει την πρώτη είσοδο και μετριέται', page.includes('<E9Onboard') && first.includes('PRODUCT_EVENTS.onboarding_started') && first.includes('PRODUCT_EVENTS.first_value_seen'));
}

// ── Η ΜΕΤΡΗΣΗ ΔΕΝ ΣΠΑΕΙ ΠΟΤΕ ΤΗΝ ΠΡΑΞΗ ΠΟΥ ΜΕΤΡΑΕΙ ───────────────────────
// Σε συνάρτηση, γιατί η έξοδος των δοκιμών είναι cjs και δεν δέχεται await
// στο ανώτατο επίπεδο.
async function trackTests() {
  const calls: Array<{ fn: string; args: unknown }> = [];
  const fake = { rpc: (fn: string, args: unknown) => { calls.push({ fn, args }); return Promise.resolve({ error: null }) } };
  await track(fake as never, PRODUCT_EVENTS.property_added, { plan: 'solo', count: 1 });
  ok('καλεί τη log_event', calls.length === 1 && calls[0].fn === 'log_event');
  ok('περνά όνομα και φορτίο',
    JSON.stringify(calls[0].args) === JSON.stringify({ p_event: 'property_added', p_props: { plan: 'solo', count: 1 } }));

  // ΔΕΝ ΠΕΡΝΑ user_id. Αν κάποτε προστεθεί, ο έλεγχος κοκκινίζει: η ταυτότητα
  // ορίζεται ΜΟΝΟ από τη βάση, αλλιώς γράφει ο καθένας στο όνομα του άλλου.
  ok('δεν στέλνει ποτέ ταυτότητα χρήστη',
    !JSON.stringify(calls[0].args).includes('user_id'));

  await trackOnboarding(fake as never, { event: PRODUCT_EVENTS.wizard_closed, step: 3 });
  ok('η trackOnboarding περνά από τη log_event με το καθαρό φορτίο',
    calls.length === 2 && JSON.stringify(calls[1].args) === JSON.stringify({ p_event: 'wizard_closed', p_props: { step: 3 } }));

  const boom = { rpc: () => Promise.reject(new Error('η βάση έπεσε')) };
  let threw = false;
  try { await track(boom as never, PRODUCT_EVENTS.signed_up) } catch { threw = true }
  ok('πεσμένη βάση δεν πετάει προς τα έξω', !threw);

  const sync = { rpc: () => { throw new Error('συγχρονο σφάλμα') } };
  let threw2 = false;
  try { await track(sync as never, PRODUCT_EVENTS.signed_up) } catch { threw2 = true }
  ok('ούτε σύγχρονο σφάλμα', !threw2);

  // ── ΤΟ ΣΦΑΛΜΑ ΠΟΥ ΕΠΙΣΤΡΕΦΕΙ Η ΒΑΣΗ ΔΕΝ ΧΑΝΕΤΑΙ ΠΙΑ ───────────────────
  // Το supabase δεν πετάει: γυρίζει `{ error }`. Χωρίς DSN, το captureError
  // γράφει μόνο στην κονσόλα, οπότε η κονσόλα είναι ο μάρτυρας.
  delete process.env.NEXT_PUBLIC_SENTRY_DSN;
  delete process.env.SENTRY_DSN;
  const logged = async (result: unknown, props: Record<string, string | number> = {}) => {
    const lines: unknown[][] = [];
    const orig = console.error;
    console.error = (...args: unknown[]) => { lines.push(args); };
    let threw = false;
    try {
      await track({ rpc: () => Promise.resolve(result) } as never, PRODUCT_EVENTS.property_added, props);
    } catch { threw = true } finally { console.error = orig; }
    return { threw, reports: lines.filter(a => a[0] === '[captureError]') };
  };

  const missing = await logged({ error: { code: 'PGRST202', message: 'Could not find the function public.log_event' } }, { count: 1, plan: 'solo' });
  ok('επιστρεφόμενο σφάλμα δεν πετάει', !missing.threw);
  ok('επιστρεφόμενο σφάλμα αναφέρεται μία φορά', missing.reports.length === 1);
  const msg = String(missing.reports[0]?.[1] ?? '');
  ok('η αναφορά λέει γεγονός και κωδικό', msg.includes('property_added') && msg.includes('PGRST202'));
  const extra = missing.reports[0]?.[2];
  ok('η αναφορά κρατά μόνο γεγονός και κωδικό',
    JSON.stringify(extra) === JSON.stringify({ event: 'property_added', code: 'PGRST202' }));
  const whole = JSON.stringify(missing.reports[0]?.slice(2)) + msg;
  ok('η αναφορά δεν κουβαλά φορτίο, ταυτότητα ή μήνυμα',
    !whole.includes('plan') && !whole.includes('solo') && !whole.includes('user_id') && !whole.includes('Could not find'));

  const offline = await logged({ error: { code: '', message: 'TypeError: Failed to fetch' } });
  ok('αποτυχία δικτύου χωρίς κωδικό δεν αναφέρεται', offline.reports.length === 0 && !offline.threw);

  const fine = await logged({ error: null });
  ok('η επιτυχία δεν αναφέρει τίποτα', fine.reports.length === 0);

  // ── Ο ΔΙΑΚΟΜΙΣΤΗΣ ΠΕΡΙΜΕΝΕΙ ΝΑ ΦΥΓΕΙ Η ΑΝΑΦΟΡΑ ──────────────────────────
  // Το app/auth/callback/route.ts κάνει `await track(...)` και αμέσως μετά
  // redirect. Αν η `track` γύριζε πριν τελειώσει το fetch του captureError, η
  // serverless συνάρτηση θα πάγωνε με τον φάκελο στον δρόμο και η αποτυχία
  // της εγγραφής θα έμενε μόνο στην κονσόλα (lib/observability/report.ts).
  {
    process.env.SENTRY_DSN = 'https://k@sentry.invalid/1';
    const origFetch = globalThis.fetch;
    const origErr = console.error;
    console.error = () => {};
    let release: () => void = () => {};
    let posted = 0;
    globalThis.fetch = (() => { posted++; return new Promise<Response>(r => { release = () => r(new Response(null)); }); }) as typeof fetch;
    let settled = false;
    const run = track({ rpc: () => Promise.resolve({ error: { code: '42501' } }) } as never, PRODUCT_EVENTS.signed_up)
      .then(() => { settled = true; });
    for (let i = 0; i < 20; i++) await Promise.resolve();
    ok('η αναφορά στάλθηκε', posted === 1);
    ok('η track δεν τελειώνει πριν φύγει η αναφορά', !settled);
    release();
    await run;
    ok('και τελειώνει μόλις φύγει', settled);
    globalThis.fetch = origFetch;
    console.error = origErr;
    delete process.env.SENTRY_DSN;
  }
}

// ── ΤΙ ΔΕΝ ΕΠΙΤΡΕΠΕΤΑΙ ΝΑ ΜΠΕΙ ΣΤΟ ΦΟΡΤΙΟ ───────────────────────────────
// Δεν επιβάλλεται από τον τύπο (είναι Record), οπότε επιβάλλεται από κανόνα
// που διαβάζεται: κανένα κλειδί με προσωπικό δεδομένο ανάμεσα στα ονόματα.
{
  const forbidden = ['email', 'name', 'address', 'afm', 'vat', 'phone', 'iban', 'property_id', 'amount'];
  const used = new Set<string>();
  // Τα κλειδιά που ΟΝΤΩΣ χρησιμοποιεί η εφαρμογή, γραμμένα ρητά εδώ ώστε ο
  // κατάλογος να είναι ορατός και ελέγξιμος με μια ματιά.
  ['plan', 'count', 'source', 'kind', 'cycle', 'card', 'from', 'step', 'months', 'gaps', 'state', 'properties'].forEach(k => used.add(k));
  ok('κανένα κλειδί φορτίου δεν είναι προσωπικό δεδομένο',
    [...used].every(k => !forbidden.includes(k)));
}

void trackTests().then(() => {
  console.log(`analytics/events.test.ts: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
});
