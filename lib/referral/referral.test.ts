// npx tsx lib/referral/referral.test.ts
import {
  referralCode, referralLink, isReferralCode, normalizePhone,
  REFERRER_SLOT_MONTHS, REFERRAL_FRIEND_DISCOUNT_CYCLE,
  PAID_FRIEND_MONTHS, PAID_FRIEND_HOLD_DAYS, REFERRAL_FRIEND_DISCOUNT_PCT, REFERRAL_COMP_WINDOW_DAYS,
  rewardMonthTier, giftMonthsInWindow, grantedGiftMonths, PRO_PAID_TIER, REFERRAL_COMP_CAP_MONTHS,
  PRO_PAID_TARGET, PRO_PAID_BONUS_MONTHS, partnerWelcome, partnerWelcomeTier, PARTNER_WELCOME_MONTHS,
  progress, currentStreak, isPartner, streakProgress, partnerFreeMonths,
  STREAK_TARGET_MONTHS, PARTNER_MONTHLY_FREE_MONTHS,
} from './referral';
import * as referral from './referral';
import { readFileSync, readdirSync } from 'node:fs';

let p = 0, f = 0;
const ok = (c: boolean, m: string) => { if (c) p++; else { f++; console.error('✗', m); } };

// ── Κωδικός & σύνδεσμος ──
const uid = '3f9a12b7-0c4e-4a11-9d2e-77aa11bb22cc';
ok(referralCode(uid) === referralCode(uid), 'κωδικός ντετερμινιστικός');
ok(/^PO[0-9A-Z]{7}$/.test(referralCode(uid)), 'κωδικός σε μορφή (PO + 7, χωρίς απώλεια ψηφίων)');
ok(referralCode(uid).length === 9, 'κωδικός σταθερού μήκους 9');
ok(referralCode(uid) !== referralCode('other'), 'διαφορετικοί χρήστες → διαφορετικοί κωδικοί');
ok(referralLink('https://properwise.gr/', uid) === `https://properwise.gr/signup?ref=${referralCode(uid)}`, 'σύνδεσμος καθαρός');

// Ο έλεγχος μορφής φυλάει την οθόνη της εγγραφής: ό,τι δείχνεται ως «κωδικός
// πρόσκλησης» έρχεται από τη διεύθυνση, άρα το γράφει ο καθένας.
ok(isReferralCode(referralCode(uid)), 'ο παραγόμενος κωδικός περνά τον δικό του έλεγχο');
ok(isReferralCode(' ' + referralCode(uid) + ' '), 'τα κενά γύρω δεν ακυρώνουν κωδικό');
ok(!isReferralCode('po1234567'), 'πεζά: δεν είναι κωδικός');
ok(!isReferralCode('PO12345'), 'κοντός: δεν είναι κωδικός');
ok(!isReferralCode('<b>PO1234567</b>'), 'κείμενο γύρω από κωδικό: δεν είναι κωδικός');
ok(!isReferralCode(null) && !isReferralCode(''), 'κενό: δεν είναι κωδικός');

// ── Εγκυρότητα ──

// ── Anti-abuse: τηλέφωνο, email, συσκευή ──
ok(normalizePhone('+30 697 1234567') === '6971234567', 'κανονικοποίηση τηλεφώνου');
ok(normalizePhone('0030-6971234567') === '6971234567', 'ίδιο τηλέφωνο, άλλη μορφή');

// ── Ενεργοποίηση ──

// ── Πρόσκληση v2: ένα πρόγραμμα για όλους (Όροι 2026-12-21) ──
// Οι τιμές γράφονται εδώ κυριολεκτικά: είναι η απόφαση που περιγράφει το PR,
// όχι υπολογισμός της ίδιας συνάρτησης που ελέγχεται.
ok(REFERRER_SLOT_MONTHS === 1, 'οι θέσεις που δόθηκαν ως την 2026-12-21 λήγουν όπως πριν: 1 μήνας');
ok(!('FRIENDS_PER_BONUS_MONTH' in referral) && !('friendsProgress' in referral), 'καμία ανταμοιβή από εγγραφές: η τριάδα φίλων έφυγε');
ok(REFERRAL_FRIEND_DISCOUNT_CYCLE === 'monthly', 'η έκπτωση του φίλου μόνο στη μηνιαία συνδρομή');
ok(PAID_FRIEND_MONTHS === 1, 'κάθε φίλος που πληρώνει → 1 μήνας');
ok(PAID_FRIEND_HOLD_DAYS === 17, 'ο μήνας για φίλο που πληρώνει πιστώνεται μετά τις 14 ημέρες της υπαναχώρησης και 3 για να κλείσει μια επιστροφή');
ok(REFERRAL_FRIEND_DISCOUNT_PCT === 20, 'ο φίλος: 20% στον πρώτο μήνα');
ok(REFERRAL_COMP_CAP_MONTHS === 12 && REFERRAL_COMP_WINDOW_DAYS === 365, 'έως 12 μήνες δώρου μέσα σε 365 ημέρες');

// Ο μήνας δώρου είναι στο ΕΠΟΜΕΝΟ πακέτο από αυτό που πληρώνεις: μήνας στο ίδιο
// πακέτο που ήδη χρεώνεσαι δεν προσθέτει τίποτα.
ok(rewardMonthTier(null) === 'owner' && rewardMonthTier(undefined) === 'owner', 'χωρίς συνδρομή → «Ιδιοκτήτης+»');
ok(rewardMonthTier('free') === 'owner' && rewardMonthTier('solo') === 'owner', 'δωρεάν ή «Ιδιοκτήτης με Νόα» → «Ιδιοκτήτης+»');
ok(rewardMonthTier('owner') === 'agency', '«Ιδιοκτήτης+» → «Επαγγελματίας»');
ok(rewardMonthTier('agency') === 'office' && rewardMonthTier('office') === 'office', '«Επαγγελματίας» και πάνω → «Επαγγελματίας+»');
ok(rewardMonthTier('άγνωστο') === 'owner', 'άγνωστο πακέτο → «Ιδιοκτήτης+»');

// «3 από 12 φέτος»: μόνο πιστωμένοι μήνες μέσα στις 365 ημέρες, όχι θέσεις.
{
  const now = new Date('2026-12-21T12:00:00Z');
  const ago = (d: number) => new Date(now.getTime() - d * 86_400_000).toISOString();
  const w = giftMonthsInWindow([
    { kind: 'months', status: 'granted', months: 1, granted_at: ago(10) },
    { kind: 'months', status: 'granted', months: 2, granted_at: ago(364) },
    { kind: 'months', status: 'granted', months: 5, granted_at: ago(366) },
    { kind: 'months', status: 'pending', months: 1, granted_at: null },
    { kind: 'slot', status: 'granted', months: 1, granted_at: ago(3) },
  ], now);
  ok(w.used === 3 && w.cap === 12 && w.left === 9, `ταβάνι: 3 από 12 μέσα στο παράθυρο (${w.used})`);
  ok(giftMonthsInWindow([{ kind: 'months', status: 'granted', months: 20, granted_at: ago(1) }], now).left === 0, 'πάνω από το ταβάνι: μένουν 0, όχι αρνητικό');
}
// Οι μήνες δώρου που πιστώθηκαν: μόνο granted, μόνο μήνες, όχι θέσεις.
ok(grantedGiftMonths([
  { kind: 'months', status: 'granted', months: 1 }, { kind: 'months', status: 'granted', months: 2 },
  { kind: 'months', status: 'pending', months: 1 }, { kind: 'slot', status: 'granted', months: 1 },
  { kind: 'months', status: 'granted', months: null },
]) === 3, 'μήνες δώρου: 1 + 2, όχι οι εκκρεμείς ούτε οι θέσεις');
ok(grantedGiftMonths([]) === 0, 'κανένα δώρο → 0');

// ── Ο ΣΥΣΤΗΝΟΜΕΝΟΣ ΔΕΝ ΠΑΙΡΝΕΙ ΑΝΤΑΜΟΙΒΗ ──
// Εδώ δοκιμαζόταν η `refereeWelcome`: ένας μήνας δωρεάν στο πακέτο που διαλέγει
// ο νέος χρήστης. Κανένας κώδικας δεν την απένεμε ποτέ και ο ιδιοκτήτης
// αποφάσισε να μην χτιστεί. Η συνάρτηση και οι σταθερές της σβήστηκαν, άρα
// σβήστηκαν και οι έλεγχοί τους: δοκίμιο για κανόνα που δεν υπάρχει είναι
// δοκίμιο που θα κρατούσε τον κανόνα ζωντανό στα χαρτιά.

// ── Πρόγραμμα Επαγγελματία: milestones ──
ok(PRO_PAID_TARGET === 5 && PRO_PAID_BONUS_MONTHS === 1, '5 συνδρομητές τον μήνα → ο επόμενος δωρεάν');
// ΕΝΑΣ ΣΤΟΧΟΣ, ΟΧΙ ΤΡΕΙΣ. Ο δεύτερος μετρητής αντάμειβε «δωρεάν χρήστες» —
// εγγραφές χωρίς έσοδο, σε προϊόν που δεν έχει πια δωρεάν πακέτο.
ok(PRO_PAID_BONUS_MONTHS === 1, 'ο στόχος του μήνα δίνει ΕΝΑΝ μήνα, ποτέ δύο');
ok(PARTNER_WELCOME_MONTHS === 1 && !partnerWelcome('owner').isSlot,
  'η ιδιότητα Συνεργάτη δίνει ΕΝΑΝ μήνα, όχι θέση ακινήτου');

// ΤΟ ΔΩΡΟ ΕΙΝΑΙ ΕΝΑ ΣΚΑΛΙ ΠΑΝΩ, ΠΟΤΕ ΙΣΟ Ή ΚΑΤΩ. Σταθερό «Επαγγελματίας» για
// όλους σήμαινε ότι ο ήδη Επαγγελματίας κέρδιζε μήνα σε αυτό που πληρώνει και ο
// Επαγγελματίας+ σε πακέτο κατώτερο του δικού του.
ok(partnerWelcomeTier('solo') === 'agency' && partnerWelcomeTier('owner') === 'agency',
  'ο ιδιοκτήτης κερδίζει μήνα Επαγγελματίας');
ok(partnerWelcomeTier('agency') === 'office' && partnerWelcomeTier('office') === 'office',
  'ο επαγγελματίας κερδίζει μήνα Επαγγελματίας+');
ok(partnerWelcomeTier(null) === 'office' && partnerWelcomeTier(undefined) === 'office',
  'χωρίς συνδρομή, το δώρο είναι το ανώτερο πακέτο');

// ── Γενική πρόοδος ──
const pr = progress(3, 5);
ok(pr.count === 3 && pr.target === 5 && pr.remaining === 2 && pr.reached === false, 'πρόοδος 3/5, λείπουν 2');
ok(Math.round(pr.pct) === 60, 'πρόοδος 60%');
ok(progress(7, 5).reached === true && progress(7, 5).remaining === 0, 'πάνω από στόχο → επιτεύχθηκε');
ok(progress(4, 10).pct === 40, 'πρόοδος 4/10 = 40%');

// ── Σερί & Συνεργάτης (μετρά ΣΥΝΔΡΟΜΗΤΕΣ ≥5/μήνα) ──
ok(currentStreak([5, 5, 5]) === 3, 'σερί 3 μηνών');
ok(currentStreak([5, 2, 5, 6]) === 2, 'σερί μετρά μόνο τα τελευταία συνεχόμενα');
ok(currentStreak([6, 6, 3]) === 0, 'σπασμένο σερί στον τελευταίο μήνα → 0');
ok(currentStreak([4, 4, 4]) === 0, 'κάτω από 5 συνδρομητές → κανένα σερί');
ok(currentStreak([]) === 0, 'κενό ιστορικό → 0');
ok(isPartner([5, 5, 5]) === true, 'τρεις σερί → Συνεργάτης');
ok(isPartner([5, 5, 4]) === false, 'δύο σερί → όχι ακόμη');
ok(isPartner([9, 9, 9, 9]) === true, 'τέσσερις σερί → Συνεργάτης');
const sp2 = streakProgress([5, 5]);
ok(sp2.current === 2 && sp2.target === STREAK_TARGET_MONTHS && sp2.reached === false, 'πρόοδος σερί 2/3');
ok(Math.round(sp2.pct) === 67, 'πρόοδος σερί 2/3 → ~67%');
ok(streakProgress([5, 5, 5, 5]).current === STREAK_TARGET_MONTHS, 'πρόοδος σερί κόβεται στο target');
ok(streakProgress([5, 5, 5]).pct === 100, 'σερί ολοκληρωμένο → 100%');
ok(PARTNER_MONTHLY_FREE_MONTHS === 1, 'κάθε επιτυχημένος μήνας Συνεργάτη → 1 μήνας δωρεάν');

// ── Ανταμοιβή Συνεργάτη: ΔΩΡΕΑΝ ΜΗΝΕΣ, ΟΧΙ ΜΕΤΡΗΤΑ ──
// Η οθόνη υποσχόταν «20% προμήθεια κάθε μήνα» πάνω σε μηχανή που δέχεται μόνο
// kind='months'|'slot': κανένα ledger, κανένα payout και η στρατηγική αποκλείει
// ρητά τις πληρωμές. Ό,τι δεν μπορεί να πληρωθεί δεν υπάρχει στον κώδικα.
ok(partnerFreeMonths([5, 5, 5]) === 3 * PARTNER_MONTHLY_FREE_MONTHS, 'Συνεργάτης: κάθε μήνας στόχου → ένας δωρεάν');
ok(partnerFreeMonths([5, 5]) === 0, 'χωρίς την ιδιότητα Συνεργάτη → κανένας δωρεάν μήνας');
ok(partnerFreeMonths([5, 5, 4]) === 0, 'σπασμένο σερί → κανένας δωρεάν μήνας');
ok(partnerFreeMonths([]) === 0, 'κενό ιστορικό → 0');
ok(!('partnerCommission' in referral) && !('PARTNER_COMMISSION_RATE' in referral),
  'καμία προμήθεια σε μετρητά δεν επιστρέφει στη μηχανή');

// ═══════════════════════════════════════════════════════════════════════════
// Η ΒΑΣΗ ΠΡΕΠΕΙ ΝΑ ΛΕΕΙ ΤΑ ΙΔΙΑ ΝΟΥΜΕΡΑ ΜΕ ΑΥΤΟ ΤΟ ΑΡΧΕΙΟ
// ─────────────────────────────────────────────────────────────────────────
// Αυτό το αρχείο είναι η δηλωμένη πηγή αλήθειας, αλλά ΔΕΝ το εκτελεί κανείς
// όταν ο χρήστης διεκδικεί ανταμοιβή: το κάνει η `claim_referral_bonus` της
// Postgres. Οι δύο πλευρές είχαν ήδη αποκλίνει, σιωπηλά και σε βάρος του
// χρήστη — η οθόνη έδειχνε στόχο τρία, η βάση ζητούσε πέντε και απαντούσε
// «not_reached» σε γεμάτη μπάρα· και το μπόνους του Επαγγελματία έδινε δύο
// μήνες εκεί που η οθόνη υποσχόταν έναν.
//
// Ο έλεγχος διαβάζει το ΑΡΧΕΙΟ ΤΗΣ ΜΕΤΑΝΑΣΤΕΥΣΗΣ. Δεν αντικαθιστά δοκιμή σε
// πραγματική βάση, αλλά πιάνει ακριβώς το λάθος που έγινε: αλλαγή σταθεράς εδώ
// χωρίς αντίστοιχο migration.
{
  const sql = readFileSync(
    new URL('../../supabase/migrations/20260811090000_referral_rules_match_the_app.sql', import.meta.url),
    'utf8',
  );
  const claim = sql.slice(sql.indexOf('function public.claim_referral_bonus'));
  const rule = (kind: string) => {
    const m = new RegExp(`p_kind = '${kind}'\\s*then\\s*v_target := (\\d+); v_months := (\\d+);`).exec(claim);
    return m ? { target: Number(m[1]), months: Number(m[2]) } : null;
  };
  const pro = rule('pro_paid');
  ok(!!pro && pro.target === PRO_PAID_TARGET,
    `η βάση ζητά ${pro?.target} συνδρομητές για τον στόχο του Επαγγελματία, η εφαρμογή ${PRO_PAID_TARGET}`);
  ok(!!pro && pro.months === PRO_PAID_BONUS_MONTHS,
    `η βάση δίνει ${pro?.months} μήνες στον στόχο του Επαγγελματία, η εφαρμογή ${PRO_PAID_BONUS_MONTHS}`);
  ok(!/p_kind = 'pro_free'/.test(claim),
    'το καταργημένο pro_free δεν επιστρέφει στη βάση: αντάμειβε εγγραφές χωρίς έσοδο');
  ok(!/v_months := 2\b/.test(claim), 'πουθενά δύο μήνες: το πρόγραμμα δίνει έναν');
  // Ο μετρητής του Επαγγελματία μετρούσε `plan in ('monthly','annual')` — τιμές
  // που καμία γραμμή δεν γράφει, αφού η στήλη κρατά ΟΝΟΜΑ ΠΑΚΕΤΟΥ. Ο στόχος
  // ήταν μαθηματικά ανέφικτος.
  ok(!/in \('monthly', ?'annual'\)/.test(sql),
    'κανένας μετρητής δεν συγκρίνει το πακέτο με κύκλο χρέωσης');
  ok(/is_paying_plan/.test(sql), 'τα πληρωμένα πακέτα αναγνωρίζονται ονομαστικά');
  // Η πιο συχνή ανταμοιβή του προγράμματος γραφόταν και δεν εφαρμοζόταν ποτέ.
  ok(/kind = 'slot'/.test(sql), 'οι κερδισμένες θέσεις ακινήτου εφαρμόζονται πραγματικά');
  ok(/bonus_properties/.test(sql), 'οι κερδισμένες θέσεις έχουν δική τους στήλη, με λήξη');
}

// ── Η ΒΑΘΜΙΔΑ ΚΑΙ ΤΟ ΤΑΒΑΝΙ, ΟΠΩΣ ΤΑ ΓΡΑΦΕΙ Η ΤΕΛΕΥΤΑΙΑ ΜΕΤΑΒΑΣΗ ─────────────────
// Η οθόνη έγραφε «Ιδιοκτήτης με Νόα» για μήνα που η βάση δίνει ως «Ιδιοκτήτης+».
// Διαβάζεται η τελευταία μετάβαση που ορίζει κάθε συνάρτηση.
{
  const dir = new URL('../../supabase/migrations/', import.meta.url);
  const files = readdirSync(dir).filter(f => f.endsWith('.sql')).sort().reverse();
  const latest = (head: string) => {
    const f = files.find(x => readFileSync(new URL(x, dir), 'utf8').includes(head));
    const sql = f ? readFileSync(new URL(f, dir), 'utf8') : '';
    const from = sql.indexOf(head);
    return from < 0 ? '' : sql.slice(from, sql.indexOf('$$;', from));
  };
  const claim = latest('create or replace function public.claim_referral_bonus');
  const tier = (kind: string) => new RegExp(`p_kind = '${kind}'\\s*then[^;]*;[^;]*;\\s*v_tier := '(\\w+)'`).exec(claim)?.[1];
  // Ο ΣΤΟΧΟΣ ΟΓΚΟΥ ΤΟΥ ΜΗΝΑ ΕΦΥΓΕ (v2): η ανταμοιβή ανά τρεις φίλους δίνεται
  // μόνη της, χωρίς κουμπί και χωρίς να χάνεται στο τέλος του μήνα.
  ok(!/p_kind = 'indiv_volume'/.test(claim), 'η βάση δεν δέχεται πια διεκδίκηση indiv_volume');
  ok(tier('pro_paid') === PRO_PAID_TIER, `η βάση δίνει «${tier('pro_paid')}» στον στόχο συνδρομητών, η οθόνη «${PRO_PAID_TIER}»`);
  // Στόχος και μήνες από τον ΤΕΛΕΥΤΑΙΟ ορισμό, όχι από το παλιό migration.
  const proRule = /p_kind = 'pro_paid'\s*then\s*v_target := (\d+); v_months := (\d+);/.exec(claim);
  ok(Number(proRule?.[1]) === PRO_PAID_TARGET && Number(proRule?.[2]) === PRO_PAID_BONUS_MONTHS,
    `τελευταία claim_referral_bonus: στόχος ${proRule?.[1]}, μήνες ${proRule?.[2]}· η μηχανή ${PRO_PAID_TARGET}, ${PRO_PAID_BONUS_MONTHS}`);
  ok(/coalesce\(v_ptype, 'individual'\) <> 'professional'/.test(claim), 'ο στόχος συνδρομητών μόνο για επαγγελματίες, όπως λένε οι Όροι');
  const settle = latest('create or replace function private.referral_settle');
  ok(Number(/v_cap\s+int := (\d+)/.exec(settle)?.[1]) === REFERRAL_COMP_CAP_MONTHS, 'ίδιο ταβάνι μηνών στη βάση και στην οθόνη');
}

// ── Το δώρο του Συνεργάτη το πιστώνει η βάση με τους ΙΔΙΟΥΣ αριθμούς ──
// Οι Όροι (app/terms/page.tsx, «Ιδιότητα συνεργάτη») υπόσχονται
// PARTNER_WELCOME_MONTHS μήνα στο partnerWelcomeTier(πακέτο). Μέχρι τις 10/11/2026
// δεν το έγραφε κανείς στο referral_rewards. Ο trigger του migration πρέπει να
// λέει ακριβώς ό,τι ο κώδικας: αν αλλάξει το ένα, η δοκιμή κοκκινίζει.
{
  const dir = 'supabase/migrations';
  const file = readdirSync(dir).find(n => n.includes('to_doro_tou_synergati_me_tin_apoktisi'));
  ok(!!file, 'δώρο Συνεργάτη: υπάρχει το migration');
  const sql = file ? readFileSync(`${dir}/${file}`, 'utf8') : '';
  const body = sql.slice(sql.indexOf('create or replace function private.referral_partner_welcome'));
  ok(body.includes(`new.user_id, 'months', ${PARTNER_WELCOME_MONTHS},`), 'δώρο Συνεργάτη: οι μήνες είναι PARTNER_WELCOME_MONTHS');
  const fromPlan = /when coalesce\(v_plan, ''\) in \(([^)]*)\) then '(\w+)' else '(\w+)'/.exec(body);
  ok(!!fromPlan, 'δώρο Συνεργάτη: το πακέτο κρίνεται από το billing_profiles.plan');
  if (fromPlan) {
    const lower = fromPlan[1].split(',').map(x => x.trim().replace(/'/g, ''));
    for (const plan of ['solo', 'owner', 'agency', 'office', 'free', null]) {
      const sqlTier = lower.includes(plan ?? '') ? fromPlan[2] : fromPlan[3];
      ok(sqlTier === partnerWelcomeTier(plan), `δώρο Συνεργάτη: ${plan ?? 'χωρίς πακέτο'} → ${partnerWelcomeTier(plan)} και στη βάση`);
    }
  }
  ok(/reason = 'partner_welcome'/.test(sql) && /on conflict \(user_id\) where reason = 'partner_welcome' do nothing/.test(body),
    'δώρο Συνεργάτη: μία φορά ανά λογαριασμό');
  ok(/after insert on public\.referral_partners/.test(sql), 'δώρο Συνεργάτη: πιστώνεται με την απόκτηση της ιδιότητας');
  ok(/security definer\s+set search_path/.test(body) && /revoke all on function private\.referral_partner_welcome\(\) from public, anon, authenticated/.test(sql),
    'δώρο Συνεργάτη: security definer με search_path, χωρίς δικαίωμα κλήσης από τον πελάτη');
}

console.log(`\nreferral/referral.ts — ${p} passed, ${f} failed`);
if (f > 0) process.exit(1);
console.log('όλα πέρασαν');
