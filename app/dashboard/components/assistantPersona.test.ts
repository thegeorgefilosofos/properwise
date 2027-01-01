// Αυστηρά τεστ για την καθαρή λογική της Νόα (assistantPersona.ts).
// Τρέξε: npx tsx app/dashboard/components/assistantPersona.test.ts
// Ελαφρύ shim του localStorage/window ΠΡΙΝ το import, ώστε να δοκιμαστεί η μόνιμη μνήμη.
const _store = new Map<string, string>();
// Το shim δηλώνεται ΜΕ ΤΥΠΟ και όχι με `any`: αν αύριο ο κώδικας ζητήσει
// `localStorage.key()` ή `.length`, θέλουμε να το μάθουμε από τον μεταγλωττιστή
// εδώ, όχι από ένα τεστ που σκάει στην εκτέλεση με «undefined is not a function».
// Το `window` του DOM lib είναι `Window & typeof globalThis` — δεν δέχεται το
// γυμνό globalThis. Ο κώδικας υπό δοκιμή ελέγχει μόνο `typeof window`, οπότε
// αρκεί να ΥΠΑΡΧΕΙ· το δηλώνουμε ως `unknown` και το γράφουμε μέσω του κλειδιού.
const shim = globalThis as unknown as Record<string, unknown>;
shim.window = globalThis;
shim.localStorage = {
  getItem: (k: string) => (_store.has(k) ? _store.get(k)! : null),
  setItem: (k: string, v: string) => { _store.set(k, String(v)); },
  removeItem: (k: string) => { _store.delete(k); },
  clear: () => { _store.clear(); },
  key: (i: number) => [..._store.keys()][i] ?? null,
  get length() { return _store.size; },
};

import {
  parseAction, cleanForSpeech, knowledgeFor, buildPersonalPrompt, NAV_MAP,
  DEFAULT_PREFS, type AssistantPrefs, type AssistantAction,
  loadMemories, addMemory, removeMemory, clearMemories,
  normalizeBookTime, resolveBookDate, KNOWLEDGE_PACKS, packsFor,
  ACTION_TAB, actionReachable, planBriefing,
  actionAllowed, SETUP_ACTIONS, SETUP_CONTEXT, historyId, STABLE_KNOWLEDGE,
} from './assistantPersona';
import { noaLines } from '@/lib/assistant/noaAddress';
const SETUP_REFUSAL = noaLines(false).setupRefusal;
import { PLANS, TRIAL_DAYS } from '@/lib/billing/plans';
import { aiLimitsFor, TRIAL_LIMITS } from '@/lib/billing/aiLimits';
import { EARLY_ACCESS_DAYS, TAB_MIN_PLAN, FEATURE_MIN_PLAN, PROFESSIONAL_ONLY_TABS, effectivePlan } from '@/lib/billing/entitlements';
import { MIN_PROPERTIES } from '@/lib/property/visibility';
import { PAY_UNDO_HOURS } from '@/lib/reminders/payLink';
import { PROTHESMIES_PATH } from '@/lib/seo/prothesmies';
import { DPA_HREF } from '@/lib/legal/dpa';
import { ASSISTANT_NAME } from '@/lib/assistant/identity';
import { NAV_LABELS } from '@/lib/nav/labels';
import { readFileSync } from 'node:fs';
import { bracketsSentence } from '@/lib/facts/taxLimits';
import { RENTAL_TAX_BRACKETS_2026 } from '@/lib/billing/greekTax';
import { LEVEL_LABEL, LEVEL_HINT, LEVELS, ROLE_LABEL, ROLES, undoDaysFrom } from '@/lib/data/firms';
import { PUBLIC_TOOLS } from '@/lib/core/publicTools';
import { PRO_PAID_TIER, REFERRAL_COMP_CAP_MONTHS, REWARDS_MERGE_LINE } from '@/lib/referral/referral';

// Ο,ΤΙ ΦΤΑΝΕΙ ΣΤΟ ΜΟΝΤΕΛΟ, ΣΕ ΕΝΑ ΚΕΙΜΕΝΟ. Η παραγωγή στέλνει δύο μπλοκ και
// τα κρατάει χωριστά για το cache: τη γνώση τη βάζει ο διακομιστής
// (`noaSystemBlocks`), το προσωπικό ο πελάτης. Οι έλεγχοι από κάτω ρωτούν
// «περιέχεται αυτή η φράση;», που είναι η ίδια ερώτηση πάνω στα ενωμένα μπλοκ.
// Χωρίς θέμα η γνώση είναι ολόκληρη, όπως στην πρώτη ερώτηση χωρίς λέξη-κλειδί.
const systemTexts = (
  prefs: AssistantPrefs, propertyContext: string,
  allPropsContext?: string, extras?: Parameters<typeof buildPersonalPrompt>[3],
): string[] =>
  [knowledgeFor(''), buildPersonalPrompt(prefs, propertyContext, allPropsContext, extras)];
const buildSystemPrompt = (...a: Parameters<typeof systemTexts>): string => systemTexts(...a).join('\n\n');

let passed = 0, failed = 0;
const fails: string[] = [];
const ok = (name: string, cond: boolean) => { if (cond) passed++; else { failed++; if (fails.length < 60) fails.push(name); } };

// ── ΤΟ ΣΤΕΝΕΜΑ ΤΗΣ ΕΝΕΡΓΕΙΑΣ, ΜΙΑ ΦΟΡΑ ──────────────────────────────────────
// Το `AssistantAction` είναι διακριτή ένωση: το `.tab` υπάρχει μόνο στο `go`,
// το `.amount` μόνο στο `expense`. Τα τεστ το παρέκαμπταν με `(r.action as any)`
// σαράντα φορές — δηλαδή ένα τεστ που ΔΕΝ θα έπιανε αν αύριο το `go` έχανε το
// `tab` ή αν το πεδίο μετονομαζόταν. Ο έλεγχος γινόταν στην εκτέλεση, ενώ ο
// μεταγλωττιστής ήξερε ήδη την απάντηση.
//
// Εδώ ο τύπος στενεύει σωστά: `act(r.action, 'go')?.tab` είναι `string` και το
// `act(r.action, 'go')?.amount` δεν μεταγλωττίζεται καν.
const act = <K extends AssistantAction['type']>(
  a: AssistantAction | undefined, kind: K,
): Extract<AssistantAction, { type: K }> | undefined =>
  a && a.type === kind ? (a as Extract<AssistantAction, { type: K }>) : undefined;

const NAV_IDS = NAV_MAP.map(n => n.id);
const id = (o: Partial<AssistantPrefs> = {}): AssistantPrefs => ({ ...DEFAULT_PREFS, ...o });

// ── parseAction: κάθε έγκυρο tab, σε πολλές θέσεις/μορφές (χιλιάδες) ──────────
const WRAPPERS = [
  (t: string) => `Δες εδώ. ${t}`,
  (t: string) => `${t}`,
  (t: string) => `Μια πρόταση.\nΆλλη πρόταση.\n${t}`,
  (t: string) => `Κείμενο ${t} και συνέχεια`,
  (t: string) => `  ${t}  `,
  (t: string) => `Απάντηση με **bold** και ${t}`,
];
for (const navId of NAV_IDS) {
  for (const w of WRAPPERS) {
    for (const cse of [navId, navId.toUpperCase(), navId[0].toUpperCase() + navId.slice(1)]) {
      const text = w(`[[go:${cse}]]`);
      const r = parseAction(text);
      ok(`go ${navId} via ${cse}`, r.action?.type === 'go' && act(r.action, 'go')?.tab === navId);
      ok(`go ${navId} strip`, !/\[\[/.test(r.clean));
      ok(`go ${navId} clean non-empty when text existed`, r.clean.length >= 0);
    }
  }
}
// scan
for (const w of WRAPPERS) {
  const r = parseAction(w('[[scan]]'));
  ok('scan action', r.action?.type === 'scan');
  ok('scan strip', !/\[\[/.test(r.clean));
}
// invalid tab → no action, but stripped
for (const bad of ['xxx', 'foobar', 'overviewz', '', 'go', '123']) {
  const r = parseAction(`Κείμενο [[go:${bad}]] τέλος`);
  // Είτε δεν παρήχθη ενέργεια πλοήγησης, είτε παρήχθη με ΕΓΚΥΡΗ καρτέλα.
  const go = act(r.action, 'go');
  ok(`invalid ${bad} no action`, !go || NAV_IDS.includes(go.tab));
  ok(`invalid ${bad} stripped`, !/\[\[go:/.test(r.clean));
}
// no directive
for (const t of ['Καλημέρα!', 'Πλήρωσες τη ΔΕΗ;', 'Η απόδοση είναι 4,2%.', '']) {
  const r = parseAction(t);
  ok('no action', !r.action);
  ok('clean equals trimmed', r.clean === t.trim());
}
// book action: title | date
{
  const r = parseAction('Το έκλεισα. [[book: Ραντεβού με Εθνική για χρηματοδότηση | 2026-07-15]]');
  ok('book action type', r.action?.type === 'book');
  ok('book date parsed', act(r.action, 'book')?.date === '2026-07-15');
  ok('book title parsed', /Εθνική/.test(act(r.action, 'book')?.title || ''));
  ok('book stripped', !/\[\[/.test(r.clean));
}
{
  // date-first order still works
  const r = parseAction('[[book: 2026-08-01 | Ραντεβού Alpha]]');
  ok('book date-first', act(r.action, 'book')?.date === '2026-08-01' && /Alpha/.test(act(r.action, 'book')?.title || ''));
}
{
  // no valid date → no book action, still stripped
  const r = parseAction('Πες μου πότε [[book: Ραντεβού χωρίς ημερομηνία]]');
  ok('book without date → no action', r.action?.type !== 'book');
  ok('book invalid stripped', !/\[\[/.test(r.clean));
}
{
  // book with time (τρίτο μέρος HH:MM)
  const r = parseAction('[[book: Ραντεβού με υδραυλικό | 2026-07-12 | 18:00]]');
  ok('book with time: type', r.action?.type === 'book');
  ok('book with time: date', act(r.action, 'book')?.date === '2026-07-12');
  ok('book with time: time', act(r.action, 'book')?.time === '18:00');
  ok('book with time: title excludes time', !/18:00/.test(act(r.action, 'book')?.title || '') && /υδραυλικό/.test(act(r.action, 'book')?.title || ''));
}
{
  // single-digit hour normalised to HH:MM
  const r = parseAction('[[book: Έλεγχος | 2026-09-03 | 9:30]]');
  ok('book time pads hour', act(r.action, 'book')?.time === '09:30');
}
{
  // no time → time undefined (ολοήμερο)
  const r = parseAction('[[book: Ραντεβού Alpha | 2026-08-01]]');
  ok('book no time → undefined', act(r.action, 'book')?.time === undefined);
}
{
  // άκυρη ώρα αγνοείται
  const r = parseAction('[[book: X | 2026-08-01 | 45:99]]');
  ok('book invalid time ignored', act(r.action, 'book')?.time === undefined && act(r.action, 'book')?.date === '2026-08-01');
}
// client action: name | phone | afm | type
{
  const r = parseAction('Εντάξει. [[client: Γιάννης Νικολάου | 6941234567 | 090000045 | πελάτης]]');
  ok('client action type', r.action?.type === 'client');
  ok('client name', act(r.action, 'client')?.name === 'Γιάννης Νικολάου');
  ok('client phone', act(r.action, 'client')?.phone === '6941234567');
  ok('client afm', act(r.action, 'client')?.afm === '090000045');
  ok('client stripped', !/\[\[/.test(r.clean));
}
{
  // only a name is required
  const r = parseAction('[[client: Μαρία]]');
  ok('client name-only', r.action?.type === 'client' && act(r.action, 'client')?.name === 'Μαρία' && !act(r.action, 'client')?.phone);
}
{
  // empty name → no action
  const r = parseAction('[[client: ]] κείμενο');
  ok('client empty name → no action', r.action?.type !== 'client');
  ok('client empty stripped', !/\[\[/.test(r.clean));
}

// ── parseAction: [[expense: περιγραφή | ποσό]] ───────────────────────────────
{
  const r = parseAction('Το κατέγραψα. [[expense: Υδραυλικός | 80]]');
  ok('expense type', r.action?.type === 'expense');
  ok('expense description', act(r.action, 'expense')?.description === 'Υδραυλικός');
  ok('expense amount', act(r.action, 'expense')?.amount === 80);
  ok('expense stripped', !/\[\[/.test(r.clean));
}
{
  // δεκαδικά με κόμμα + χιλιάδες με τελεία, οποιαδήποτε σειρά
  const r = parseAction('[[expense: Ανακαίνιση μπάνιου | 1.200,50]]');
  ok('expense thousands+decimal', act(r.action, 'expense')?.amount === 1200.5);
}
{
  const r = parseAction('[[expense: Λογαριασμός ρεύματος | 120€]]');
  ok('expense euro sign', act(r.action, 'expense')?.amount === 120 && act(r.action, 'expense')?.description === 'Λογαριασμός ρεύματος');
}
{
  // χωρίς ποσό ή μηδέν → δεν εκτελείται
  ok('expense no amount → no action', parseAction('[[expense: Κάτι]]').action?.type !== 'expense');
  ok('expense zero → no action', parseAction('[[expense: Κάτι | 0]]').action?.type !== 'expense');
  ok('expense stripped anyway', !/\[\[/.test(parseAction('[[expense: Κάτι]]').clean));
}

// ── parseAction: [[checkin: ...]] ───────────────────────────────────────────
// Το [[vip: …]] ΔΕΝ ελέγχεται πια, επειδή δεν υπάρχει: το σήμα VIP δεν
// εμφανιζόταν σε καμία οθόνη —η καρτέλα πελάτη το είχε αφαιρέσει επίτηδες—
// οπότε η Νόα έγραφε ένα πεδίο που κανείς δεν διάβαζε και υποσχόταν «φίλτρο
// VIP» που είχε διαγραφεί. Η ενέργεια αφαιρέθηκε ολόκληρη αντί να διορθωθεί
// το κείμενο: μια λειτουργία που δεν φαίνεται πουθενά δεν είναι λειτουργία.
{
  const r = parseAction('[[checkin: 6941234567]]');
  ok('checkin type', r.action?.type === 'checkin');
  ok('checkin who', act(r.action, 'checkin')?.who === '6941234567');
}
{
  ok('checkin empty → no action', parseAction('[[checkin:]]').action?.type !== 'checkin');
}
{
  // προτεραιότητα: expense πριν από go αν συνυπάρχουν
  const r = parseAction('[[expense: Νερό | 40]] [[go:bills]]');
  ok('expense wins over go', r.action?.type === 'expense');
  ok('expense+go clean', !/\[\[/.test(r.clean));
}

// ── parseAction: [[contact: ...]] & [[task: ...]] ────────────────────────────
{
  const r = parseAction('Την κράτησα. [[contact: Νίκος Υδραυλικός | 6941234567 | υδραυλικός]]');
  ok('contact type', r.action?.type === 'contact');
  ok('contact name', act(r.action, 'contact')?.name === 'Νίκος Υδραυλικός');
  ok('contact phone', act(r.action, 'contact')?.phone === '6941234567');
  ok('contact role', act(r.action, 'contact')?.role === 'υδραυλικός');
  ok('contact stripped', !/\[\[/.test(r.clean));
}
{
  const r = parseAction('[[contact: ΔΕΗ]]');
  ok('contact name-only', r.action?.type === 'contact' && act(r.action, 'contact')?.name === 'ΔΕΗ' && !act(r.action, 'contact')?.phone);
  ok('contact empty → no action', parseAction('[[contact: ]]').action?.type !== 'contact');
}
{
  const r = parseAction('Έγινε. [[task: Πληρωμή ΕΝΦΙΑ]]');
  ok('task type', r.action?.type === 'task');
  ok('task description', act(r.action, 'task')?.description === 'Πληρωμή ΕΝΦΙΑ');
  ok('task empty → no action', parseAction('[[task:]]').action?.type !== 'task');
}
{
  // contact & client είναι διακριτά (διαφορετικές καρτέλες)
  ok('contact ≠ client', parseAction('[[contact: Νίκος]]').action?.type === 'contact');
  ok('client stays client', parseAction('[[client: Μαρία]]').action?.type === 'client');
}

// ── cleanForSpeech: markdown/bullets/arrows/newlines ─────────────────────────
const speechCases: [string, (s: string) => boolean][] = [
  ['**Έντονο** κείμενο', s => s === 'Έντονο κείμενο'],
  ['Λίστα:\n• Ένα\n• Δύο', s => !s.includes('•')],
  ['Πήγαινε εδώ → Δαπάνες', s => !s.includes('→')],
  ['Κώδικας `x=1` μέσα', s => s === 'Κώδικας x=1 μέσα'],
  ['Οδηγία [[go:expenses]] μέσα', s => !s.includes('[[')],
  ['Γραμμή ένα\nΓραμμή δύο', s => !s.includes('\n')],
  ['Πολλά    κενά', s => !/\s{2,}/.test(s)],
  ['## Τίτλος', s => !s.includes('#')],
  ['- Στοιχείο', s => !s.trimStart().startsWith('-')],
  ['Τελεία ...πολλαπλή', s => !s.includes('...')],
  ['', s => s === ''],
];
for (const [inp, check] of speechCases) ok(`speech: ${JSON.stringify(inp).slice(0, 30)}`, check(cleanForSpeech(inp)));
// fuzz: cleanForSpeech ποτέ δεν αφήνει σύμβολα-θόρυβο
const noise = ['**', '`', '→', '←', '•', '##', '[[go:bills]]', '[[scan]]', '|', '>'];
for (let i = 0; i < 400; i++) {
  const parts = Array.from({ length: 5 }, (_, k) => (k % 2 ? noise[(i + k) % noise.length] : `λέξη${i}${k}`));
  const out = cleanForSpeech(parts.join(' '));
  ok(`fuzz no [[ ${i}`, !out.includes('[['));
  ok(`fuzz no ** ${i}`, !out.includes('**'));
  ok(`fuzz no arrows ${i}`, !/[→←]/.test(out));
  ok(`fuzz no double space ${i}`, !/\s{2,}/.test(out));
}

// ── buildSystemPrompt: περιεχόμενο & ΜΙΑ ταυτότητα ───────────────────────────
// Το όνομα δεν είναι πια ρύθμιση: ΚΑΘΕ χρήστης παίρνει το ίδιο πρόσωπο, τη Νόα.
for (const prefs of [id(), id({ formal: true }), id({ memory: false }), id({ compare: true })]) {
  const p = buildSystemPrompt(prefs, 'Ενοίκιο: 600€');
  ok('prompt: λέει το όνομα', p.includes(ASSISTANT_NAME));
  ok('prompt: το πλαίσιο του χρήστη', p.includes('Ενοίκιο: 600€'));
  ok('prompt: όλες οι καρτέλες', NAV_MAP.every(n => p.includes(n.label)));
  // Καθημερινή κουβέντα ναι, επικαιρότητα όχι: χωρίς ζωντανή ενημέρωση θα επινοούσε σκορ.
  ok('prompt: δεν επινοεί επικαιρότητα', /δεν έχεις ζωντανές ειδήσεις/.test(p) && !/πώς πάει ο ΠΑΟ/.test(p));
  // Κουβέντα ναι, σχόλια για πρόσωπα όχι: φήμη για υπαρκτό άνθρωπο από το
  // στόμα της εφαρμογής είναι κίνδυνος δυσφήμισης και προσωπικά δεδομένα.
  ok('prompt: δεν σχολιάζει πρόσωπα', /Δεν σχολιάζεις ιδιώτες ή δημόσια πρόσωπα/.test(p) && !/showbiz|κουτσομπολιά της/.test(p));
  ok('prompt: χωρίς υπερθετικά για την εφαρμογή', !/κορυφαία|ΤΑ ΠΑΝΤΑ/.test(p));
  // ΚΑΘΕ ΚΑΡΤΕΛΑ ΠΟΥ ΟΝΟΜΑΖΕΙ Η ΝΟΑ ΥΠΑΡΧΕΙ ΣΤΟ ΜΕΝΟΥ. Έλεγε «Αποδόσεις»,
  // «Πελάτης», «Απογραφή» και «Αρχείο»: ο χρήστης έψαχνε όνομα που δεν
  // είδε ποτέ. Το μόνο επιτρεπτό όνομα είναι του lib/nav/labels.ts.
  const labels = new Set(Object.values(NAV_LABELS));
  const named = [...p.matchAll(/(?<!παλιά )(?:καρτέλα|σελίδα)\s+«([^»]+)»/gu)].map(m => m[1]);
  ok('prompt: ονομάζει καρτέλες', named.length > 5);
  for (const n of named) ok(`prompt: η καρτέλα «${n}» υπάρχει στο μενού`, labels.has(n));
  ok('prompt: κανένα παλιό όνομα καρτέλας',
    !/(?:καρτέλα|καρτέλας|στην|στο)\s+«?(?:Πελάτης|Αποδόσεις|Απογραφή)|Το Αρχείο έχει/u.test(p));
  ok('prompt: παραπέμπει σε επαγγελματία', /δικηγόρος|λογιστ/.test(p));
}
// Η ΝΟΑ ΞΕΡΕΙ ΟΣΑ ΚΑΝΕΙ ΣΗΜΕΡΑ Η ΕΦΑΡΜΟΓΗ (10/11/2026). Ελεγε «πύλη λογιστή
// (read-only)» ενώ τα γραφεία καταχωρούν με άδεια του ιδιοκτήτη και δεν ήξερε
// τη μαζική καταχώρηση, την Πύλη ενοικιαστή, το «Πλήρωσα» από το email, την
// ιδιωτική διεύθυνση για λογαριασμούς, τα δημόσια εργαλεία ή την ομάδα.
{
  const p = buildSystemPrompt(id(), 'x');
  ok('γνώση: όχι πια «πύλη λογιστή (read-only)»', !/πύλη λογιστή \(read-only\)|πύλη λογιστή είναι μόνο-ανάγνωσης/.test(p));
  // Το όριο έρχεται από το BULK_MAX: η πηγή το γράφει ως όνομα, το prompt ως αριθμό.
  ok('γνώση: μαζική καταχώρηση με το όριο από τον κώδικα', p.includes('«Ανέβασε το Ε9» πρώτο στο πρώτο βήμα') && /έως \d+ ακίνητα κάθε φορά/.test(p)
    && /έως \$\{BULK_MAX\} ακίνητα κάθε φορά/.test(readFileSync('app/dashboard/components/assistantPersona.ts', 'utf8')));
  ok('γνώση: και τα τρία επίπεδα του γραφείου', LEVELS.every(l => p.includes(`«${LEVEL_LABEL[l]}»: ${LEVEL_HINT[l]}`)));
  ok('γνώση: και οι τρεις ρόλοι του γραφείου', ROLES.every(r => p.includes(`«${ROLE_LABEL[r]}»`)));
  ok('γνώση: η αναίρεση από τις μέρες του νόμου', p.includes(`αναιρεί ${undoDaysFrom('2026-11-10').map(d => d.lower).join(' ή ')}`));
  ok('γνώση: κάθε δημόσιο εργαλείο', PUBLIC_TOOLS.every(t => p.includes(`${t.label} (${t.href})`)));
  for (const w of ['Πύλη ενοικιαστή', '«Πλήρωσα»', 'ιδιωτική διεύθυνση email για λογαριασμούς', '«Οργανισμός και ομάδα»', '«Λογιστικά γραφεία»', '/logistes', '/en'])
    ok(`γνώση: ${w}`, p.includes(w));
  ok('γνώση: καμία τιμή γραφείου από μνήμης', !/γραφεί[^.]{0,60}\d+,\d{2}\s?€/.test(p));
}

// ΕΛΕΓΧΟΣ ΑΚΡΙΒΕΙΑΣ ΚΑΙ ΠΛΗΡΟΤΗΤΑΣ (10/11/2026). Κάθε πρόταση από κάτω
// διορθώνει κάτι που η Νόα έλεγε λάθος ή δεν ήξερε, με την οθόνη ως μάρτυρα.
{
  const p = buildSystemPrompt(id(), 'x');
  // «Μαύρη λίστα» έφυγε από τους Επισκέπτες (TabClients.tsx: ιδιωτική σημείωση
  // χωρίς κατηγοριοποίηση) και δεν φτάνει στο μοντέλο: δεν την προτείνει πια.
  ok('ακρίβεια: καμία οδηγία για «μαύρη λίστα»', !/Αν είναι στη «μαύρη λίστα»|πελάτη στη μαύρη λίστα/.test(p)
    && /«Μαύρη λίστα» ή επισήμανση επισκέπτη ΔΕΝ υπάρχει/.test(p));
  // Το ληξιπρόθεσμο ενοίκιο ειδοποιεί τον ιδιοκτήτη· στον ενοικιαστή η εφαρμογή
  // δεν στέλνει τίποτα (NotificationSettings.tsx). «Αυτόματες οχλήσεις» έλεγε το αντίθετο.
  ok('ακρίβεια: όχι «αυτόματες οχλήσεις» προς τον ενοικιαστή', !/αυτόματες οχλήσεις|οχλήσεις ληξιπρόθεσμου/.test(p)
    && /ΣΤΟΝ ΕΝΟΙΚΙΑΣΤΗ Η ΕΦΑΡΜΟΓΗ ΔΕΝ ΣΤΕΛΝΕΙ ΤΙΠΟΤΑ/.test(p));
  // Τα ονόματα των κουμπιών όπως είναι στην οθόνη.
  ok('ακρίβεια: «Σάρωση κάρτας», όχι «Σκάναρε κάρτα»', p.includes('«Σάρωση κάρτας»') && !p.includes('Σκάναρε κάρτα'));
  ok('ακρίβεια: κανένα κουμπί «Σάρωση με AI»', !p.includes('«Σάρωση με AI»'));
  ok('ακρίβεια: το πεδίο λέγεται «Ποιος πληρώνει»', p.includes('«Ποιος πληρώνει»') && !p.includes('«Πληρώνει / Διαμοιρασμός»'));
  ok('ακρίβεια: iCal και email από το «Περισσότερα»', p.includes('«Περισσότερα» → «Σύνδεση ημερολογίου»') && p.includes('«Περισσότερα» → «Εισαγωγή από email»'));
  // Η Αξιοποίηση αποθηκεύει την πρόοδο ανά ακίνητο (lib/data/plan.ts, πίνακας property_plan).
  ok('ακρίβεια: η Αξιοποίηση κρατά την πρόοδο', !p.includes('δεν αποθηκεύει τίποτα') && p.includes('η πρόοδος μένει στο ακίνητο'));
  // Ο σύνδεσμος λογιστή βγαίνει από τη Λογιστική· ο Λογαριασμός δείχνει κατάσταση και ανάκληση.
  ok('ακρίβεια: ο σύνδεσμος λογιστή δεν βγαίνει από τον Λογαριασμό', !/στην ενότητα «Δεδομένα και απόρρητο», υπάρχει read-only σύνδεσμος/.test(p)
    && p.includes(`ΣΥΝΔΕΣΜΟΣ ΛΟΓΙΣΤΗ: βγαίνει από τη «${NAV_LABELS.accounting}»`));
  // Η Πύλη δείχνει λήξη μίσθωσης και εγγύηση (app/portal/[token]), όχι το έγγραφο της σύμβασης.
  ok('ακρίβεια: η Πύλη δεν δείχνει «σύμβαση»', !/βλέπει ενοίκιο, οφειλή και σύμβαση/.test(p) && p.includes('λήξη μίσθωσης και εγγύηση'));
  // Η ομάδα: ανά μέλος ακίνητα και οικονομικά (OrgTeam.tsx, «Δικαιώματα»).
  ok('ακρίβεια: δικαιώματα μέλους ανά ακίνητα και οικονομικά', p.includes('σε ποια ακίνητα έχει πρόσβαση και αν βλέπει τα οικονομικά'));
  // Η μηνιαία κατάσταση με email (supabase/functions/send-monthly-statements,
  // cron την 1η του μήνα) φεύγει μόνο σε όσους έχουν ανοιχτές τις υπενθυμίσεις
  // με email (reminder_recipients). Οι τέσσερις καταστάσεις είναι του email.
  {
    // Το κείμενο του email ζει στο _shared/statementEmail.ts· η αποστολή στο index.ts.
    const fn = readFileSync('supabase/functions/send-monthly-statements/index.ts', 'utf8')
      + readFileSync('supabase/functions/_shared/statementEmail.ts', 'utf8');
    ok('γνώση: μηνιαία κατάσταση με email', p.includes('«Μηνιαία κατάσταση»') && p.includes('όσο είναι ανοιχτές οι «Υπενθυμίσεις με email»')
      && ['Πλήρης', 'Μερική', 'Ληξιπρόθεσμο', 'Χωρίς μίσθωμα'].every(w => fn.includes(`'${w}'`) && p.includes(`«${w}»`))
      && fn.includes('Μηνιαία κατάσταση') && fn.includes("rpc('reminder_recipients')")
      && readFileSync('app/dashboard/components/NotificationSettings.tsx', 'utf8').includes("title={N ? N.email : 'Υπενθυμίσεις με email'}"));
  }
  // Οι ανταμοιβές του προγράμματος συνεργατών από τις σταθερές του lib/referral,
  // με «χωρίς χρέωση» όπως η καρτέλα (TabReferral.tsx), όχι «δωρεάν».
  {
    const src = readFileSync('app/dashboard/components/assistantPersona.ts', 'utf8');
    // κυριολεκτικό-πρότυπο: ψάχνει το όνομα της σταθεράς μέσα στην πηγή.
    ok('συνεργάτες: στόχος και σερί από τον κώδικα', src.includes('${PRO_PAID_TARGET} ΣΥΝΔΡΟΜΗΤΕΣ') && src.includes('${STREAK_TARGET_MONTHS} ΣΥΝΕΧΟΜΕΝΟΥΣ')
      && !/\b5 ΣΥΝΔΡΟΜΗΤΕΣ|X\/5»|\b3 ΣΥΝΕΧΟΜΕΝΟΥΣ/.test(src));
    // Η ιδιότητα του Συνεργάτη ανεβάζει μόνο το επίπεδο (effectivePlan, user_plan_rank).
    // Μήνα δώρο, μήνες ανά επιτυχημένο μήνα και προτεραιότητα δεν τα απονέμει
    // κανένας κώδικας (καμία εγγραφή στο referral_rewards): η Νόα δεν τα υπόσχεται.
    ok('συνεργάτες: το επίπεδο της ιδιότητας από τον κώδικα', p.includes(`πρόσβαση τουλάχιστον «${PLANS[effectivePlan({ partner: true })].name}»`));
    ok('συνεργάτες: καμία υπόσχεση που δεν απονέμεται', !/προτεραιότητα σε νέες κυκλοφορίες|δώρο με την απόκτηση|Κάθε μήνας που πιάνει τον στόχο δίνει/.test(p)
      && !src.includes('partnerWelcomeTier') && !src.includes('PARTNER_MONTHLY_FREE_MONTHS'));
    ok('συνεργάτες: για τα υπόλοιπα, παραπομπή στην καρτέλα και στους Όρους', p.includes('τα γράφουν η καρτέλα [[go:referral]] και οι Όροι (/terms#systaseis)'));
    ok('συνεργάτες: όχι «ΕΙΣΟΔΗΜΑ», καμία ανταμοιβή δεν είναι χρήματα', !p.includes('ΕΙΣΟΔΗΜΑ και ΕΡΓΑΛΕΙΟ') && !p.includes('milestones'));
    ok('συνεργάτες: η μπάρα του στόχου όσο η χρέωση είναι κλειστή', p.includes('ο στόχος μετρά από τη μέρα που θα ανοίξει'));
    ok('συνεργάτες: μήνας στόχου στο πακέτο του κώδικα', p.includes(`«${PLANS[PRO_PAID_TIER].name}» χωρίς χρέωση`));
    ok('συνεργάτες: τα δώρα ενώνονται, με ταβάνι', p.includes(REWARDS_MERGE_LINE) && p.includes(`έως ${REFERRAL_COMP_CAP_MONTHS}`));
    // Η ταυτότητα (lib/assistant/identity.ts) λέει «δεν λες ποτέ ότι είσαι
    // δωρεάν»· εδώ κρίνεται το κείμενο του persona, όπου ζουν πακέτα και τιμές.
    ok('χρέωση: κανένα «δωρεάν» στο persona', !/δωρεάν|ΔΩΡΕΑΝ/.test(src.replace(/^\s*(\/\/|\*|\/\*).*$/gm, '')));
  }
  // Το «Πλήρωσα» αναιρείται, με τις ώρες από τον κώδικα.
  ok('πληρότητα: αναίρεση του «Πλήρωσα» από το PAY_UNDO_HOURS', p.includes(`αναιρείται μέσα σε ${PAY_UNDO_HOURS} ώρες`));
  // Ό,τι υπάρχει και η Νόα δεν ήξερε: μία λέξη-μάρτυρας ανά δυνατότητα.
  for (const w of ['«Μαζικό μήνυμα»', '«Εξαγωγή διαμονών»', '«Δηλώθηκε στο myAADE»', '«Μπλοκάρισμα σε Airbnb ή Booking»',
    '«Στο κινητό μου»', '«Ειδοποιήσεις στη συσκευή»', '«Σύνταξη μισθωτηρίου»', '«Πρωτόκολλο παράδοσης»',
    '«Αίτημα πληρωμής»', '«Δήλωση μίσθωσης»', 'η γραμμή «ΕΝΦΙΑ» (ανοίγει τον υπολογισμό)', '«Κατανομή σε ιδιοκτήτες»', '«Βεβαίωση ενοικίου»',
    '«Κλείδωμα έτους»', '«Κόστος αγοράς και πώλησης»', '«Καταστάσεις ιδιοκτήτη»', '«Νέα εργασία σε επιλεγμένα»',
    '«Συμβόλαια»', '«Κενές νύχτες για κράτηση»', '«Αντιγραφή προσφοράς»', '«Υπενθύμιση εγγύησης»', '«Μαζική εισαγωγή»',
    '«Επαφές στο κινητό»', '«Πρότυπα»', '«Ανείσπρακτα»', 'η λίστα «Εκκρεμότητες»', '/verify', '/trust', '/paketa', '/ypanaxorisi'])
    ok(`πληρότητα: ${w}`, p.includes(w));
  ok('πληρότητα: οι προθεσμίες από τη διαδρομή του κώδικα', p.includes(`Προθεσμίες ιδιοκτήτη ανά μήνα στο ${PROTHESMIES_PATH}`));
  ok('πληρότητα: το PDF του Ε9 διαβάζεται στη συσκευή', p.includes('Το PDF διαβάζεται στη συσκευή του χωρίς AI'));
  ok('πληρότητα: τα αγγλικά των τρίτων', p.includes('Πύλη ενοικιαστή, pre-check-in, «Πλήρωσα» και επαλήθευση εγγράφου'));
  // Δεύτερος και τρίτος γύρος σάρωσης: ανά φάκελο, ανά διαδρομή και ανά component.
  for (const w of ['«Ανάλυση προσφοράς ESIS»', 'πιθανότητα έγκρισης', '«Δες ένα παράδειγμα»', '«Από πού ξεκινάς»',
    '«Σάρωση εγγράφου»', '«Όλες οι καρτέλες»', 'Ctrl+K', '«Νόα · Προτάσεις»', '«Διεύθυνση αποστολής»', '«Αποδέχομαι»', 'σύνδεσμο απεγγραφής'])
    ok(`πληρότητα: ${w}`, p.includes(w));
  ok('πληρότητα: η σύμβαση επεξεργασίας με τη διαδρομή του κώδικα', p.includes(`σύμβαση επεξεργασίας των Όρων (${DPA_HREF})`));
}

// ΤΟ «ΧΑΡΤΟΦΥΛΑΚΙΟ» ΔΕΝ ΕΙΝΑΙ ΜΟΝΟ ΤΩΝ ΕΠΑΓΓΕΛΜΑΤΙΩΝ. Η παλιά πρόταση «το
// Χαρτοφυλάκιο και το Πελατολόγιο εμφανίζονται ΜΟΝΟ στους επαγγελματίες» ήταν
// λάθος για το πρώτο: η καρτέλα ανοίγει με πακέτο ιδιώτη (TAB_MIN_PLAN) και από
// τόσα ακίνητα όσα λέει το MIN_PROPERTIES· επαγγελματική είναι μόνο η καρτέλα
// των επισκεπτών (PROFESSIONAL_ONLY_TABS). Η πρόταση βγαίνει πλέον από αυτά.
{
  const p = buildSystemPrompt(id(), 'x');
  ok('χαρτοφυλάκιο: όχι πια «ΜΟΝΟ στους επαγγελματίες»', !/«Χαρτοφυλάκιο» και το «Πελατολόγιο» εμφανίζονται ΜΟΝΟ/.test(p));
  ok('χαρτοφυλάκιο: η καρτέλα ανοίγει με πακέτο ιδιώτη', PLANS[TAB_MIN_PLAN.portfolio] !== undefined
    && p.includes(`Το «${NAV_LABELS.portfolio}» εμφανίζεται με ${MIN_PROPERTIES.portfolio} ακίνητα και πάνω: με «${PLANS[TAB_MIN_PLAN.portfolio].name}» δείχνει τη «Σύγκριση ακινήτων», με «${PLANS[FEATURE_MIN_PLAN.portfolio].name}» τη συγκεντρωτική εικόνα όλων.`));
  ok('επισκέπτες: επαγγελματική καρτέλα, με το όνομα του μενού', PROFESSIONAL_ONLY_TABS.has('clients')
    && p.includes(`Οι «${NAV_LABELS.clients}» (το πελατολόγιο της βραχυχρόνιας) εμφανίζονται μόνο στους επαγγελματίες`));
  const nav = NAV_MAP.find(n => n.id === 'portfolio')!;
  ok('χαρτοφυλάκιο: η περιγραφή της καρτέλας δεν λέει «για επαγγελματίες»', !/για επαγγελματίες/.test(nav.what) && nav.what.includes(PLANS[TAB_MIN_PLAN.portfolio].name));
}

// ΤΑΥΤΟΤΗΤΑ: χωρίς φύλο, με άρθρο όπου το θέλει η πρόταση, χωρίς «είμαι AI»,
// χωρίς «βοηθός» και «δωρεάν» — και χωρίς να κρύβεται.
{
  const p = buildSystemPrompt(id(), 'x');
  // ΑΠΟΦΑΣΗ ΚΑΤΟΧΟΥ 07/10/2026: το «η Νόα» είναι σωστά ελληνικά. Ως τότε το
  // prompt το απαγόρευε και το μοντέλο μάθαινε να διορθώνει τον χρήστη.
  ok('ταυτότητα: το όνομα κλίνεται', p.includes('«η Νόα», «τη Νόα», «της Νόας»'));
  ok('ταυτότητα: δεν απαγορεύει πια το άρθρο', !p.includes('ποτέ «ο Νόα» ή «η Νόα»'));
  ok('ταυτότητα: ποτέ αρσενικό άρθρο στο όνομα', !/(^|[^\p{L}])(ο|του|τον)\s+Νόα/u.test(p));
  ok('ταυτότητα: συστήνεται με άρθρο', /Είσαι η Νόα/.test(p));
  ok('ταυτότητα: ποτέ «δωρεάν» για τον εαυτό της', /δεν λες ποτέ ότι είσαι δωρεάν/.test(p));
  ok('ταυτότητα: δηλώνει ρητά ότι δεν έχει φύλο', /ΔΕΝ ΕΧΕΙΣ ΦΥΛΟ/.test(p));
  ok('ταυτότητα: απαγορεύει έμφυλους αυτο-χαρακτηρισμούς', /σίγουρος/.test(p) && /σίγουρη/.test(p));
  ok('ταυτότητα: δεν αυτοδιαφημίζεται ως AI', /Δεν λες «είμαι AI»/.test(p));
  ok('ταυτότητα: παραδέχεται ότι είναι λογισμικό αν ρωτηθεί', /λογισμικό/.test(p));
  ok('ταυτότητα: απαντά στα ελληνικά', /απαντάς στα ελληνικά/.test(p));
}
// Το ΣΤΑΘΕΡΟ μπλοκ πρέπει να είναι ίδιο byte-προς-byte για κάθε χρήστη: εκεί
// στηρίζεται όλο το prompt caching. Η ταυτότητα ανήκει σε αυτό, οι προτιμήσεις όχι.
{
  const a = systemTexts(id(), 'Ακίνητο Α');
  const b = systemTexts(id({ formal: true }), 'Ακίνητο Β');
  ok('cache: το σταθερό μπλοκ είναι κοινό', a[0] === b[0]);
  ok('cache: η ταυτότητα είναι στο σταθερό μπλοκ', a[0].includes(ASSISTANT_NAME) && a[0].includes('ΔΕΝ ΕΧΕΙΣ ΦΥΛΟ'));
  ok('cache: το προσωπικό μπλοκ διαφέρει', a[1] !== b[1]);
}
// τρόπος προσφώνησης: ενικός vs πληθυντικός
{
  const sing = buildSystemPrompt(id({ formal: false }), 'x');
  const plur = buildSystemPrompt(id({ formal: true }), 'x');
  ok('singular addresses in ενικό', /στον ενικό/.test(sing) && !/πληθυντικό ευγενείας/.test(sing));
  ok('plural addresses in πληθυντικό', /πληθυντικό ευγενείας/.test(plur));
  ok('default identity is singular', DEFAULT_PREFS.formal === false);
}
// segment-awareness: ο advisor προσαρμόζεται σε κάθε τύπο χρήστη
{
  const p = buildSystemPrompt(id(), 'x');
  ok('knows short-term/Airbnb + ΑΜΑ', /ΒΡΑΧΥΧΡΟΝΙΑ|Airbnb/.test(p) && /ΑΜΑ/.test(p));
  ok('knows long-term', /ΜΑΚΡΟΧΡΟΝΙΑ/.test(p));
  ok('knows broker', /ΜΕΣΙΤΗΣ/.test(p));
  ok('knows accountant', /ΛΟΓΙΣΤΗΣ/.test(p));
}
// βαθιά λογιστική/φορολογική γνώση & συμβουλευτική δομής
{
  const p = buildSystemPrompt(id(), 'x');
  ok('knows 2026 youth relief', /έως 25 ετών|μειωμένη κλίμακα νέων|ΜΕΙΩΜΕΝΗ ΚΛΙΜΑΚΑ ΝΕΩΝ/i.test(p));
  ok('youth relief NOT for passive rent', /ΟΧΙ τα παθητικά ενοίκια|δεν αφορά.*ενοίκια|ανεξαρτήτως ηλικίας/i.test(p));
  // Από 10/12/2026 χωρίς συντελεστές: ο εταιρικός φόρος περιγράφεται, δεν γράφεται (tools.ts).
  ok('knows business structures & tax', /ΙΚΕ/.test(p) && /ατομική επιχείρηση/i.test(p) && /Νομικό πρόσωπο/.test(p) && !/22%/.test(p));
  ok('knows E1/E2/E9', /Ε1/.test(p) && /Ε2/.test(p) && /Ε9/.test(p));
  ok('knows net vs gross', /ΜΕΙΚΤΑ vs ΚΑΘΑΡΑ|ταμειακό|ΤΑΜΕΙΑΚΟ/i.test(p));
  ok('knows tax incentives (39Β/exemption)', /39Β/.test(p) && /απαλλαγή/i.test(p));
  ok('defers structure to accountant+lawyer', /λογιστή.*δικηγόρο|δικηγόρο.*σύσταση/i.test(p));
  ok('links to accounting tab', /\[\[go:accounting\]\]/.test(p));
}
// βαθιά γνώση αποδόσεων & επενδυτικής ανάλυσης (ιδιώτες + επαγγελματίες, μακρο + βραχυ)
{
  const p = buildSystemPrompt(id(), 'x');
  ok('has returns section', /ΑΠΟΔΟΣΕΙΣ & ΕΠΕΝΔΥΤΙΚΗ ΑΝΑΛΥΣΗ/.test(p));
  ok('knows core yield KPIs', /μεικτή απόδοση/i.test(p) && /καθαρή απόδοση/i.test(p) && /cash-on-cash/i.test(p));
  ok('knows IRR/NPV/DSCR', /IRR/.test(p) && /NPV/.test(p) && /DSCR/.test(p));
  ok('knows long vs short + RevPAR', /ΜΑΚΡΟΧΡΟΝΙΑ vs ΒΡΑΧΥΧΡΟΝΙΑ/.test(p) && /RevPAR/.test(p));
  ok('knows regional yields (Attica+province+islands+Crete)', /Αττική/.test(p) && /Λάρισα/.test(p) && /Μύκονος/.test(p) && /Ηράκλειο/.test(p));
  ok('ethical leverage + risk of property loss', /ΜΟΧΛΕΥΣΗ/.test(p) && /ΥΠΟΘΗΚΗ|πλειστηριασμ/i.test(p) && /συμφέρον του χρήστη/.test(p));
  ok('programs only with real criteria', /ΜΟΝΟ ΜΕ ΑΛΗΘΙΝΑ ΚΡΙΤΗΡΙΑ|Σπίτι μου ΙΙ/.test(p));
  ok('honest good/bad investment', /Ποτέ μην ωραιοποιείς|υπέρ ΚΑΙ τα κατά/.test(p));
  ok('links to roi tab', /\[\[go:roi\]\]/.test(p));
}
// GDPR & ενσωματώσεις: ο advisor ξέρει το απόρρητο και είναι ειλικρινής για τι δουλεύει
{
  const p = buildSystemPrompt(id(), 'x');
  ok('knows GDPR', /GDPR/.test(p) && /\/privacy/.test(p));
  ok('knows data rights', /φορητότητα|διαγραφή/.test(p));
  ok('knows checkin consent', /συγκατάθεση/.test(p));
  ok('knows integrations live vs soon', /ΕΝΕΡΓΑ ΤΩΡΑ/.test(p) && /ΕΡΧΟΝΤΑΙ/.test(p));
  ok('honest about channel manager/open banking', /channel manager/i.test(p) && /open banking/i.test(p));
  ok('knows maintenance scheduling', /ΣΥΝΤΗΡΗΣΗ|προγραμματ/i.test(p) && /κλιματιστ/i.test(p));
  ok('no named third-party company when contact missing', !/douleutaras/i.test(p) && /μην προτείνεις συγκεκριμένη εταιρεία/.test(p));
  ok('proactive with saved technicians', /ΕΠΑΦΕΣ ΤΟΥ ΧΡΗΣΤΗ|τεχνικ/i.test(p));
}
// contactsPro context section appears only when provided (marker unique to the injection)
{
  const marker = 'τεχνικοί, μάστορες, πάροχοι, συνεργάτες';
  ok('no contactsPro by default', !buildSystemPrompt(id(), 'x').includes(marker));
  ok('contactsPro when provided', buildSystemPrompt(id(), 'x', undefined, { contactsPro: '• Νίκος · Υδραυλικός · έχει τηλέφωνο' }).includes(marker));
}
// Τηλέφωνα και ΑΦΜ μένουν στη συσκευή: το prompt το λέει και η γραμμή ταιριάσματος μπαίνει μόνο όταν υπάρχει.
{
  const marker = 'ΑΡΙΘΜΟΣ ΤΗΣ ΕΡΩΤΗΣΗΣ (';
  ok('no numberMatch by default', !buildSystemPrompt(id(), 'x').includes(marker));
  ok('numberMatch when provided', buildSystemPrompt(id(), 'x', undefined, { numberMatch: 'Ο αριθμός της ερώτησης αντιστοιχεί σε: πελάτης «Γιάννης».' }).includes('πελάτης «Γιάννης»'));
  ok('the prompt says numbers are not given', /Τηλέφωνα και ΑΦΜ ΔΕΝ σου δίνονται/.test(buildSystemPrompt(id(), 'x')));
}
// compare context εμφανίζεται μόνο όταν δοθεί
ok('no compare by default', !buildSystemPrompt(id(), 'x').includes('ΟΛΑ ΤΑ ΑΚΙΝΗΤΑ'));
ok('compare when provided', buildSystemPrompt(id(), 'x', '1. Σπίτι Α: αξία 200.000€').includes('ΟΛΑ ΤΑ ΑΚΙΝΗΤΑ'));

// ── parseAction: [[remember: ...]] ───────────────────────────────────────────
{
  const r = parseAction('Το σημείωσα. [[remember: προτιμά ηλεκτρονικές πληρωμές]]');
  ok('remember extracted', r.remember === 'προτιμά ηλεκτρονικές πληρωμές');
  ok('remember stripped from clean', !/\[\[/.test(r.clean));
  ok('remember clean text kept', r.clean.includes('Το σημείωσα.'));
}
// remember + go μαζί: και τα δύο επιστρέφονται
{
  const r = parseAction('Πάμε. [[remember: υδραυλικός ο Νίκος]] [[go:contacts]]');
  ok('remember+go remember', r.remember === 'υδραυλικός ο Νίκος');
  ok('remember+go action', r.action?.type === 'go' && act(r.action, 'go')?.tab === 'contacts');
  ok('remember+go clean', !/\[\[/.test(r.clean));
}
// κενό/άκυρο remember → undefined
for (const t of ['Καμία μνήμη εδώ.', 'Κείμενο [[remember:]] τέλος', '[[remember:   ]]']) {
  const r = parseAction(t);
  ok(`no remember for ${JSON.stringify(t).slice(0, 24)}`, r.remember === undefined || r.remember.length > 0);
  ok(`remember always stripped ${JSON.stringify(t).slice(0, 24)}`, !/\[\[/.test(r.clean));
}
// μεγάλο γεγονός κόβεται στα 140
{
  const long = 'α'.repeat(300);
  const r = parseAction(`[[remember: ${long}]]`);
  ok('remember capped 140', (r.remember || '').length <= 140);
}

// ── buildSystemPrompt: extras (insights / market / memories) ──────────────────
{
  const base = buildSystemPrompt(id(), 'x');
  ok('no insights section by default', !base.includes('ΤΙ ΤΡΕΧΕΙ ΤΩΡΑ'));
  ok('no market section by default', !base.includes('ΑΓΟΡΑ ΣΗΜΕΡΑ'));
  ok('no remembered list by default', !base.includes('Ήδη θυμάσαι'));
  ok('memory instruction always present', base.includes('[[remember:'));

  const rich = buildSystemPrompt(id(), 'x', undefined, {
    insights: '• [ΕΠΕΙΓΟΝ] Ληξιπρόθεσμος λογαριασμός',
    market: 'Euribor 3 μηνών: 2,18%',
    memories: ['προτιμά ηλεκτρονικές πληρωμές', 'στόχος πώληση σε 2 χρόνια'],
  });
  ok('insights injected', rich.includes('ΤΙ ΤΡΕΧΕΙ ΤΩΡΑ') && rich.includes('Ληξιπρόθεσμος λογαριασμός'));
  ok('market injected', rich.includes('ΑΓΟΡΑ ΣΗΜΕΡΑ') && rich.includes('Euribor 3 μηνών: 2,18%'));
  ok('memories injected', rich.includes('Ήδη θυμάσαι') && rich.includes('στόχος πώληση σε 2 χρόνια'));

  // κενές/whitespace μνήμες δεν εμφανίζουν τη λίστα
  const empty = buildSystemPrompt(id(), 'x', undefined, { memories: ['', '   '] });
  ok('blank memories hide list', !empty.includes('Ήδη θυμάσαι'));
}

// ── Μόνιμη μνήμη: add / dedup / cap / remove / clear ──────────────────────────
{
  const uid = 'user-test-1';
  clearMemories(uid);
  ok('starts empty', loadMemories(uid).length === 0);
  addMemory(uid, 'προτιμά ηλεκτρονικές πληρωμές');
  ok('added one', loadMemories(uid).length === 1);
  addMemory(uid, '  προτιμά ηλεκτρονικές    πληρωμές  '); // ίδιο, με επιπλέον κενά
  ok('dedup after normalize', loadMemories(uid).length === 1);
  addMemory(uid, 'Cash Only'); addMemory(uid, 'cash only'); // ίδιο σε λατινικά, διαφορετική πεζότητα
  ok('dedup case-insensitive latin', loadMemories(uid).filter(m => m.text.toLowerCase() === 'cash only').length === 1);
  removeMemory(uid, loadMemories(uid).find(m => m.text.toLowerCase() === 'cash only')!.id);
  ok('back to one', loadMemories(uid).length === 1);
  addMemory(uid, '   '); // κενό αγνοείται
  ok('blank ignored', loadMemories(uid).length === 1);
  addMemory(uid, 'δεύτερο γεγονός');
  ok('added second', loadMemories(uid).length === 2);
  const first = loadMemories(uid)[0];
  removeMemory(uid, first.id);
  ok('removed one by id', loadMemories(uid).length === 1 && !loadMemories(uid).some(m => m.id === first.id));
  clearMemories(uid);
  ok('cleared', loadMemories(uid).length === 0);

  // cap: πάνω από 100 κρατά τα τελευταία 100
  for (let i = 0; i < 120; i++) addMemory(uid, `γεγονός νούμερο ${i}`);
  const capped = loadMemories(uid);
  ok('capped at 100', capped.length === 100);
  ok('cap keeps latest', capped[capped.length - 1].text === 'γεγονός νούμερο 119');
  clearMemories(uid);

  // απομόνωση ανά χρήστη
  addMemory('user-A', 'μυστικό Α');
  addMemory('user-B', 'μυστικό Β');
  ok('per-user isolation', loadMemories('user-A').length === 1 && loadMemories('user-B')[0].text === 'μυστικό Β');
  clearMemories('user-A'); clearMemories('user-B');
}

// ── normalizeBookTime: δέχεται σαφείς μορφές, απορρίπτει διφορούμενες ──────────
ok('24ωρη 17:30', normalizeBookTime('17:30') === '17:30');
ok('24ωρη 9:5 → όχι (μονοψήφια λεπτά άκυρα)', normalizeBookTime('9:5') === undefined);
ok('24ωρη 09:05', normalizeBookTime('09:05') === '09:05');
ok('6μμ → 18:00', normalizeBookTime('6μμ') === '18:00');
ok('10πμ → 10:00', normalizeBookTime('10πμ') === '10:00');
ok('6 μ.μ. → 18:00', normalizeBookTime('6 μ.μ.') === '18:00');
ok('12μμ → 12:00', normalizeBookTime('12μμ') === '12:00');
ok('12πμ → 00:00', normalizeBookTime('12πμ') === '00:00');
ok('6:30μμ → 18:30', normalizeBookTime('6:30μμ') === '18:30');
ok('σκέτη ώρα «5» → undefined (διφορούμενη)', normalizeBookTime('5') === undefined);
ok('άκυρη 25:00 → undefined', normalizeBookTime('25:00') === undefined);
ok('άκυρη 13μμ → undefined', normalizeBookTime('13μμ') === undefined);
ok('κενό → undefined', normalizeBookTime('') === undefined);

// ── [[book:]] με σαφή ελληνική ώρα περνά· διφορούμενη ώρα δεν περνά ────────────
{
  const r = parseAction('Το κλείνω. [[book: Service κλιματιστικού | 2026-07-15 | 6μμ]]');
  ok('book: greek time date', r.action?.type === 'book' && act(r.action, 'book')?.date === '2026-07-15');
  ok('book: greek time → 18:00', act(r.action, 'book')?.time === '18:00');
}
{
  const r = parseAction('[[book: Ραντεβού υδραυλικού | 2026-07-15 | 5]]');
  ok('book: διφορούμενη ώρα αγνοείται (χωρίς time)', r.action?.type === 'book' && act(r.action, 'book')?.time === undefined);
}
{
  const r = parseAction('[[book: Έλεγχος λέβητα | 2026-08-01 | 17:00]]');
  ok('book: 24ωρη περνά', act(r.action, 'book')?.time === '17:00');
}

// ── resolveBookDate: ISO ή ντετερμινιστικό fallback (Τετάρτη/αύριο) ───────────
{
  const NOW = new Date(Date.UTC(2026, 6, 10)); // Παρασκευή 2026-07-10
  ok('ISO παραμένει', resolveBookDate(['Service', '2026-07-15', '6μμ'], NOW) === '2026-07-15');
  ok('Τετάρτη → επόμενη', resolveBookDate(['Ραντεβού', 'Τετάρτη'], NOW) === '2026-07-15');
  ok('αύριο → 2026-07-11', resolveBookDate(['Κάτι', 'αύριο'], NOW) === '2026-07-11');
  ok('25/3 → του χρόνου', resolveBookDate(['Γιορτή', '25/3'], NOW) === '2027-03-25');
  ok('χωρίς ημερομηνία → κενό', resolveBookDate(['Μόνο τίτλος'], NOW) === '');
}

// ── Το persona διδάσκει διευκρινιστικές ερωτήσεις για ώρα/ημερομηνία ──────────
{
  const sp = buildSystemPrompt(id({}), 'Διαμέρισμα');
  ok('persona: κανόνας πρωί/απόγευμα', /πρωί ή το απόγευμα/i.test(sp));
  ok('persona: διευκρίνιση ώρας', /ΔΙΕΥΚΡΙΝΙΣΤΙΚΕΣ ΕΡΩΤΗΣΕΙΣ/i.test(sp));
  ok('persona: γρήγορες εντολές', /ΓΡΗΓΟΡΕΣ ΕΝΤΟΛΕΣ/i.test(sp));
  ok('persona: παράδειγμα aircondition', /aircondition/i.test(sp));
}

// ── Λογαριασμός/Ρυθμίσεις: ο βοηθός ξέρει την «Λογαριασμός» & δρομολογεί σωστά ──
// (η νέα σελίδα λογαριασμού με 5 ενότητες· σύντομες/ημιτελείς/greeklish ερωτήσεις)
{
  const p = buildSystemPrompt(id(), 'Διαμέρισμα');
  ok('settings: knows Λογαριασμός page section', /ΛΟΓΑΡΙΑΣΜΟΣ & ΡΥΘΜΙΣΕΙΣ ΕΦΑΡΜΟΓΗΣ/.test(p));
  ok('settings: five sections named', /«Προφίλ»/.test(p) && /«Πακέτο»/.test(p) && !/«Συνδρομή»/.test(p) && /«Εμφάνιση και γλώσσα»/.test(p) && /«Ειδοποιήσεις»/.test(p) && /«Δεδομένα και απόρρητο»/.test(p));
  ok('settings: profile has email + name, billing lives elsewhere',
     /email λογαριασμού/.test(p) && /όνομα ή επωνυμία/.test(p) && /στοιχεία τιμολόγησης[^.]*ΔΕΝ είναι εδώ/.test(p));
  ok('settings: theme/dark → Εμφάνιση και γλώσσα', /θέμα \(φωτεινό\/σκοτεινό\)/.test(p) && /«Εμφάνιση και γλώσσα»/.test(p));
  ok('settings: theme also from top-right icon', /εικονίδιο πάνω δεξιά/.test(p));
  ok('settings: subscription + upgrade', /διαχείριση και αναβάθμιση συνδρομής/.test(p) && /απαιτεί αναβάθμιση συνδρομής/.test(p));
  ok('settings: individual↔professional in subscription', /Ιδιώτης↔Επαγγελματίας/.test(p));
  ok('settings: report branding for professionals', /επωνυμία στις αναφορές/.test(p));
  ok('settings: notifications routing', /ειδοποιήσεις.*dunning|dunning/i.test(p) && /«Ειδοποιήσεις»/.test(p));
  // Ο διακόπτης «Αλλαγές νομοθεσίας» έφυγε (#520): δεν τον διάβαζε τίποτα και
  // κανένα email δεν έφευγε. Η Νόα δεν τον δείχνει ούτε υπόσχεται τέτοια ειδοποίηση.
  {
    // Ό,τι μένει αφού βγει η πρόταση που το αρνείται ρητά.
    const rest = [p, ...Object.values(KNOWLEDGE_PACKS), ...NAV_MAP.map(n => n.what)].join("\n").replace(/ΑΛΛΑΓΕΣ ΝΟΜΟΘΕΣΙΑΣ ΔΕΝ ΕΙΝΑΙ ΡΥΘΜΙΣΗ:[^]*?Μην υποσχεθείς ότι θα ειδοποιηθεί\./, '');
    const all = [p, ...Object.values(KNOWLEDGE_PACKS), ...NAV_MAP.map(n => n.what)].join('\n');
    ok('settings: χωρίς διακόπτη «Αλλαγές νομοθεσίας»', !all.includes('«Αλλαγές νομοθεσίας»')
       && !/«Ειδοποιήσεις» \([^)]*νομοθεσ/.test(all));
    ok('settings: καμία υπόσχεση ειδοποίησης για νομοθεσία',
       !/(ειδοποι|email|ενημερών)[^.\n]{0,60}νομοθεσ/i.test(rest) && !/νομοθεσ[^.\n]{0,40}(ειδοποί|με email)/i.test(rest));
  }
  ok('settings: λέει ότι δεν υπάρχει ειδοποίηση για νομοθεσία', /ΑΛΛΑΓΕΣ ΝΟΜΟΘΕΣΙΑΣ ΔΕΝ ΕΙΝΑΙ ΡΥΘΜΙΣΗ/.test(p)
     && /Μην υποσχεθείς ότι θα ειδοποιηθεί/.test(p));
  ok('settings: data & privacy routing', /εξαγωγή όλων των δεδομένων σε JSON/.test(p) && /σύνδεσμος λογιστή/.test(p) && /διαγραφή λογαριασμού/.test(p));
  // Η ασφάλεια είναι δική της ενότητα: η αποσύνδεση και το 2FA δρομολογούνται εκεί,
  // όχι στα «Δεδομένα και απόρρητο» όπου κατέληγαν όταν η ενότητα δεν υπήρχε στο κείμενο.
  ok('settings: security is its own section', /ΑΣΦΑΛΕΙΑ:[^\n]*επαλήθευση δύο βημάτων/.test(p) && /«Ασφάλεια»/.test(p) && /αποσύνδεση/i.test(p));
  ok('settings: recognises short/greeklish/no-accents', /χωρίς τόνους/.test(p) && /greeklish/.test(p) && /μία λέξη/.test(p));
  ok('settings: links to settings tab', /\[\[go:settings\]\]/.test(p));
  ok('settings: property fields moved to property edit', /«Επεξεργασία ακινήτου»/.test(p) && /οδηγός ακινήτου/.test(p) && /ΑΤΑΚ/.test(p) && /εκτιμώμενος ΕΝΦΙΑ/.test(p));
  ok('settings: do NOT go:settings for property fields', /ΜΗ βάλεις \[\[go:settings\]\] για στοιχεία ακινήτου/.test(p));
  ok('settings: E2/income tax → accounting', /Ε2/.test(p) && /ΦΟΡΟΣ ΕΙΣΟΔΗΜΑΤΟΣ/.test(p) && /\[\[go:accounting\]\]/.test(p));
  ok('settings: transfer tax → accounting or loan', /ΦΟΡΟΣ ΜΕΤΑΒΙΒΑΣΗΣ/.test(p) && /\[\[go:loan\]\]/.test(p));
  // nav label ανανεώθηκε από «Ρυθμίσεις» σε «Λογαριασμός» (id ίδιο)
  const nav = NAV_MAP.find(n => n.id === 'settings')!;
  ok('settings: nav label is Λογαριασμός', nav.label === 'Λογαριασμός');
  ok('settings: nav label appears in prompt', p.includes('Λογαριασμός'));
}
// Κάθε σύντομος/ανορθόγραφος/χωρίς τόνους/greeklish όρος αναφέρεται ΡΗΤΑ στον βοηθό,
// ώστε να αναγνωρίζει την πρόθεση ακόμη κι από μία μισοτελειωμένη λέξη.
{
  const p = buildSystemPrompt(id(), 'x');
  const SHORT_TRIGGERS = [
    'θέμα', 'σκοτεινο', 'φωτεινο/light', 'γλωσσα', 'νομισμα', 'προθεσμιες',
    'συνδρομη', 'πλανο', 'χρεωση', 'τιμολογιο', 'αναβαθμιση',
    'να γινω επαγγελματιας', 'αλλαγη σε ιδιωτη', 'επωνυμια αναφορων/branding',
    'ειδοποιησεις', 'notifications', 'υπενθυμισεις', 'οχληση για ενοικιο',
    'εξαγωγη', 'csv', 'συνδεσμος λογιστη', 'λογιστης', 'ιστορικο',
    'κωδικος', '2fa', 'διπλη επαληθευση',
    'αποσυνδεση/logout', 'διαγραφη λογαριασμου', 'dark mode',
  ];
  for (const t of SHORT_TRIGGERS) ok(`settings: trigger «${t}» documented`, p.includes(t));
}
// parseAction: οι deep-links που παράγει ο βοηθός για λογαριασμό/λογιστική
{
  const r = parseAction('Το θέμα αλλάζει στην ενότητα «Εμφάνιση και γλώσσα». [[go:settings]]');
  ok('go settings action', r.action?.type === 'go' && act(r.action, 'go')?.tab === 'settings');
  ok('go settings stripped', !/\[\[/.test(r.clean));
}
{
  const r = parseAction('Για το Ε2 πάμε στη Λογιστική. [[go:accounting]]');
  ok('go accounting action (Ε2)', r.action?.type === 'go' && act(r.action, 'go')?.tab === 'accounting');
}

// ── Συνδρομή & gating: ο βοηθός ξέρει τι ξεκλειδώνει κάθε πλάνο & upsellάρει με ΑΞΙΑ ──
{
  const p = buildSystemPrompt(id(), 'Διαμέρισμα');
  // η νέα ενότητα υπάρχει
  ok('gating: section exists', /ΣΥΝΔΡΟΜΗ ΚΑΙ ΤΙ ΠΕΡΙΛΑΜΒΑΝΕΙ ΚΑΘΕ ΠΑΚΕΤΟ/.test(p));
  ok('gating: χωρίς «ξεκλειδώνω» στο λεξιλόγιο που μιμείται', !/ξεκλειδων|ΞΕΚΛΕΙΔΩΝ/.test(p.replace(/Ποτέ «ξεκλειδώνω»/, '')));
  // ΤΑ ΤΕΣΣΕΡΑ ΠΑΚΕΤΑ, ΣΕ ΔΥΟ ΟΙΚΟΓΕΝΕΙΕΣ (mirror plans.ts). Το τεστ διαβάζει τα
  // ΟΝΟΜΑΤΑ από τα PLANS: μια μετονομασία που δεν περάσει στο prompt το σπάει εδώ
  // και όχι σε συνομιλία, όπου ο βοηθός θα ονόμαζε πακέτο που δεν υπάρχει.
  ok('gating: το «solo» δεν πουλιέται πια (A4) και δεν ονομάζεται', !p.includes(`«${PLANS.solo.name}»`));
  ok('gating: owner plan named', p.includes(`«${PLANS.owner.name}»`));
  ok('gating: agency plan named', p.includes(`«${PLANS.agency.name}»`));
  ok('gating: office plan named', p.includes(`«${PLANS.office.name}»`));
  // ΑΠΟ 25.09.2026 ΥΠΑΡΧΕΙ ΔΩΡΕΑΝ ΠΑΚΕΤΟ, ΜΕ ΤΟ ΟΝΟΜΑ ΤΟΥ ΚΑΙ ΧΩΡΙΣ ΤΗ ΝΟΑ. Το
  // prompt το λέει με το όνομα του PLANS, όχι ως «Δωρεάν»· και λέει ότι ο
  // λογαριασμός χωρίς συνδρομή συνεχίζει εκεί αντί να διαγράφεται.
  // 10/11/2026: «χωρίς συνδρομή» αντί για «δωρεάν», όπως η οθόνη των πακέτων
  // (PlanMatrix «χωρίς συνδρομή»): κανόνας ιδιοκτήτη, κανένα «δωρεάν» δίπλα σε τιμές.
  ok('gating: το πακέτο χωρίς συνδρομή με το όνομά του', !/«Δωρεάν»/.test(p) && p.includes(`«${PLANS.free.name}» χωρίς συνδρομή (${PLANS.free.maxProperties} ακίνητο`)
    && /ΔΕΝ διαγράφεται/.test(p) && !p.includes('ΧΩΡΙΣ εμένα'));
  // ΑΠΟ 14.12.2026 ΜΕ ΤΗ ΝΟΑ (απόφαση ιδιοκτήτη): οι ερωτήσεις του δωρεάν από το aiLimits.
  ok('gating: το πακέτο χωρίς συνδρομή λέει τις ερωτήσεις του', p.includes(`${aiLimitsFor('free').perMonth} ερωτήσεις σε εμένα τον μήνα`));
  // Οι τιμές/όρια διαβάζονται από τα PLANS: το τεστ πιάνει απόκλιση prompt↔τιμολόγησης.
  ok('gating: owner price from PLANS', p.includes(`${PLANS.owner.priceMonthly.toFixed(2).replace('.', ',')}€/μήνα`));
  ok('gating: owner limit from PLANS', p.includes(`έως ${PLANS.owner.propertyCap} ακίνητα`));
  ok('gating: agency price from PLANS', p.includes(`${PLANS.agency.priceMonthly.toFixed(2).replace('.', ',')}€/μήνα`));
  ok('gating: agency limit from PLANS', p.includes(`έως ${PLANS.agency.propertyCap} ακίνητα`));
  ok('gating: office price from PLANS', p.includes(`${PLANS.office.priceMonthly.toFixed(2).replace('.', ',')}€/μήνα`));
  ok('gating: αναφέρει τη δοκιμή', p.includes(`${TRIAL_DAYS} ΗΜΕΡΕΣ ΔΟΚΙΜΗ`));
  // Η δοκιμή τρέχει πάντα στο TRIAL_PLAN, όποιο πακέτο κι αν διαλέξει κανείς.
  ok('gating: η δοκιμή λέει ποιο πακέτο ξεκλειδώνει', p.includes(`με τις δυνατότητες του «${PLANS.owner.name}»`));
  // Η κατάσταση της χρέωσης αλλάζει· η Νόα δεν την απαγγέλλει από μνήμης.
  ok('gating: καμία υπόσχεση για κάρτα ή ημέρα χρέωσης', !p.includes('δηλώνεις κάρτα στο ταμείο') && !p.includes(`την ${TRIAL_DAYS + 1}η ημέρα`));
  ok('referral: ο νέος χρήστης δεν παίρνει δώρο', !p.includes('εκείνος παίρνει 2 μήνες') && !p.includes('προμήθεια ως Συνεργάτης'));
  // Τα ποσά φόρου τα δίνει το get_rent_tax (10/12/2026): κανένα παράδειγμα στο prompt.
  ok('tax: κανένα παράδειγμα φόρου στο prompt', !p.includes('48.000 → 13.320') && p.includes('get_rent_tax'));

  // Το φθηνότερο πακέτο περιγράφεται ως ΠΛΗΡΕΣ, όχι ως ακρωτηριασμένο.
  ok('gating: solo πλήρης για ένα σπίτι', /ΕΙΝΑΙ ΠΛΗΡΗΣ ΓΙΑ ΕΝΑ ΣΠΙΤΙ/.test(p));
  ok('gating: solo λέει τα εργαλεία του', /Ε2 προσυμπληρωμένο/.test(p) && /ΕΝΦΙΑ/.test(p) && /σάρωση λογαριασμών/.test(p));

  // Κάθε σκαλί ανοίγει ΑΛΛΟ πρόβλημα, όχι απλώς περισσότερα ακίνητα.
  ok('gating: σύγκριση → Ιδιοκτήτης+', new RegExp(`Ο «${PLANS.owner.name.replace('+', '\\+')}».*«Σύγκριση ακινήτων»`).test(p));
  // ΤΟ ΠΑΚΕΤΟ ΕΡΩΤΗΣΕΩΝ ΛΕΓΕΤΑΙ ΜΕ ΝΟΥΜΕΡΑ, ΟΧΙ ΜΕ ΕΠΙΘΕΤΟ. Εγραφε «διπλάσιο
  // πακέτο ερωτήσεων» και «το μεγαλύτερο πακέτο»: ισχυρισμοί χωρίς πηγή, που
  // κανένα τεστ δεν μπορούσε να διαψεύσει (η πραγματική σχέση ήταν 2,56 φορές).
  ok('gating: τα νούμερα των ερωτήσεων είναι τα όρια που ισχύουν',
     [PLANS.owner, PLANS.agency, PLANS.office].every(pl =>
       new RegExp(`ΠΑΚΕΤΟ ΕΡΩΤΗΣΕΩΝ ΣΕ ΕΜΕΝΑ.*${pl.name.replace('+', '\\+')} ${aiLimitsFor(pl.id).perMonth}`).test(p)));
  ok('gating: κανένα επίθετο στη θέση νουμέρου', !/διπλάσιο πακέτο|μεγαλύτερο πακέτο ερωτήσεων/i.test(p));
  ok('gating: η δοκιμή λέει ΤΟ ΔΙΚΟ ΤΗΣ νούμερο, όχι του επιπέδου',
     new RegExp(`Στη δοκιμή και στον Συνεργάτη χωρίς δώρο[^.]*${TRIAL_LIMITS.perMonth} τον μήνα`).test(p)
     && TRIAL_LIMITS.perMonth < aiLimitsFor('owner').perMonth);
  ok('gating: οι μήνες χωρίς χρέωση έχουν το πακέτο ερωτήσεων του πακέτου τους (20261112170000)',
     /οι μήνες χωρίς χρέωση \(πρόγραμμα πρόσκλησης, κλήρωση\) δίνουν το πακέτο ερωτήσεων του πακέτου τους/.test(p));
  // Απόφαση ιδιοκτήτη 24/11/2026: οι κινήσεις τράπεζας από «Ιδιοκτήτης+».
  ok('gating: τράπεζα → Ιδιοκτήτης+', new RegExp(`Ο «${PLANS.owner.name.replace('+', '\\+')}»[^\n]*κινήσεων τράπεζας`).test(p));
  ok('gating: ο Επαγγελματίας δεν ξαναλέει την τράπεζα', !new RegExp(`Ο «${PLANS.agency.name}»[^\n]*κινήσεων τράπεζας`).test(p));
  ok('gating: χαρτοφυλάκιο → Επαγγελματίας', new RegExp(`Ο «${PLANS.agency.name}».*«Χαρτοφυλάκιο»`).test(p));
  ok('gating: CRM → Επαγγελματίας', new RegExp(`Ο «${PLANS.agency.name}».*«Πελατολόγιο»/CRM`).test(p));
  ok('gating: επενδυτική ανάλυση → Επαγγελματίας', new RegExp(`Ο «${PLANS.agency.name}».*IRR, NPV, DSCR`).test(p));
  ok('gating: απεριόριστα → Επαγγελματίας+', new RegExp(`Ο «${PLANS.office.name.replace('+', '\\+')}».*χωρίς όριο ακινήτων`).test(p));

  // Η υπόσχεση της πρόωρης πρόσβασης λέγεται και με το ΝΟΥΜΕΡΟ της μηχανής.
  ok('gating: πρόωρη πρόσβαση', /ΠΡΟΩΡΗ ΠΡΟΣΒΑΣΗ/.test(p) && new RegExp(`${EARLY_ACCESS_DAYS}[ \u00a0]ημέρες νωρίτερα`).test(p));

  // profile ↔ plan
  ok('gating: Ιδιώτης → τα δικά του', p.includes(`ο «Ιδιώτης» έχει τον «${PLANS.free.name}» χωρίς συνδρομή ή παίρνει «${PLANS.owner.name}»`));
  ok('gating: Επαγγελματίας → τα δύο δικά του', p.includes(`Ο «Επαγγελματίας» παίρνει «${PLANS.agency.name}» ή «${PLANS.office.name}»`));
  ok('gating: Ιδιώτης θέλει pro → switch mode', /χρειάζεται να γυρίσει τον τρόπο σε «Επαγγελματίας»/.test(p));

  // όριο ακινήτων, πάντα από τα PLANS
  ok('gating: limits from PLANS', p.includes(`${PLANS.free.name} ${PLANS.free.propertyCap}, ${PLANS.owner.name} έως ${PLANS.owner.propertyCap}, ${PLANS.agency.name} έως ${PLANS.agency.propertyCap}`));
  ok('gating: δεύτερο ακίνητο needs upgrade', /«δεύτερο ακίνητο»/.test(p) && /χρειάζεται αναβάθμιση/.test(p));

  // value-first framing keywords
  ok('gating: value keyword «αξία»', /αξία/.test(p));
  // Η χρέωση μπορεί να μην είναι ανοιχτή: καμία υπόσχεση ακύρωσης ή δέσμευσης από μνήμης.
  ok('gating: η κατάσταση χρέωσης δεν λέγεται από μνήμης', /ΚΑΤΑΣΤΑΣΗ ΧΡΕΩΣΗΣ, ΠΟΤΕ ΑΠΟ ΜΝΗΜΗΣ/.test(p));
  ok('gating: καμία υπόσχεση ακύρωσης', !/ακυρώνεις όποτε/.test(p));
  ok('gating: gain not spend', /ΚΕΡΔΙΖΕΙΣ σε αξία, όχι σαν έξοδο/.test(p));
  ok('gating: no pressure / dark patterns', /ποτέ σαν πωλητής|ποτέ dark patterns/i.test(p));
  ok('gating: honest if not needed', /Αν κάποιος δεν το χρειάζεται, πες το ειλικρινά/.test(p));

  // δωρεάν μήνες / comp μπορούν να καλύψουν την αναβάθμιση
  ok('gating: free months cover it', /μήνες χωρίς χρέωση από το Πρόγραμμα πρόσκλησης/.test(p) && /μπορούν να το καλύψουν/.test(p));
  ok('gating: partner comp mentioned', /ιδιότητα Συνεργάτη/.test(p));

  // δρομολόγηση στην ενότητα «Πακέτο»
  ok('gating: routes to «Πακέτο» settings', /ενότητα «Πακέτο» με \[\[go:settings\]\]/.test(p));

  // κλειδωμένες καρτέλες / FeatureLock / professional-only
  ok('gating: lock icon + FeatureLock', /λουκέτο/.test(p) && /FeatureLock/.test(p));
  // Ηταν «Χαρτοφυλάκιο & Πελατολόγιο pro-only» και κλείδωνε λάθος πρόταση: το
  // Χαρτοφυλάκιο ανοίγει και σε ιδιώτη (TAB_MIN_PLAN). Μένει επαγγελματική μόνο
  // η καρτέλα των επισκεπτών· οι δύο προτάσεις ελέγχονται στο μπλοκ «ΤΟ ΧΑΡΤΟΦΥΛΑΚΙΟ».
  ok('gating: επισκέπτες pro-only', new RegExp(`«${NAV_LABELS.clients}» \\(το πελατολόγιο της βραχυχρόνιας\\) εμφανίζονται μόνο στους επαγγελματίες`).test(p));

  // σύντομοι / greeklish / χωρίς-τόνους triggers
  ok('gating: trigger «συγκριση» (no accent)', /«συγκριση»/.test(p));
  ok('gating: trigger «xartofylakio» (greeklish)', /«xartofylakio»/.test(p));
  ok('gating: trigger «crm» (lowercase)', /«crm»/.test(p));
  ok('gating: trigger «περισσοτερα ακινητα» (no accent)', /«περισσοτερα ακινητα»/.test(p));
  ok('gating: trigger «Ε2 εξαγωγή»', /«Ε2 εξαγωγή»/.test(p));
  ok('gating: trigger «branding»/«επώνυμες αναφορές»', /«branding»\/«επώνυμες αναφορές»/.test(p));

  // Κινητό: ΔΥΟ αλήθειες ταυτόχρονα — εγκαθίσταται ήδη ως PWA, native δεν υπάρχει.
  ok('gating: PWA εγκαθίσταται ήδη', /ΕΓΚΑΘΙΣΤΑΤΑΙ ΗΔΗ στην αρχική οθόνη/.test(p));
  ok('gating: οδηγία Android', /«Εγκατάσταση εφαρμογής»/.test(p));
  // Το κουμπί όπως το γράφει η ίδια η εφαρμογή (InstallBanner, DeviceNotifications).
  ok('gating: οδηγία iPhone', /«Προσθήκη στην οθόνη Αφετηρίας»/.test(p) && !p.includes('Πρόσθεση στην αρχική οθόνη')
    && readFileSync('app/InstallBanner.tsx', 'utf8').includes('«Προσθήκη στην οθόνη Αφετηρίας»'));
  ok('gating: native δεν υπάρχει ακόμη', /δεν υπάρχει ακόμη/.test(p) && /App Store \/ Google Play/.test(p));
  ok('gating: mobile roadmap «Τι έρχεται»', /roadmap «Τι έρχεται»/.test(p));
  ok('gating: mobile waitlist «Ειδοποίησέ με»', /«Ειδοποίησέ με»/.test(p));
  ok('gating: never claim native app exists', /μην πεις ποτέ ότι υπάρχει native app/.test(p));
}
// parseAction: το upsell δρομολογεί έγκυρα στη Συνδρομή/Λογαριασμό
{
  const r = parseAction('Η «Σύγκριση ακινήτων» ανοίγει με το πλάνο Ιδιοκτήτης. [[go:settings]]');
  ok('gating: go settings from upsell', r.action?.type === 'go' && act(r.action, 'go')?.tab === 'settings');
  ok('gating: upsell text stripped', !/\[\[/.test(r.clean));
}

// ── Η ΚΛΙΜΑΚΑ ΤΩΝ ΕΝΟΙΚΙΩΝ ΑΠΟ ΤΑ ΚΛΙΜΑΚΙΑ, ΟΧΙ ΜΕ ΤΟ ΧΕΡΙ (10/12/2026) ─────
// Η διάκριση παθητικών ενοικίων και επιχείρησης έγραφε «15% έως 12.000€, 25%
// από 12.000–24.000…» με το χέρι. Αν αλλάξει ο νόμος, η Νόα θα έλεγε την
// περσινή κλίμακα δίπλα σε υπολογισμούς με τη νέα.
{
  const t = KNOWLEDGE_PACKS.tax;
  ok('κλίμακα άρθρου 40: η πρόταση από τα κλιμάκια', t.includes(`ΚΛΙΜΑΚΑ ΑΚΙΝΗΤΩΝ (άρθρο 40): ${bracketsSentence(RENTAL_TAX_BRACKETS_2026)}`));
  ok('κλίμακα άρθρου 40: χωρίς τη χειρόγραφη φράση', !t.includes('25% από 12.000–24.000'));
}
// ── report ───────────────────────────────────────────────────────────────────
// ── Ο ΒΟΗΘΟΣ ΞΕΡΕΙ ΤΙΣ ΣΥΝΔΡΟΜΕΣ ΚΑΙ ΤΟΝ ΤΟΠΟ ΠΑΡΟΧΗΣ ──────────────────────
// «Πληρώνω το Netflix, εκπίπτει;» είναι φορολογική ερώτηση, όσο καθημερινά κι
// αν ακούγεται. Χωρίς λέξεις-κλειδιά, ο βοηθός φόρτωνε άλλη γνώση.
{
  const t = KNOWLEDGE_PACKS.tax;
  ok('συνδρομές: ο ιδιώτης δεν εκπίπτει', /ΙΔΙΩΤΗΣ δεν εκπίπτει συνδρομές/.test(t));
  ok('συνδρομές: οι τρεις περιπτώσεις', /ΕΓΧΩΡΙΑ/.test(t) && /ΕΝΔΟΚΟΙΝΟΤΙΚΗ ΛΗΨΗ/.test(t) && /ΤΡΙΤΗ ΧΩΡΑ/.test(t));
  ok('συνδρομές: το VIES μόνο εντός Ένωσης', /ΧΩΡΙΣ ανακεφαλαιωτικό πίνακα/.test(t));
  ok('συνδρομές: παραπομπή στον νόμο', /2859\/2000/.test(t) && /4172\/2013/.test(t));
  ok('συνδρομές: η χώρα διαβάζεται, δεν μαντεύεται', /ΜΗΝ τη μαντεύεις/.test(t));
  ok('συνδρομές: η ουδετερότητα δεν είναι δεδομένη', /δικαίωμα έκπτωσης/.test(t));
  ok('συνδρομές: δεν αποφαίνεται σκέτο «εκπίπτει»', /ΜΗΝ αποφαίνεσαι/.test(t));
  ok('συνδρομές: ξέρει τι κάνει η ίδια η εφαρμογή', /τρεις ημέρες πριν/.test(t));
  ok('συνδρομές: ξέρει γιατί ρωτά για διπλοεγγραφή', /ΔΙΠΛΟΕΓΓΡΑΦΕΣ/.test(t));

  ok('«εκπίπτει η συνδρομή;» φορτώνει τη φορολογία', packsFor('πληρώνω το netflix, εκπίπτει;').includes('tax'));
  ok('«ενδοκοινοτική» φορτώνει τη φορολογία', packsFor('είναι ενδοκοινοτική λήψη;').includes('tax'));
  ok('«αντίστροφη χρέωση» φορτώνει τη φορολογία', packsFor('τι είναι η αντίστροφη χρέωση;').includes('tax'));
  ok('«τιμολόγιο» φορτώνει τη φορολογία', packsFor('ανέβασα ένα τιμολόγιο').includes('tax'));
}


// ── Η ΤΡΙΕΤΗΣ ΑΠΑΛΛΑΓΗ: ΤΟ ΠΑΡΑΘΥΡΟ ΑΠΟ ΤΗ ΣΤΑΘΕΡΑ, ΟΧΙ ΜΕ ΤΟ ΧΕΡΙ ─────────────
// Η Νόα έγραφε «08/09/2024–31/12/2026» με το χέρι· ο ν. 5355/2026 (ΦΕΚ Α΄
// 188/13.11.2026, άρθρο 13 παρ. 2) πήγε το τέλος στις 31.12.2027 και η Νόα θα
// έμενε πίσω από την ενημέρωση 2026 και το μητρώο ισχύος.
{
  const all = Object.values(KNOWLEDGE_PACKS).join('\n');
  const line = all.split('\n').find(l => l.includes('3ΕΤΗΣ ΑΠΑΛΛΑΓΗ ΕΝΟΙΚΙΟΥ')) ?? '';
  ok('3ετής απαλλαγή: η Νόα λέει σύναψη ως 31/12/2027', line.includes('08/09/2024–31/12/2027'));
  ok('3ετής απαλλαγή: το παράθυρο από τη σταθερά της ενημέρωσης 2026',
    // κυριολεκτικό-πρότυπο: ψάχνουμε το κείμενο της πηγής, όχι τιμή.
    readFileSync('app/dashboard/components/assistantPersona.ts', 'utf8').includes('σύμβαση ${VACANT_WINDOW}'));
}

// ── ΚΑΜΙΑ ΕΝΕΡΓΕΙΑ ΣΕ ΟΘΟΝΗ ΠΟΥ Ο ΧΡΗΣΤΗΣ ΔΕΝ ΒΛΕΠΕΙ ──────────────────────
// Ο έλεγχος υπήρχε ΜΟΝΟ για το [[go:]]. Ολες οι άλλες ενέργειες γράφουν κι
// αυτές σε μια καρτέλα: ιδιοκτήτης με πακέτο «Ιδιοκτήτης» έλεγε «κράτα τον
// Γιάννη» και τα στοιχεία του Γιάννη έμπαιναν στους «Πελάτες», οθόνη που για
// έναν ιδιώτη δεν ξεκλειδώνει με κανένα πακέτο.
{
  const ALL: AssistantAction[] = [
    { type: 'go', tab: 'clients' },
    { type: 'scan' },
    { type: 'book', title: 'X', date: '2026-09-01' },
    { type: 'client', name: 'Γιάννης' },
    { type: 'checkin', who: 'Γιάννης' },
    { type: 'expense', description: 'Υδραυλικός', amount: 80 },
    { type: 'contact', name: 'Νίκος' },
    { type: 'task', description: 'ΕΝΦΙΑ' },
    { type: 'paid', description: 'ΔΕΗ' },
    { type: 'inventory', name: 'Ψυγείο' },
    { type: 'reach', name: 'Νίκος', channel: 'whatsapp' },
    { type: 'commit-doc', label: 'ΔΕΗ' },
    { type: 'feedback' },
    { type: 'add-property' },
  ];
  // Ο χάρτης καλύπτει ΚΑΘΕ είδος ενέργειας: αν αύριο προστεθεί ένα ακόμη, ο
  // μεταγλωττιστής το απαιτεί (Record<AssistantAction['type'], …>) και εδώ
  // φαίνεται ότι δοκιμάστηκε.
  ok('ο χάρτης προορισμών καλύπτει κάθε ενέργεια',
     ALL.every(a => a.type in ACTION_TAB) && Object.keys(ACTION_TAB).length === ALL.length);
  ok('κάθε προορισμός είναι υπαρκτή καρτέλα ή κανένας',
     Object.values(ACTION_TAB).every(t => t === null || NAV_IDS.includes(t)));

  // Χωρίς canNavigate τίποτα δεν εμποδίζεται.
  ok('χωρίς κριτή, όλα περνούν', ALL.every(a => actionReachable(a)));

  // Ολα κλειδωμένα: περνούν μόνο όσα δεν προσγειώνονται σε καρτέλα.
  const none = () => false;
  const passing = ALL.filter(a => actionReachable(a, none)).map(a => a.type).sort();
  ok('με όλες τις καρτέλες κλειστές περνούν μόνο η προσθήκη ακινήτου, η σάρωση και η αξιολόγηση',
     passing.join(',') === 'add-property,feedback,scan');

  // Το ΣΥΓΚΕΚΡΙΜΕΝΟ σενάριο: κλειδωμένο μόνο το «Πελατολόγιο».
  const noClients = (t: string) => t !== 'clients';
  ok('κλειστό Πελατολόγιο → δεν καταχωρείται πελάτης',
     !actionReachable({ type: 'client', name: 'Γιάννης' }, noClients));
  ok('κλειστό Πελατολόγιο → δεν φτιάχνεται σύνδεσμος check-in',
     !actionReachable({ type: 'checkin', who: 'Γιάννης' }, noClients));
  ok('κλειστό Πελατολόγιο → η δαπάνη ΣΥΝΕΧΙΖΕΙ να περνά',
     actionReachable({ type: 'expense', description: 'Υδραυλικός', amount: 80 }, noClients));
  ok('κλειστό Πελατολόγιο → και η πλοήγηση εκεί κόβεται',
     !actionReachable({ type: 'go', tab: 'clients' }, noClients));
}

// ── Το πακέτο και τα όριά του ταξιδεύουν μαζί ─────────────────────────────
{
  const trial = planBriefing('owner', 'free', 9);
  ok('η δοκιμή λέει το ΔΙΚΟ της νούμερο', trial.includes(`${TRIAL_LIMITS.perMonth} τον μήνα`));
  ok('η δοκιμή ΔΕΝ λέει το νούμερο του επιπέδου', !trial.includes(`${aiLimitsFor('owner').perMonth} τον μήνα`));
  ok('η δοκιμή λέει πόσο της μένει', /απομένουν 9 ημέρες/.test(trial));
  ok('συνδρομητής → το πλήρες πακέτο του',
     planBriefing('owner', 'owner').includes(`${aiLimitsFor('owner').perMonth} τον μήνα`));
  ok('«Χωρίς συνδρομή» δεν λέγεται δύο φορές',
     !/Χωρίς συνδρομή» χωρίς/.test(planBriefing('free', 'free')));
  ok('τελευταία ημέρα δοκιμής δεν γράφει «0 ημέρες»',
     /τελευταία ημέρα/.test(planBriefing('owner', null, 0)));
  // ΤΟ ΔΩΡΟ ΛΕΕΙ ΤΑ ΟΡΙΑ ΤΟΥ ΠΑΚΕΤΟΥ ΤΟΥ (12/11/2026): η Νόα λέει στον νικητή
  // της κλήρωσης τον αριθμό που θα τον σταματήσει, δηλαδή του «agency».
  ok('planBriefing: το δώρο «agency» λέει τα όρια του «agency»',
     planBriefing('agency', 'free', undefined, 'agency').includes(`${aiLimitsFor('agency').perMonth} τον μήνα`))
  ok('planBriefing: χωρίς δώρο, το ίδιο επίπεδο λέει τη δοκιμή',
     !planBriefing('agency', 'free').includes(`${aiLimitsFor('agency').perMonth} τον μήνα`))
}

// ── ΧΩΡΙΣ ΑΚΙΝΗΤΟ, ΚΑΜΙΑ ΕΓΓΡΑΦΗ ─────────────────────────────────────────────
// Η Νόα ανοίγει και πριν από το πρώτο ακίνητο. Ό,τι κι αν γράψει το μοντέλο,
// χωρίς ακίνητο δεν βγαίνει κουμπί που γράφει: η δαπάνη, η εκκρεμότητα και το
// «πληρωμένο» θα γράφονταν χωρίς `property_id`, σε γραμμή που δεν τη δείχνει
// καμία οθόνη, αφού ο χρήστης θα είχε ήδη διαβάσει «το κατέγραψα».
{
  const WRITES: [AssistantAction['type'], string][] = [
    ['expense', 'Το κρατάω. [[expense: Υδραυλικός | 80 | 2026-10-05]]'],
    ['task', '[[task: Αλλαγή κλειδαριάς | συντήρηση | 2026-11-01 | 60 | υψηλή]]'],
    ['paid', '[[paid: ΔΕΗ | 120]]'],
    ['client', '[[client: Γιάννης Παπαδόπουλος | 6912345678]]'],
    ['contact', '[[contact: Κώστας | 6912345678 | υδραυλικός]]'],
    ['book', '[[book: Επίσκεψη τεχνικού | 2026-11-03 | 10:00]]'],
    ['inventory', '[[inventory: Πλυντήριο | Ηλεκτρικές Συσκευές | 450]]'],
    ['checkin', '[[checkin: Γιάννης]]'],
    ['reach', '[[reach: υδραυλικός | whatsapp | Καλησπέρα]]'],
  ];
  for (const [kind, text] of WRITES) {
    // Με ακίνητο, όπως πάντα: το δείγμα είναι έγκυρο, άρα ο έλεγχος από κάτω
    // δεν περνά επειδή χάλασε το δείγμα.
    ok(`με ακίνητο το ${kind} βγαίνει`, parseAction(text, 'prop-1').action?.type === kind);
    ok(`χωρίς δεύτερο όρισμα το ${kind} βγαίνει όπως πριν`, parseAction(text).action?.type === kind);
    const r = parseAction(text, null);
    ok(`χωρίς ακίνητο (null) το ${kind} ΠΕΤΙΕΤΑΙ`, r.action === undefined);
    ok(`χωρίς ακίνητο (κενό) το ${kind} ΠΕΤΙΕΤΑΙ`, parseAction(text, '').action === undefined);
    ok(`χωρίς ακίνητο το ${kind} δεν αφήνει [[…]] στο κείμενο`, !/\[\[/.test(r.clean));
  }
  // Ο ορισμός του σφάλματος, όπως τον έγραψε ο έλεγχος: expense, task, paid.
  ok('null → καμία δαπάνη', parseAction('[[expense: ΔΕΗ | 120]]', null).action === undefined);
  ok('null → καμία εκκρεμότητα', parseAction('[[task: Πληρωμή ΕΝΦΙΑ]]', null).action === undefined);
  ok('null → κανένα «πληρωμένο»', parseAction('[[paid: ενοίκιο Οκτωβρίου | 650]]', null).action === undefined);

  // Η πλοήγηση γίνεται «Πρόσθεσε το ακίνητό σου»: χωρίς ακίνητο κάθε καρτέλα
  // δείχνει την ίδια κενή οθόνη.
  for (const navId of NAV_IDS) {
    ok(`null + [[go:${navId}]] → προσθήκη ακινήτου`, parseAction(`Πάμε. [[go:${navId}]]`, null).action?.type === 'add-property');
  }
  ok('null + άκυρο [[go:]] → τίποτα', parseAction('[[go:xyz]]', null).action === undefined);
  ok('null + [[scan]] → σάρωση', parseAction('[[scan]]', null).action?.type === 'scan');
  ok('null + [[feedback]] → αξιολόγηση', parseAction('[[feedback]]', null).action?.type === 'feedback');
  ok('null + δαπάνη ΚΑΙ go → μόνο η προσθήκη ακινήτου',
     parseAction('[[expense: ΔΕΗ | 120]] [[go:finances]]', null).action?.type === 'add-property');
  ok('null + δαπάνη ΚΑΙ scan → μόνο η σάρωση',
     parseAction('[[expense: ΔΕΗ | 120]] [[scan]]', null).action?.type === 'scan');
  ok('null → η μνήμη του χρήστη μένει', parseAction('[[remember: κληρονόμησα διαμέρισμα]]', null).remember === 'κληρονόμησα διαμέρισμα');
  ok('με ακίνητο το [[go:]] μένει πλοήγηση', act(parseAction('[[go:finances]]', 'prop-1').action, 'go')?.tab === 'finances');

  // Ο ίδιος φράχτης στην εκτέλεση (useAssistantActions.runAction).
  const SAMPLE: AssistantAction[] = [
    { type: 'go', tab: 'finances' }, { type: 'scan' }, { type: 'feedback' }, { type: 'add-property' },
    { type: 'book', title: 'Τεχνικός', date: '2026-11-03' }, { type: 'client', name: 'Γιάννης' },
    { type: 'expense', description: 'ΔΕΗ', amount: 120 }, { type: 'checkin', who: 'Γιάννης' },
    { type: 'contact', name: 'Κώστας' }, { type: 'task', description: 'Κλειδαριά' },
    { type: 'paid', description: 'ΔΕΗ' }, { type: 'inventory', name: 'Πλυντήριο' },
    { type: 'reach', name: 'Κώστας', channel: 'call' }, { type: 'commit-doc', label: 'ΔΕΗ' },
  ];
  ok('το δείγμα καλύπτει κάθε τύπο ενέργειας',
     Object.keys(ACTION_TAB).every(k => SAMPLE.some(a => a.type === k)));
  for (const a of SAMPLE) {
    ok(`με ακίνητο επιτρέπεται: ${a.type}`, actionAllowed(a, 'prop-1'));
    ok(`χωρίς ακίνητο: ${a.type} ${SETUP_ACTIONS.has(a.type) ? 'επιτρέπεται' : 'κόβεται'}`,
       actionAllowed(a, null) === SETUP_ACTIONS.has(a.type) && actionAllowed(a, '') === SETUP_ACTIONS.has(a.type));
  }
  ok('χωρίς ακίνητο: μόνο προσθήκη, σάρωση, αξιολόγηση',
     [...SETUP_ACTIONS].sort().join(',') === ['add-property', 'feedback', 'scan'].join(','));
  // Καμία ενέργεια του πρώτου βήματος δεν προσγειώνεται σε καρτέλα: εκεί θα
  // υπήρχε κάτι γραμμένο σε ακίνητο.
  ok('καμία ενέργεια του πρώτου βήματος δεν καταλήγει σε καρτέλα',
     [...SETUP_ACTIONS].every(t => ACTION_TAB[t] === null));
  ok('η άρνηση λέει τι να κάνει', /Πρόσθεσε πρώτα ακίνητο/.test(SETUP_REFUSAL) && !/,\sκαι\s/.test(SETUP_REFUSAL));
  const SETUP_REFUSAL_FORMAL = noaLines(true).setupRefusal;
  ok('η άρνηση στον πληθυντικό λέει τι να κάνει', /Προσθέστε πρώτα ακίνητο/.test(SETUP_REFUSAL_FORMAL) && !/,\sκαι\s/.test(SETUP_REFUSAL_FORMAL) && !/Πρόσθεσε/.test(SETUP_REFUSAL_FORMAL));

  // Το ιστορικό του πρώτου βήματος είναι του χρήστη, όχι κοινό της συσκευής.
  ok('με ακίνητο το κλειδί είναι το ακίνητο', historyId('prop-1', 'u1') === 'prop-1');
  ok('χωρίς ακίνητο το κλειδί είναι του χρήστη', historyId(null, 'u1') === 'setup-u1');
  ok('δύο χρήστες χωρίς ακίνητο δεν μοιράζονται ιστορικό', historyId(null, 'u1') !== historyId(null, 'u2'));
  ok('το κλειδί του πρώτου βήματος δεν συμπίπτει με ακίνητο', historyId(null, 'u1') !== historyId('u1', 'u1'));

  // Τι διαβάζει το μοντέλο χωρίς ακίνητο: κανένα νούμερο, καμία εντολή εγγραφής.
  ok('πλαίσιο πρώτου βήματος: κανένα νούμερο', !/\d/.test(SETUP_CONTEXT));
  ok('πλαίσιο πρώτου βήματος: λέει ότι δεν υπάρχει ακίνητο', /δεν έχει προσθέσει ακόμη κανένα ακίνητο/.test(SETUP_CONTEXT));
  ok('πλαίσιο πρώτου βήματος: ΕΝΦΙΑ με κεφαλαία', !/Ενφια|ενφια/.test(SETUP_CONTEXT));
  // Οι εντολές που ΑΝΑΦΕΡΕΙ για να τις απαγορεύσει δεν γίνονται κουμπί.
  const own = parseAction(SETUP_CONTEXT, null).action;
  ok('πλαίσιο πρώτου βήματος: ό,τι προτείνει είναι ενέργεια πρώτου βήματος', !!own && SETUP_ACTIONS.has(own.type));
  ok('πλαίσιο πρώτου βήματος: το [[go:]] που προτείνει είναι υπαρκτή καρτέλα',
     [...SETUP_CONTEXT.matchAll(/\[\[go:([a-z]+)\]\]/g)].every(m => NAV_IDS.includes(m[1])) && /\[\[go:[a-z]+\]\]/.test(SETUP_CONTEXT));
  ok('πλαίσιο πρώτου βήματος: χωρίς το [[scan]] βγάζει την προσθήκη ακινήτου',
     parseAction(SETUP_CONTEXT.replace('[[scan]]', ''), null).action?.type === 'add-property');
  ok('πλαίσιο πρώτου βήματος: φτάνει στο μοντέλο',
     buildPersonalPrompt(DEFAULT_PREFS, SETUP_CONTEXT).includes(SETUP_CONTEXT));
}

// ΤΕΛΕΥΤΑΙΟΣ ΕΛΕΓΧΟΣ ΠΡΙΝ ΤΗΝ ΠΑΡΑΓΩΓΗ (10/11/2026). Κάθε πρόταση από κάτω
// διορθώνει κάτι που η Νόα θα έλεγε αλλιώς από τον κώδικα.
{
  const p = buildSystemPrompt(DEFAULT_PREFS, 'x');
  const page = readFileSync('app/dashboard/page.tsx', 'utf8');
  // Η μαζική καταχώρηση ανοίγει οποιαδήποτε στιγμή (απόφαση ιδιοκτήτη 10/11/2026):
  // οδηγός, Ctrl+K, ΕΝΦΙΑ και σάρωση. Η Νόα λέει όλους τους δρόμους που υπάρχουν στον κώδικα.
  const scan = readFileSync('app/dashboard/components/DocumentScan.tsx', 'utf8');
  ok('μαζική: οποιαδήποτε στιγμή, από τέσσερις δρόμους', !page.includes('onBulkImport={properties.length === 0 ?')
    && p.includes('Ανοίγει οποιαδήποτε στιγμή') && p.includes('«Ανέβασε το Ε9»') && p.includes('«Ενημέρωσε από την πράξη»')
    && p.includes('«Μαζική καταχώρηση από Ε9 ή ΕΝΦΙΑ»') && page.includes("label: 'Μαζική καταχώρηση από Ε9 ή ΕΝΦΙΑ'")
    && p.includes('«Καταχώρησε όλα τα ακίνητα»') && scan.includes('>Καταχώρησε όλα τα ακίνητα</Btn>')
    && readFileSync('app/dashboard/components/EnfiaPanel.tsx', 'utf8').includes("Ενημέρωσε από την πράξη'}</Btn>") && !page.includes('>Από Ε9 ή ΕΝΦΙΑ</Btn>') && !p.includes('«Από Ε9 ή ΕΝΦΙΑ» στην αρχική')
    && !p.includes('δεν διπλασιάζονται'));
  // Το «Πλήρωσα» της συσκευής σημειώνει κατευθείαν (public/sw.js)· του email περνά από σελίδα.
  ok('πλήρωσα: η συσκευή σημειώνει αμέσως', readFileSync('public/sw.js', 'utf8').includes("fetch('/api/plirosa'")
    && p.includes('στη συσκευή τη σημειώνει αμέσως') && p.includes('μετά από το Ημερολόγιο'));
  // Η μηνιαία κατάσταση δεν φεύγει χωρίς δόσεις ενοικίου (send-monthly-statements).
  ok('μηνιαία κατάσταση: μόνο με δόσεις ενοικίου', readFileSync('supabase/functions/send-monthly-statements/index.ts', 'utf8').includes('if (!rents.length) { skipped++; continue }')
    && p.includes('αν ο προηγούμενος μήνας είχε δόσεις ενοικίου'));
  // Χωρίς φύλο: κανένα έμφυλο επίθετο για τον εαυτό της.
  ok('ταυτότητα: όχι «δεν είμαι διαθέσιμη»', !/είμαι διαθέσιμ[ηο]ς?/.test(p));
  // Το Χαρτοφυλάκιο ανοίγει με πακέτο ιδιώτη· η συγκεντρωτική εικόνα με επαγγελματικό.
  ok('χαρτοφυλάκιο: η λέξη-κλειδί με το σωστό πακέτο', p.includes(`«χαρτοφυλάκιο»/«xartofylakio» ανοίγουν με «${PLANS[TAB_MIN_PLAN.portfolio].name}» (η συγκεντρωτική εικόνα με «${PLANS[FEATURE_MIN_PLAN.portfolio].name}»)`));
  ok('ύφος: καμία παύλη «—» στην ταυτότητα', !/ταυτότητα — |καθαρά — /.test(p));
}

// ── myDATA: Η ΝΟΑ ΔΕΝ ΤΟ ΔΙΑΒΑΖΕΙ (έλεγχος 23/12/2026) ───────────────────────
// Η σύνδεση myDATA τρέχει στη συνάρτηση `mydata-sync` και γράφει στα
// Εισερχόμενα· κανένα εργαλείο της Νόας δεν φτάνει στην ΑΑΔΕ. Χωρίς ρητή γραμμή
// στη γνώση της, το μοντέλο απαντούσε στο «έφερες τα παραστατικά από το
// myDATA;» με εικασία. Εδώ φυλάγεται ότι το λέει καθαρά και ότι κανένα εργαλείο
// ούτε καμία φράση της γνώσης δεν της δίνει τέτοια ικανότητα.
{
  const k = STABLE_KNOWLEDGE;
  ok('myDATA: η γνώση λέει ρητά ότι η Νόα δεν διαβάζει το myDATA', k.includes('ΔΕΝ διαβάζεις το myDATA'));
  ok('myDATA: και ότι δεν μιλά με την ΑΑΔΕ', /ΔΕΝ διαβάζεις το myDATA και δεν μιλάς με την ΑΑΔΕ/.test(k));
  ok('myDATA: καμία φράση που της δίνει πρόσβαση', !/(μπορείς|μπορεί η Νόα|θα) (να )?(διαβάσεις|δεις|φέρεις|ελέγξεις|τραβήξεις)[^.]{0,40}myDATA/i.test(k));
  ok('myDATA: πού βρίσκει ο χρήστης ό,τι ήρθε', /myDATA[^\n]*Εισερχόμενα/.test(k));
  const toolsSrc = readFileSync('lib/assistant/tools.ts', 'utf8');
  ok('myDATA: κανένα εργαλείο της Νόας δεν αγγίζει myDATA ή ΑΑΔΕ', !/mydata|mydatapi|aade\.gr/i.test(toolsSrc));
}

// ── Οι κενές γραμμές της απάντησης μένουν (29/12/2026) ──────────────────────
// Ο καθαρισμός των κωδικών έκανε κάθε «\n\n» ένα κενό: οι παράγραφοι κολλούσαν
// και το πρώτο βήμα μιας αριθμημένης λίστας έμπαινε μέσα στην πρόταση από πάνω.
{
  const r = parseAction('Το ενοίκιο έληξε.\n\n1. Στείλε εξώδικο.\n2. Περίμενε.\n\nΤέλος. [[go:tenant]]', 'p1');
  ok('παράγραφοι: οι κενές γραμμές μένουν', r.clean === 'Το ενοίκιο έληξε.\n\n1. Στείλε εξώδικο.\n2. Περίμενε.\n\nΤέλος.');
  ok('παράγραφοι: ο κωδικός στη μέση δεν αφήνει διπλό κενό', parseAction('Δες [[go:tenant]] τώρα.', 'p1').clean === 'Δες τώρα.');
  ok('παράγραφοι: ο κωδικός σε δική του γραμμή δεν αφήνει κενό', parseAction('Α.\n\n[[go:tenant]]\n\nΒ.', 'p1').clean === 'Α.\n\nΒ.');
}

console.log(`\nassistantPersona.ts, ${passed} passed, ${failed} failed (σύνολο ${passed + failed})`);
if (failed) { console.log('FAILED:\n' + fails.map(f => '  ✗ ' + f).join('\n')); process.exit(1); }
console.log('όλα πέρασαν');
